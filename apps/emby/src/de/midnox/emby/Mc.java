package de.midnox.emby;

import java.net.*;

/** Quellspezifischer Multicast-Beitritt (IGMPv3, IP_ADD_SOURCE_MEMBERSHIP) ueber eine winzige native Bibliothek. */
final class Mc {
    static boolean ok; static String err = "";
    static { try { System.loadLibrary("mcjoin"); ok = true; } catch (Throwable t) { err = t.getClass().getSimpleName(); } }
    static native int join(int fd, int group, int iface, int source);
    static native int join2(int fd, int group, int ifindex, int source);
    static int ip(InetAddress a) { byte[] b = a == null ? new byte[4] : a.getAddress(); return (b[0] & 0xff) | (b[1] & 0xff) << 8 | (b[2] & 0xff) << 16 | (b[3] & 0xff) << 24; }
    static Inet4Address v4(NetworkInterface ni) {
        try { for (java.util.Enumeration<InetAddress> e = ni.getInetAddresses(); e.hasMoreElements();) { InetAddress a = e.nextElement(); if (a instanceof Inet4Address) return (Inet4Address) a; } } catch (Throwable ignored) {}
        return null;
    }
}
