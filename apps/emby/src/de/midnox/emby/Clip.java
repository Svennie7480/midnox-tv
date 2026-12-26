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

    static void run(final String m3u8, final double from, final double to, final String upload, final String headers, final Cb cb) {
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
                for (int i = first; i <= last; i++, n++) {
                    byte[] seg = getBytes(uris.get(i));
                    if (seg.length < 188 || seg[0] != 0x47) throw new IOException("Kein Videostück");
                    post(upload + "&n=" + n + "&d=" + String.format(Locale.US, "%.3f", durs.get(i)) + (i == first ? "&off=" + String.format(Locale.US, "%.2f", Math.max(0, from - starts.get(i))) : ""), seg, hh);
                    cb.progress((int) Math.round(100.0 * (n + 1) / total));
                }
                cb.done(true, "" + total);
            } catch (Exception e) { cb.done(false, e.getClass().getSimpleName() + ": " + e.getMessage()); }
        } }, "clip").start();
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
