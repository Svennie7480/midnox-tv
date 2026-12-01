package de.midnox.emby;

import android.content.Context;
import android.net.Uri;
import android.net.wifi.WifiManager;
import androidx.media3.common.C;
import androidx.media3.datasource.BaseDataSource;
import androidx.media3.datasource.DataSpec;
import java.io.IOException;
import java.net.*;
import java.nio.channels.DatagramChannel;
import java.util.Enumeration;

/**
 * Multicast-Empfang fuer rtp://QUELLE@GRUPPE:PORT (z. B. MagentaTV der 1. Generation).
 * Tritt der Gruppe bei (wenn moeglich quellenspezifisch, sonst normal), schneidet die RTP-Koepfe ab
 * und liefert den MPEG-TS-Datenstrom an den Player.
 */
@androidx.media3.common.util.UnstableApi
final class RtpDataSource extends BaseDataSource {
    final Context ctx;
    Uri uri;
    DatagramSocket sock;
    DatagramChannel chan;
    WifiManager.MulticastLock lock;
    InetAddress group; NetworkInterface ni;
    final byte[] buf = new byte[4096];
    int pos, lim;
    boolean opened;
    static volatile String lastInfo = "";

    RtpDataSource(Context c) { super(true); ctx = c.getApplicationContext(); }

    @Override public long open(DataSpec spec) throws IOException {
        uri = spec.uri;
        transferInitializing(spec);
        String host = uri.getHost(), src = uri.getUserInfo();
        int port = uri.getPort() > 0 ? uri.getPort() : 10000;
        if (host == null) throw new IOException("Ungültige Multicast-Adresse");
        group = InetAddress.getByName(host);
        ni = pickInterface();
        try {
            WifiManager wm = (WifiManager) ctx.getSystemService(Context.WIFI_SERVICE);
            if (wm != null) { lock = wm.createMulticastLock("midnox-multicast"); lock.setReferenceCounted(false); lock.acquire(); }
        } catch (Throwable ignored) {}
        StringBuilder dg = new StringBuilder((ni == null ? "keine Netzwerkkarte" : ni.getName()) + ":");
        boolean ok = false;
        // vorgewaermter Sender? Dann sofort loslegen (Daten der letzten Sekunden liegen schon bereit)
        if (!noWarm && src != null) {
            Object[] w = Warm.take(host + ":" + port + ":" + src);
            if (w != null) { osFd = (java.io.FileDescriptor) w[0]; @SuppressWarnings("unchecked") java.util.ArrayDeque<byte[]> q = (java.util.ArrayDeque<byte[]>) w[1]; warmQ = q; ok = true; dg.append(" vorgewärmt (" + q.size() + " Pakete)"); }
            else Warm.stop();   // Bandbreite fuer den neuen Sender freimachen
        }
        // 0) wie VLC: eigener Socket an die Gruppe gebunden, Beitritt mit Quelle direkt beim System, bis 10 s warten
        if (!ok && src != null && !src.isEmpty() && ni != null) {
            java.io.FileDescriptor fd = null;
            try {
                fd = joinOs(group, port, src, ni, dg);
                if (osFirst(fd, 10000)) { osFd = fd; ok = true; dg.append(" ok"); }
                else { dg.append(": kein Paket in 10 s"); android.system.Os.close(fd); }
            } catch (Throwable t) { dg.append(" nativ: " + t.getClass().getSimpleName() + (t.getMessage() == null ? "" : " " + t.getMessage())); try { if (fd != null) android.system.Os.close(fd); } catch (Throwable ignored) {} }
            if (!ok) dg.append(" ·");
        }
        // 1) quellenspezifisch (SSM) wie VLC
        if (!ok && src != null && !src.isEmpty() && ni != null) {
            DatagramChannel ch = null;
            try {
                ch = DatagramChannel.open(StandardProtocolFamily.INET);
                ch.setOption(StandardSocketOptions.SO_REUSEADDR, true);
                ch.bind(new InetSocketAddress(port));
                ch.join(group, ni, InetAddress.getByName(src));
                DatagramSocket ds = ch.socket();
                try { ds.setReceiveBufferSize(2 * 1024 * 1024); } catch (Throwable ignored) {}
                ds.setSoTimeout(3500);
                if (firstPacket(ds)) { chan = ch; sock = ds; ok = true; dg.append(" Quelle ok"); }
                else { dg.append(" Quelle: kein Paket in 3,5 s"); ch.close(); }
            } catch (Throwable t) { dg.append(" Quelle: " + t.getClass().getSimpleName() + (t.getMessage() == null ? "" : " " + t.getMessage())); try { if (ch != null) ch.close(); } catch (Throwable ignored) {} }
        }
        // 2) normaler Beitritt (ohne Quelle)
        if (!ok) {
            MulticastSocket ms = null;
            try {
                ms = new MulticastSocket(null);
                ms.setReuseAddress(true);
                ms.bind(new InetSocketAddress(port));
                if (ni != null) { try { ms.setNetworkInterface(ni); } catch (Exception ignored) {} }
                ms.joinGroup(new InetSocketAddress(group, port), ni);
                try { ms.setReceiveBufferSize(2 * 1024 * 1024); } catch (Throwable ignored) {}
                ms.setSoTimeout(4000);
                if (firstPacket(ms)) { sock = ms; ok = true; dg.append(" · ohne Quelle ok"); }
                else { dg.append(" · ohne Quelle: kein Paket in 4 s"); ms.close(); }
            } catch (Throwable t) { dg.append(" · ohne Quelle: " + t.getClass().getSimpleName() + (t.getMessage() == null ? "" : " " + t.getMessage())); try { if (ms != null) ms.close(); } catch (Throwable ignored) {} }
        }
        lastInfo = dg.toString();
        if (!ok) { release(); throw new IOException("Kein Multicast-Signal (" + lastInfo + ")"); }
        try { if (sock != null) sock.setSoTimeout(6000); } catch (Throwable ignored) {}
        opened = true;
        transferStarted(spec);
        return C.LENGTH_UNSET;
    }

