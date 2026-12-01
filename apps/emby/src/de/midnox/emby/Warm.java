package de.midnox.emby;

import android.content.Context;
import android.net.Uri;
import android.net.wifi.WifiManager;
import java.io.FileDescriptor;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.ArrayDeque;

/**
 * Schnelles Umschalten bei MagentaTV: der naechste Sender laeuft im Hintergrund schon mit.
 * Die letzten Sekunden werden gepuffert, damit der Player beim Umschalten sofort ein Bild findet.
 */
public final class Warm {
    static final Object L = new Object();
    static final long KEEP_MS = 2500;
    static String key; static FileDescriptor fd; static Thread th; static volatile boolean run;
    static final ArrayDeque<byte[]> q = new ArrayDeque<>(); static final ArrayDeque<Long> at = new ArrayDeque<>();
    static WifiManager.MulticastLock lock;

    public static void start(Context c, String url) {
        if (url == null || !url.startsWith("rtp://")) { stop(); return; }
        Uri u = Uri.parse(url);
        String host = u.getHost(), src = u.getUserInfo(); int port = u.getPort() > 0 ? u.getPort() : 10000;
        if (host == null || src == null || src.isEmpty()) { stop(); return; }
        String k = host + ":" + port + ":" + src;
        synchronized (L) { if (k.equals(key) && run) return; }
        stop();
        try {
            NetworkInterface ni = RtpDataSource.pickInterface(); if (ni == null) return;
            final FileDescriptor f = RtpDataSource.joinOs(InetAddress.getByName(host), port, src, ni, null);
            try { WifiManager wm = (WifiManager) c.getApplicationContext().getSystemService(Context.WIFI_SERVICE); if (wm != null) { lock = wm.createMulticastLock("midnox-warm"); lock.setReferenceCounted(false); lock.acquire(); } } catch (Throwable ignored) {}
            synchronized (L) { key = k; fd = f; run = true; q.clear(); at.clear(); }
            th = new Thread(new Runnable() { public void run() { drain(f); } }, "mc-warm");
            th.start();
        } catch (Throwable ignored) {}
    }

    static void drain(FileDescriptor f) {
        byte[] b = new byte[4096];
        android.system.StructPollfd pf = new android.system.StructPollfd(); pf.fd = f; pf.events = (short) android.system.OsConstants.POLLIN;
        while (run) {
            try {
                if (android.system.Os.poll(new android.system.StructPollfd[]{pf}, 200) <= 0) continue;
                int n;
                synchronized (L) {
                    if (!run || fd != f) return;
                    n = android.system.Os.read(f, b, 0, b.length);
                    if (n <= 0) continue;
                    byte[] x = new byte[n]; System.arraycopy(b, 0, x, 0, n);
                    long now = System.currentTimeMillis();
                    q.add(x); at.add(now);
                    while (!at.isEmpty() && now - at.peek() > KEEP_MS) { at.poll(); q.poll(); }
                }
            } catch (Throwable t) { if (!run) return; try { Thread.sleep(100); } catch (InterruptedException e) { return; } }
        }
    }

    /** Uebernimmt den vorgewaermten Sender (Socket + gepufferte Pakete) oder null. */
    static Object[] take(String k) {
        synchronized (L) {
            if (!run || fd == null || !k.equals(key) || q.isEmpty()) return null;
            Object[] r = {fd, new ArrayDeque<>(q)};
            run = false; fd = null; key = null; q.clear(); at.clear();
            relLock();
            return r;
        }
    }

    public static void stop() {
        FileDescriptor f;
        synchronized (L) { run = false; f = fd; fd = null; key = null; q.clear(); at.clear(); relLock(); }
        if (f != null) try { android.system.Os.close(f); } catch (Throwable ignored) {}
    }
    static void relLock() { try { if (lock != null && lock.isHeld()) lock.release(); } catch (Throwable ignored) {} lock = null; }
}
