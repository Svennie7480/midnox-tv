package de.midnox.emby.live;

/** Verbindet die Live-Pakete mit dem Multicast-Empfaenger (Diagnose-Text). */
final class RtpInfo {
    static String get() {
        try { java.lang.reflect.Field f = Class.forName("de.midnox.emby.RtpDataSource").getDeclaredField("lastInfo"); f.setAccessible(true); return String.valueOf(f.get(null)); }
        catch (Throwable t) { return ""; }
    }
}
