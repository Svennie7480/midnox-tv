package de.midnox.preise;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Prueft im Hintergrund alle paar Stunden, ob ein Preisalarm zutrifft, und meldet neue Treffer. */
public class AlertJob extends JobService {
    @Override public boolean onStartJob(final JobParameters p) {
        new Thread(new Runnable() { public void run() {
            try { check(); } catch (Exception ignored) {}
            jobFinished(p, false);
        } }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters p) { return true; }

    void check() throws Exception {
        SharedPreferences sp = getSharedPreferences("mp", 0);
        String server = sp.getString("server", ""), alerts = sp.getString("alerts", "");
        if (server.length() == 0 || alerts.length() == 0) return;
        server = server.replaceAll("/+$", "");
        HttpURLConnection c = (HttpURLConnection) new URL(server + (server.contains("?") ? "&" : "?") + "a=check").openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setRequestMethod("POST"); c.setDoOutput(true);
        c.setRequestProperty("User-Agent", "midnox-preise/1.0");
        OutputStream o = c.getOutputStream(); o.write(alerts.getBytes("UTF-8")); o.close();
        if (c.getResponseCode() != 200) return;
        InputStream in = c.getInputStream(); ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n;
        while ((n = in.read(b)) > 0) bo.write(b, 0, n);
        JSONArray m = new JSONObject(bo.toString("UTF-8")).getJSONArray("matches");
        Set<String> seen = new HashSet<String>(sp.getStringSet("seen", new HashSet<String>()));
        StringBuilder txt = new StringBuilder(); int fresh = 0; String first = "";
        for (int i = 0; i < m.length(); i++) {
            JSONObject x = m.getJSONObject(i);
            String key = x.optString("id") + "|" + x.optDouble("price");
            if (seen.contains(key)) continue;
            seen.add(key); fresh++;
            String line = x.optString("title") + " – " + String.format(java.util.Locale.GERMANY, "%.2f €", x.optDouble("price")) + " bei " + x.optString("chain");
            if (fresh <= 4) { if (txt.length() > 0) txt.append("\n"); txt.append(line); }
            if (fresh == 1) first = line;
        }
        if (fresh == 0) return;
        if (seen.size() > 400) seen = new HashSet<String>();
        sp.edit().putStringSet("seen", seen).apply();
        notify(fresh == 1 ? "Preisalarm: Treffer!" : "Preisalarm: " + fresh + " Treffer", fresh == 1 ? first : txt.toString());
    }

    void notify(String title, String text) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("alarm", "Preisalarm", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent pi = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "alarm") : new Notification.Builder(this);
        nb.setSmallIcon(R.drawable.ic_notif).setContentTitle(title).setContentText(text.split("\n")[0]).setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(pi).setAutoCancel(true);
        nm.notify(77, nb.build());
    }
}
