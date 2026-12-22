package de.midnox.emby;

import android.app.*;
import android.content.*;
import android.os.*;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.*;
import org.json.*;

/** Downloads: Filme und Folgen fuer unterwegs auf dem Geraet speichern (Vordergrund-Dienst, setzt abgebrochene Downloads fort). */
public class Dl extends Service {
    static final class Job {
        String id, url, err = ""; JSONObject meta; long bytes, total; File file; volatile boolean run = true; Thread t;
    }
    static final List<Job> jobs = Collections.synchronizedList(new ArrayList<Job>());
    static Context app;

    static File dir(Context c) {
        File d = c.getExternalFilesDir(Environment.DIRECTORY_MOVIES);
        if (d == null) d = c.getFilesDir();
        d = new File(d, "Downloads"); d.mkdirs(); return d;
    }
    static String safeId(String s) { return s == null ? "x" : s.replaceAll("[^A-Za-z0-9_-]", ""); }

    /** Startet einen Download. meta: Titel, Bild, Laufzeit usw. als JSON. @return Fehlertext oder "" */
    public static String start(Context c, String id, String url, String poster, String metaJson) {
        app = c.getApplicationContext();
        id = safeId(id);
        synchronized (jobs) { for (Job j : jobs) if (j.id.equals(id)) return "Wird schon geladen"; }
        if (dir(c).getUsableSpace() < 1024L * 1024 * 1024) return "Zu wenig Speicher frei (unter 1 GB)";
        Job j = new Job(); j.id = id; j.url = url;
        try { j.meta = new JSONObject(metaJson == null ? "{}" : metaJson); } catch (Exception e) { j.meta = new JSONObject(); }
        j.file = new File(dir(c), id + ".video");
        try { j.meta.put("id", id).put("added", System.currentTimeMillis()).put("done", false); Rec.write(new File(dir(c), id + ".json"), j.meta.toString()); } catch (Exception ignored) {}
        jobs.add(j);
        Intent i = new Intent(c, Dl.class);
        try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception e) { jobs.remove(j); return "Download-Dienst ließ sich nicht starten"; }
        final Job fj = j; final String fp = poster;
        j.t = new Thread(new Runnable() { public void run() { if (fp != null && !fp.isEmpty()) img(fp, new File(dir(app), fj.id + ".jpg")); loop(fj); } }, "dl-" + id); j.t.start();
        return "";
    }

    static void img(String url, File f) {
        if (f.exists() && f.length() > 0) return;
        try { HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection(); h.setConnectTimeout(10000); h.setReadTimeout(20000);
            try (InputStream in = h.getInputStream(); FileOutputStream o = new FileOutputStream(f)) { byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); }
        } catch (Throwable ignored) { f.delete(); }
    }

    static void loop(Job j) {
        byte[] b = new byte[128 * 1024];
        int fails = 0; long lastUpd = 0;
        while (j.run) {
            HttpURLConnection h = null;
            try {
                long have = j.file.exists() ? j.file.length() : 0;
                h = (HttpURLConnection) new URL(j.url).openConnection();
                h.setConnectTimeout(15000); h.setReadTimeout(60000); h.setInstanceFollowRedirects(true);
                if (have > 0) h.setRequestProperty("Range", "bytes=" + have + "-");
                int code = h.getResponseCode();
                if (code == 416) break;                                    // schon komplett
                if (code >= 400) { j.err = "Server antwortet mit Fehler " + code; if (code == 401 || code == 403) { j.err = "Der Server erlaubt diesem Konto keine Downloads"; break; } throw new IOException(j.err); }
                boolean append = have > 0 && code == 206;
                long len = h.getContentLengthLong();
                j.total = len > 0 ? (append ? have + len : len) : 0;
                j.bytes = append ? have : 0;
                try (InputStream in = h.getInputStream(); FileOutputStream out = new FileOutputStream(j.file, append)) {
                    int n;
                    while (j.run && (n = in.read(b)) > 0) {
                        out.write(b, 0, n); j.bytes += n; fails = 0;
                        if (System.currentTimeMillis() - lastUpd > 2000) {
                            lastUpd = System.currentTimeMillis(); notifyUpd();
                            if (j.file.getParentFile().getUsableSpace() < 300L * 1024 * 1024) { j.err = "Speicher voll"; j.run = false; }
                        }
                    }
                }
                if (j.run && (j.total == 0 || j.bytes >= j.total)) break;          // fertig
            } catch (Throwable t) { j.err = t.getMessage() == null ? t.toString() : t.getMessage(); }
            finally { if (h != null) try { h.disconnect(); } catch (Throwable ignored) {} }
            if (!j.run) break;
            if (++fails > 40) break;
            try { Thread.sleep(3000); } catch (InterruptedException e) { break; }   // Verbindung weg: fortsetzen
        }
        boolean ok = j.run && j.file.exists() && j.file.length() > 1024 * 1024 && (j.total == 0 || j.bytes >= j.total);
        try {
            File mf = new File(dir(app), j.id + ".json");
            j.meta.put("done", ok).put("bytes", j.file.exists() ? j.file.length() : 0).put("err", ok ? "" : j.err).put("finished", System.currentTimeMillis());
            Rec.write(mf, j.meta.toString());
        } catch (Throwable ignored) {}
        jobs.remove(j);
        notifyUpd();
        if (app != null && Bridge.out != null) Bridge.out.js("window.DL&&DL.onDone(" + JSONObject.quote(j.id) + "," + ok + ")");
    }

    static void notifyUpd() { if (app != null) { Intent i = new Intent(app, Dl.class).setAction("upd"); try { app.startService(i); } catch (Throwable ignored) {} } }

    public static String list(Context c) {
        JSONArray a = new JSONArray();
        File[] fs = dir(c).listFiles(); if (fs == null) return "[]";
        Arrays.sort(fs, new Comparator<File>() { public int compare(File x, File y) { return Long.compare(y.lastModified(), x.lastModified()); } });
        for (File f : fs) {
            if (!f.getName().endsWith(".json")) continue;
            try {
                String id = f.getName().replace(".json", "");
                JSONObject o = new JSONObject(Rec.read(f));
                File v = new File(dir(c), id + ".video"), p = new File(dir(c), id + ".jpg");
                o.put("path", v.getAbsolutePath()).put("img", p.exists() ? "file://" + p.getAbsolutePath() : "");
                boolean act = false;
                synchronized (jobs) { for (Job j : jobs) if (j.id.equals(id)) { act = true; o.put("bytes", j.bytes).put("total", j.total).put("err", j.err); } }
                if (!act && !o.optBoolean("done")) o.put("bytes", v.exists() ? v.length() : 0);
                o.put("active", act);
                a.put(o);
            } catch (Exception ignored) {}
        }
        return a.toString();
    }
    public static boolean del(Context c, String id) {
        id = safeId(id);
        synchronized (jobs) { for (Job j : jobs) if (j.id.equals(id)) j.run = false; }
        boolean r = new File(dir(c), id + ".video").delete();
        new File(dir(c), id + ".json").delete(); new File(dir(c), id + ".jpg").delete();
        return r;
    }

    // ------------------------------------------------------------ Dienst (Benachrichtigung mit Fortschritt)
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public int onStartCommand(Intent i, int f, int sid) {
        if (i != null && "stop".equals(i.getAction())) synchronized (jobs) { for (Job j : jobs) j.run = false; }
        app = getApplicationContext();
        if (jobs.isEmpty()) { if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true); stopSelf(); return START_NOT_STICKY; }
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        String CH = "dl";
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) nm.createNotificationChannel(new NotificationChannel(CH, "Downloads", NotificationManager.IMPORTANCE_LOW));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        long bytes = 0, total = 0; String title = ""; int n = 0;
        synchronized (jobs) { for (Job j : jobs) { n++; bytes += j.bytes; total += j.total; if (title.isEmpty()) title = j.meta.optString("title"); } }
        int pf = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent stop = PendingIntent.getService(this, 2, new Intent(this, Dl.class).setAction("stop"), pf);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), pf);
        String txt = (n > 1 ? n + " Downloads · " : title + " · ") + String.format(Locale.GERMANY, "%.1f", bytes / 1073741824.0) + (total > 0 ? String.format(Locale.GERMANY, " von %.1f GB", total / 1073741824.0) : " GB");
        b.setSmallIcon(android.R.drawable.stat_sys_download).setContentTitle("midnox Media lädt herunter").setContentText(txt).setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Anhalten", stop);
        if (total > 0) b.setProgress(1000, (int) (bytes * 1000 / total), false); else b.setProgress(0, 0, true);
        if (Build.VERSION.SDK_INT >= 29) startForeground(9, b.build(), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(9, b.build());
        return START_NOT_STICKY;
    }

    /** Schnittstelle fuer die Oberflaeche: window.Dl */
    public static class Bridge {
        interface Out { void js(String code); }
        static Out out;
        final Context c;
        Bridge(Context c, Out o) { this.c = c; out = o; }
        @JavascriptInterface public String start(String id, String url, String poster, String meta) { return Dl.start(c, id, url, poster, meta); }
        @JavascriptInterface public String list() { return Dl.list(c); }
        @JavascriptInterface public boolean del(String id) { return Dl.del(c, id); }
        @JavascriptInterface public void cancel(String id) { synchronized (jobs) { for (Job j : jobs) if (j.id.equals(safeId(id))) j.run = false; } }
        @JavascriptInterface public double free() { return dir(c).getUsableSpace(); }
    }
}
