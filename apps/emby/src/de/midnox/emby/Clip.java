package de.midnox.emby;

import java.io.*;
import java.net.*;
import java.util.*;
import org.json.JSONObject;

/**
 * Szenen-Clip: holt die passenden HLS-Stücke (H.264/AAC) vom Emby-/Jellyfin-Server
 * und lädt sie Stück für Stück zum Community-Server hoch. Läuft im Hintergrund.
 */
final class Clip {
    interface Cb { void progress(int pct); void done(boolean ok, String msg); }

    static void run(final String m3u8, final double from, final double to, final String upload, final String headers, final Cb cb) { run(m3u8, from, to, upload, headers, null, cb); }
    /** keep != null: Stücke zusätzlich lokal sammeln und als MP4 (genau zugeschnitten) ablegen – zum direkten Teilen */
    static void run(final String m3u8, final double from, final double to, final String upload, final String headers, final File keep, final Cb cb) {
        new Thread(new Runnable() { public void run() {
            try {
                String pl = get(m3u8);
                URL base = new URL(m3u8);
                if (pl.contains("#EXT-X-STREAM-INF")) {   // Master-Playlist → erste Variante
                    String v = null; boolean next = false;
                    for (String l : pl.split("\n")) { l = l.trim(); if (l.startsWith("#EXT-X-STREAM-INF")) next = true; else if (next && !l.isEmpty() && !l.startsWith("#")) { v = l; break; } }
                    if (v == null) throw new IOException("Keine Variante");
                    base = new URL(base, v); pl = get(base.toString());
                }
                // Stücke mit Startzeit sammeln
                List<String> uris = new ArrayList<>(); List<Double> durs = new ArrayList<>(); List<Double> starts = new ArrayList<>();
                double t = 0, d = 0;
                for (String l : pl.split("\n")) {
                    l = l.trim();
                    if (l.startsWith("#EXTINF:")) { String x = l.substring(8); int c = x.indexOf(','); d = Double.parseDouble(c >= 0 ? x.substring(0, c) : x); }
                    else if (!l.isEmpty() && !l.startsWith("#")) { uris.add(new URL(base, l).toString()); durs.add(d); starts.add(t); t += d; }
                }
                if (uris.isEmpty()) throw new IOException("Leere Playlist");
                int first = 0; while (first < uris.size() - 1 && starts.get(first) + durs.get(first) <= from) first++;
                int last = first; while (last < uris.size() - 1 && starts.get(last) + durs.get(last) < to) last++;
                if (last - first > 60) last = first + 60;
                JSONObject hh = new JSONObject(headers == null ? "{}" : headers);
                int n = 0, total = last - first + 1;
                File tsF = keep == null ? null : new File(keep.getPath() + ".ts");
                OutputStream ts = tsF == null ? null : new FileOutputStream(tsF);
                double off = Math.max(0, from - starts.get(first));
                for (int i = first; i <= last; i++, n++) {
                    byte[] seg = getBytes(uris.get(i));
                    if (seg.length < 188 || seg[0] != 0x47) throw new IOException("Kein Videostück");
                    if (ts != null) ts.write(seg);
                    post(upload + "&n=" + n + "&d=" + String.format(Locale.US, "%.3f", durs.get(i)) + (i == first ? "&off=" + String.format(Locale.US, "%.2f", Math.max(0, from - starts.get(i))) : ""), seg, hh);
                    cb.progress((int) Math.round(100.0 * (n + 1) / total));
                }
                if (ts != null) { ts.close(); try { toMp4(tsF, keep, off, to - from); } catch (Throwable e) { keep.delete(); } tsF.delete(); }
                cb.done(true, "" + total);
            } catch (Exception e) { cb.done(false, e.getClass().getSimpleName() + ": " + e.getMessage()); }
        } }, "clip").start();
    }

    /** MPEG-TS → MP4 umpacken (ohne Neukodierung), ab off Sekunden für len Sekunden */
    static void toMp4(File in, File out, double off, double len) throws Exception {
        android.media.MediaExtractor ex = new android.media.MediaExtractor(); ex.setDataSource(in.getPath());
        android.media.MediaMuxer mx = new android.media.MediaMuxer(out.getPath(), android.media.MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        int[] map = new int[ex.getTrackCount()]; Arrays.fill(map, -1); int vt = -1;
        for (int i = 0; i < ex.getTrackCount(); i++) {
            android.media.MediaFormat f = ex.getTrackFormat(i); String mime = f.getString(android.media.MediaFormat.KEY_MIME);
            if (mime == null || !(mime.startsWith("video/") || mime.startsWith("audio/"))) continue;
            ex.selectTrack(i); map[i] = mx.addTrack(f); if (mime.startsWith("video/")) vt = i;
        }
        mx.start();
        java.nio.ByteBuffer buf = java.nio.ByteBuffer.allocate(4 * 1024 * 1024); android.media.MediaCodec.BufferInfo bi = new android.media.MediaCodec.BufferInfo();
        long t0 = -1, cut = -1, endUs = -1; boolean started = vt < 0;
        while (true) {
            int ti = ex.getSampleTrackIndex(); if (ti < 0) break;
            int size = ex.readSampleData(buf, 0); if (size < 0) break;
            long pts = ex.getSampleTime();
            if (t0 < 0) { t0 = pts; cut = t0 + (long) (off * 1e6); endUs = cut + (long) (len * 1e6); }
            boolean key = (ex.getSampleFlags() & android.media.MediaExtractor.SAMPLE_FLAG_SYNC) != 0;
            if (!started && ti == vt && key && pts >= cut - 1500000) { started = true; cut = Math.min(cut, pts); }
            if (started && pts >= cut && pts <= endUs && map[ti] >= 0) {
                bi.offset = 0; bi.size = size; bi.presentationTimeUs = pts - cut; bi.flags = key ? android.media.MediaCodec.BUFFER_FLAG_KEY_FRAME : 0;
                mx.writeSampleData(map[ti], buf, bi);
            }
            ex.advance();
        }
        mx.stop(); mx.release(); ex.release();
    }

    static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(90000); c.setInstanceFollowRedirects(true); return c;
    }
    static String get(String url) throws IOException { return new String(getBytes(url), "UTF-8"); }
    static byte[] getBytes(String url) throws IOException {
        HttpURLConnection c = open(url);
        int code = c.getResponseCode(); if (code >= 400) throw new IOException("HTTP " + code);
        InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int k;
        while ((k = in.read(b)) > 0) o.write(b, 0, k); in.close(); c.disconnect(); return o.toByteArray();
    }
    static void post(String url, byte[] body, JSONObject hh) throws Exception {
        HttpURLConnection c = open(url); c.setRequestMethod("POST"); c.setDoOutput(true);
        Iterator<String> it = hh.keys(); while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, hh.getString(k)); }
        c.setRequestProperty("Content-Type", "video/mp2t"); c.setFixedLengthStreamingMode(body.length);
        OutputStream os = c.getOutputStream(); os.write(body); os.close();
        int code = c.getResponseCode();
        if (code >= 400) { InputStream e = c.getErrorStream(); String m = e == null ? "" : U.read(e); throw new IOException("Upload " + code + " " + m); }
        c.disconnect();
    }
}
