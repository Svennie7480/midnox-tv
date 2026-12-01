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
        boolean ok = false; String mode = "";
        if (src != null && !src.isEmpty() && ni != null) {
            try {   // quellenspezifisch (SSM) wie VLC
                DatagramChannel ch = DatagramChannel.open(StandardProtocolFamily.INET);
                try {
                    ch.setOption(StandardSocketOptions.SO_REUSEADDR, true);
                    ch.bind(new InetSocketAddress(port));
                    ch.join(group, ni, InetAddress.getByName(src));
                    chan = ch; sock = ch.socket(); ok = true; mode = "Quelle " + src;
                } catch (Throwable t) { try { ch.close(); } catch (Throwable ignored) {} }
            } catch (Throwable ignored) {}
        }
        if (!ok) {
            MulticastSocket ms = new MulticastSocket(null);
            ms.setReuseAddress(true);
            ms.bind(new InetSocketAddress(port));
            if (ni != null) { try { ms.setNetworkInterface(ni); } catch (Exception ignored) {} }
            try { ms.joinGroup(new InetSocketAddress(group, port), ni); }
            catch (IOException e) { ms.close(); release(); throw new IOException("Multicast-Beitritt nicht möglich: " + e.getMessage()); }
            sock = ms; mode = "ohne Quelle";
        }
        try { sock.setReceiveBufferSize(2 * 1024 * 1024); } catch (Throwable ignored) {}
        sock.setSoTimeout(6000);
        lastInfo = (ni == null ? "?" : ni.getName()) + " · " + mode;
        opened = true;
        transferStarted(spec);
        return C.LENGTH_UNSET;
    }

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
        DatagramPacket p = new DatagramPacket(buf, buf.length);
        try { sock.receive(p); }
        catch (SocketTimeoutException e) { throw new IOException("Kein Multicast-Signal – Router (IGMP/Multicast) oder Telekom-Anschluss prüfen"); }
        int n = p.getLength(), start = 0, end = n;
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
        uri = null; pos = lim = 0;
        try { if (sock instanceof MulticastSocket) ((MulticastSocket) sock).leaveGroup(new InetSocketAddress(group, 0), ni); } catch (Throwable ignored) {}
        try { if (chan != null) chan.close(); else if (sock != null) sock.close(); } catch (Throwable ignored) {}
        sock = null; chan = null;
        release();
        if (opened) { opened = false; transferEnded(); }
    }
    void release() { try { if (lock != null && lock.isHeld()) lock.release(); } catch (Throwable ignored) {} lock = null; }
}
