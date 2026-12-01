package de.midnox.emby;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;

/** Live-TV-Aufnahme: schreibt den MPEG-TS-Strom eines Senders in eine Datei (laeuft als Vordergrund-Dienst weiter). */
@androidx.media3.common.util.UnstableApi
public class Rec extends Service {
    static final class Job {
        String id, cid, ch, title, url, ua, ref, err = ""; long start, end, bytes; File file; volatile boolean run = true; Thread t;
        JSONObject json() throws JSONException { return new JSONObject().put("id", id).put("cid", cid).put("ch", ch).put("title", title).put("start", start).put("end", end).put("bytes", bytes).put("path", file.getAbsolutePath()).put("err", err); }
    }
    static final List<Job> jobs = Collections.synchronizedList(new ArrayList<Job>());
    static Context app;

    static File dir(Context c) {
        File d = c.getExternalFilesDir(Environment.DIRECTORY_MOVIES);
        if (d == null) d = c.getFilesDir();
        d = new File(d, "Aufnahmen"); d.mkdirs(); return d;
    }
    static String safe(String s) { return s == null ? "" : s.replaceAll("[\\\\/:*?\"<>|\\n\\r]", " ").replaceAll("\\s+", " ").trim(); }

    /** Startet eine Aufnahme. @return Fehlertext oder "" */
    public static String start(Context c, String cid, String ch, String title, String url, String ua, String ref, long end) {
        app = c.getApplicationContext();
        if (url == null || url.isEmpty()) return "Keine Adresse für diesen Sender";
        if (url.contains(".m3u8")) return "Dieser Sender kommt als HLS-Stream – den kann ich noch nicht aufnehmen.";
        synchronized (jobs) { for (Job j : jobs) if (j.cid.equals(cid) && j.run) return "Dieser Sender wird schon aufgenommen"; }
        if (dir(c).getUsableSpace() < 800L * 1024 * 1024) return "Zu wenig Speicher frei (unter 800 MB)";
        Job j = new Job();
        j.id = "r" + System.currentTimeMillis(); j.cid = cid; j.ch = ch; j.title = title == null || title.isEmpty() ? ch : title;
        j.url = url; j.ua = ua; j.ref = ref; j.start = System.currentTimeMillis();
        j.end = end > j.start ? Math.min(end, j.start + 6 * 3600000L) : j.start + 2 * 3600000L;
        String name = safe(ch) + " – " + safe(j.title) + " – " + new SimpleDateFormat("yyyy-MM-dd HH-mm", Locale.GERMANY).format(new Date(j.start));
        if (name.length() > 120) name = name.substring(0, 120);
        j.file = new File(dir(c), name + ".ts");
        jobs.add(j);
        Intent i = new Intent(c, Rec.class);
        try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception e) { jobs.remove(j); return "Aufnahme-Dienst ließ sich nicht starten"; }
        final Job fj = j;
        j.t = new Thread(new Runnable() { public void run() { loop(fj); } }, "rec-" + j.id); j.t.start();
        return "";
    }
    public static void stop(String id) {
        synchronized (jobs) { for (Job j : jobs) if (id == null || id.isEmpty() || j.id.equals(id) || j.cid.equals(id)) j.run = false; }
    }

    static void loop(Job j) {
        byte[] b = new byte[64 * 1024];
        try (FileOutputStream out = new FileOutputStream(j.file, true)) {
            int fails = 0; long lastCheck = 0;
            while (j.run && System.currentTimeMillis() < j.end) {
                Closeable src = null;
                try {
                    if (j.url.startsWith("rtp://") || j.url.startsWith("udp://")) {
                        RtpDataSource r = new RtpDataSource(app); r.noWarm = true; src = new RtpClose(r);
                        r.open(new androidx.media3.datasource.DataSpec(Uri.parse(j.url)));
                        while (j.run && System.currentTimeMillis() < j.end) {
                            int n = r.read(b, 0, b.length); if (n > 0) { out.write(b, 0, n); j.bytes += n; fails = 0; }
                            if (System.currentTimeMillis() - lastCheck > 15000) { lastCheck = System.currentTimeMillis(); if (!space(j)) break; }
                        }
                    } else {
                        HttpURLConnection h = (HttpURLConnection) new URL(j.url).openConnection();
                        h.setConnectTimeout(10000); h.setReadTimeout(15000); h.setInstanceFollowRedirects(true);
                        if (j.ua != null && !j.ua.isEmpty()) h.setRequestProperty("User-Agent", j.ua);
                        if (j.ref != null && !j.ref.isEmpty()) h.setRequestProperty("Referer", j.ref);
                        String ct = String.valueOf(h.getContentType()).toLowerCase(Locale.ROOT);
                        if (ct.contains("mpegurl")) { j.err = "HLS-Stream – Aufnahme nicht möglich"; break; }
                        final HttpURLConnection fh = h; src = new Closeable() { public void close() { fh.disconnect(); } };
                        InputStream in = h.getInputStream();
                        int n;
                        while (j.run && System.currentTimeMillis() < j.end && (n = in.read(b)) > 0) {
                            out.write(b, 0, n); j.bytes += n; fails = 0;
                            if (System.currentTimeMillis() - lastCheck > 15000) { lastCheck = System.currentTimeMillis(); if (!space(j)) break; }
                        }
                    }
                } catch (Throwable t) { j.err = t.getMessage() == null ? t.toString() : t.getMessage(); }
                finally { try { if (src != null) src.close(); } catch (Throwable ignored) {} }
                if (!j.run || System.currentTimeMillis() >= j.end || !space(j)) break;
                if (++fails > 30) break;
                try { Thread.sleep(2000); } catch (InterruptedException e) { break; }   // Verbindung weg: neu verbinden
            }
        } catch (Throwable t) { j.err = String.valueOf(t.getMessage()); }
        j.run = false;
        try { JSONObject m = j.json(); m.put("end", System.currentTimeMillis()); write(new File(j.file.getPath() + ".json"), m.toString()); } catch (Throwable ignored) {}
        if (j.bytes == 0) { j.file.delete(); new File(j.file.getPath() + ".json").delete(); }
        jobs.remove(j);
        if (app != null) { Intent i = new Intent(app, Rec.class).setAction("upd"); try { app.startService(i); } catch (Throwable ignored) {} }
    }
    static boolean space(Job j) { if (j.file.getParentFile().getUsableSpace() < 300L * 1024 * 1024) { j.err = "Speicher voll"; return false; } return true; }
    static final class RtpClose implements Closeable { final RtpDataSource r; RtpClose(RtpDataSource r) { this.r = r; } public void close() { r.close(); } }
    static void write(File f, String s) throws IOException { try (FileOutputStream o = new FileOutputStream(f)) { o.write(s.getBytes("UTF-8")); } }
    static String read(File f) { try (FileInputStream in = new FileInputStream(f)) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toString("UTF-8"); } catch (Exception e) { return null; } }

    public static String state() {
        JSONArray a = new JSONArray();
        synchronized (jobs) { for (Job j : jobs) try { a.put(j.json()); } catch (Exception ignored) {} }
        return a.toString();
    }
    public static String list(Context c) {
        JSONArray a = new JSONArray();
        File[] fs = dir(c).listFiles(); if (fs == null) return "[]";
        Arrays.sort(fs, new Comparator<File>() { public int compare(File x, File y) { return Long.compare(y.lastModified(), x.lastModified()); } });
        for (File f : fs) {
            if (!f.getName().endsWith(".ts")) continue;
            try {
                JSONObject o = new JSONObject();
                String m = read(new File(f.getPath() + ".json"));
                if (m != null) o = new JSONObject(m);
                boolean act = false; synchronized (jobs) { for (Job j : jobs) if (j.file.equals(f)) { act = true; o = j.json(); } }
                if (!o.has("title")) o.put("title", f.getName().replace(".ts", "")).put("ch", "").put("start", f.lastModified()).put("end", f.lastModified());
                o.put("path", f.getAbsolutePath()).put("bytes", f.length()).put("active", act);
                a.put(o);
            } catch (Exception ignored) {}
        }
        return a.toString();
    }
    public static boolean del(Context c, String path) {
        File f = new File(path);
        if (!f.getParentFile().equals(dir(c))) return false;
        synchronized (jobs) { for (Job j : jobs) if (j.file.equals(f)) j.run = false; }
        new File(path + ".json").delete();
        return f.delete();
    }
    public static long free(Context c) { return dir(c).getUsableSpace(); }

    // ------------------------------------------------------------ Dienst (Benachrichtigung)
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public int onStartCommand(Intent i, int f, int id) {
        if (i != null && "stop".equals(i.getAction())) stop(null);
        app = getApplicationContext();
        if (jobs.isEmpty()) { if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true); stopSelf(); return START_NOT_STICKY; }
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        String CH = "rec";
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) nm.createNotificationChannel(new NotificationChannel(CH, "Aufnahmen", NotificationManager.IMPORTANCE_LOW));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        StringBuilder t = new StringBuilder(); synchronized (jobs) { for (Job j : jobs) { if (t.length() > 0) t.append(" · "); t.append(j.ch).append(": ").append(j.title); } }
        int pf = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, Rec.class).setAction("stop"), pf);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), pf);
        b.setSmallIcon(android.R.drawable.presence_video_online).setContentTitle("⏺ Aufnahme läuft").setContentText(t.toString()).setContentIntent(open).setOngoing(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Alle stoppen", stop);
        if (Build.VERSION.SDK_INT >= 29) startForeground(8, b.build(), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(8, b.build());
        return START_NOT_STICKY;
    }
}