    /** Wartet auf das erste Paket (bleibt im Puffer, damit nichts verloren geht). */
    boolean firstPacket(DatagramSocket ds) {
        try {
            DatagramPacket p = new DatagramPacket(buf, buf.length);
            ds.receive(p);
            pending = p.getLength();
            return true;
        } catch (Throwable t) { return false; }
    }
    int pending = -1;
    java.io.FileDescriptor osFd;
    java.util.ArrayDeque<byte[]> warmQ;
    boolean noWarm;   // Aufnahme: vorgewaermten Sender nicht wegnehmen

    /** Socket wie VLC: an die Gruppe binden, quellspezifisch beitreten (MCAST_JOIN_SOURCE_GROUP, sonst IP_ADD_SOURCE_MEMBERSHIP). */
    static java.io.FileDescriptor joinOs(InetAddress group, int port, String src, NetworkInterface ni, StringBuilder dg) throws Exception {
        if (!Mc.ok) throw new IllegalStateException("Bibliothek fehlt " + Mc.err);
        java.io.FileDescriptor fd = android.system.Os.socket(android.system.OsConstants.AF_INET, android.system.OsConstants.SOCK_DGRAM, android.system.OsConstants.IPPROTO_UDP);
        try {
            android.system.Os.setsockoptInt(fd, android.system.OsConstants.SOL_SOCKET, android.system.OsConstants.SO_REUSEADDR, 1);
            try { android.system.Os.setsockoptInt(fd, android.system.OsConstants.SOL_SOCKET, android.system.OsConstants.SO_RCVBUF, 4 * 1024 * 1024); } catch (Throwable ignored) {}
            try { android.system.Os.bind(fd, group, port); if (dg != null) dg.append(" an Gruppe"); }
            catch (Throwable t) { android.system.Os.bind(fd, Inet4Address.getByName("0.0.0.0"), port); if (dg != null) dg.append(" an alle"); }
            android.os.ParcelFileDescriptor d = android.os.ParcelFileDescriptor.dup(fd);
            int g = Mc.ip(group), q = Mc.ip(InetAddress.getByName(src));
            int r = Mc.join2(d.getFd(), g, ni.getIndex(), q);
            if (r == 0) { if (dg != null) dg.append(" (MCAST)"); }
            else { int r2 = Mc.join(d.getFd(), g, Mc.ip(Mc.v4(ni)), q); if (dg != null) dg.append(r2 == 0 ? " (IP)" : " Beitritt Fehler " + r + "/" + r2); }
            try { d.close(); } catch (Throwable ignored) {}
            return fd;
        } catch (Exception e) { try { android.system.Os.close(fd); } catch (Throwable ignored) {} throw e; }
    }

    /** Mit poll() bis zu ms auf ein Paket warten und es in buf lesen. */
    int osRecv(java.io.FileDescriptor fd, int ms) throws Exception {
        android.system.StructPollfd pf = new android.system.StructPollfd();
        pf.fd = fd; pf.events = (short) android.system.OsConstants.POLLIN;
        long end = System.currentTimeMillis() + ms;
        while (true) {
            int left = (int) (end - System.currentTimeMillis());
            if (left <= 0) return -1;
            int r;
            try { r = android.system.Os.poll(new android.system.StructPollfd[]{pf}, left); }
            catch (android.system.ErrnoException e) { if (e.errno == android.system.OsConstants.EINTR) continue; throw e; }
            if (r > 0) return android.system.Os.read(fd, buf, 0, buf.length);
        }
    }
    boolean osFirst(java.io.FileDescriptor fd, int ms) { try { int n = osRecv(fd, ms); if (n > 0) { pending = n; return true; } } catch (Throwable ignored) {} return false; }

    /** Netzwerkkarte fuer Multicast: LAN oder WLAN mit IPv4, keine Mobilfunk- oder VPN-Schnittstellen. */
    static NetworkInterface pickInterface() {
        NetworkInterface best = null; int bestScore = -1;
        try {
            for (Enumeration<NetworkInterface> e = NetworkInterface.getNetworkInterfaces(); e != null && e.hasMoreElements(); ) {
                NetworkInterface n = e.nextElement();
                if (!n.isUp() || n.isLoopback() || !n.supportsMulticast()) continue;
                boolean v4 = false;
                for (Enumeration<InetAddress> a = n.getInetAddresses(); a.hasMoreElements(); ) { InetAddress x = a.nextElement(); if (x instanceof Inet4Address && !x.isLinkLocalAddress()) v4 = true; }
                if (!v4) continue;
                String nm = n.getName().toLowerCase();
                int sc = nm.startsWith("eth") ? 3 : nm.startsWith("wlan") ? 2 : (nm.startsWith("rmnet") || nm.startsWith("tun") || nm.startsWith("ppp") || nm.startsWith("p2p")) ? 0 : 1;
                if (sc > bestScore) { best = n; bestScore = sc; }
            }
        } catch (Exception ignored) {}
        return best;
    }

    @Override public int read(byte[] b, int off, int len) throws IOException {
        if (len == 0) return 0;
        while (pos >= lim) fill();
        int n = Math.min(len, lim - pos);
        System.arraycopy(buf, pos, b, off, n);
        pos += n;
        bytesTransferred(n);
        return n;
    }

    /** Naechstes Paket holen und den RTP-Kopf entfernen. */
    void fill() throws IOException {
        int n;
        if (pending >= 0) { n = pending; pending = -1; }
        else if (warmQ != null && !warmQ.isEmpty()) { byte[] x = warmQ.poll(); n = Math.min(x.length, buf.length); System.arraycopy(x, 0, buf, 0, n); }
        else if (osFd != null) {
            try { n = osRecv(osFd, 6000); } catch (Exception e) { throw new IOException("Empfang: " + e.getMessage()); }
            if (n < 0) throw new IOException("Signal abgebrochen – Router (IGMP/Multicast) prüfen");
        }
        else {
            DatagramPacket p = new DatagramPacket(buf, buf.length);
            try { sock.receive(p); }
            catch (SocketTimeoutException e) { throw new IOException("Signal abgebrochen – Router (IGMP/Multicast) oder WLAN prüfen"); }
            n = p.getLength();
        }
        int start = 0, end = n;
        if (n >= 12 && (buf[0] & 0xC0) == 0x80) {   // RTP Version 2
            int cc = buf[0] & 0x0F;
            start = 12 + 4 * cc;
            if ((buf[0] & 0x10) != 0 && n >= start + 4) start += 4 + 4 * (((buf[start + 2] & 0xFF) << 8) | (buf[start + 3] & 0xFF));
            if ((buf[0] & 0x20) != 0) end -= buf[n - 1] & 0xFF;
        } else if (n > 0 && buf[0] != 0x47) { pos = lim = 0; return; }   // weder RTP noch TS: verwerfen
        pos = Math.max(0, start); lim = Math.max(pos, Math.min(end, n));
    }

    @Override public Uri getUri() { return uri; }

    @Override public void close() {
        uri = null; pos = lim = 0; pending = -1;
        try { if (sock instanceof MulticastSocket) ((MulticastSocket) sock).leaveGroup(new InetSocketAddress(group, 0), ni); } catch (Throwable ignored) {}
        try { if (chan != null) chan.close(); else if (sock != null) sock.close(); } catch (Throwable ignored) {}
        try { if (osFd != null) android.system.Os.close(osFd); } catch (Throwable ignored) {}
        osFd = null; warmQ = null;
        sock = null; chan = null;
        release();
        if (opened) { opened = false; transferEnded(); }
    }
    void release() { try { if (lock != null && lock.isHeld()) lock.release(); } catch (Throwable ignored) {} lock = null; }
}
