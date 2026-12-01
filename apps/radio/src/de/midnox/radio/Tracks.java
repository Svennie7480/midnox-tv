package de.midnox.radio;

import android.content.Context;
import java.util.*;
import org.json.*;

/** Gemerkte Titel ("Titel merken"). */
final class Tracks {
    static final class T { String artist, title, station; long at; String q() { return (artist.isEmpty() ? "" : artist + " ") + title; } }

    static List<T> list(Context c) {
        List<T> l = new ArrayList<>();
        try { JSONArray a = new JSONArray(U.prefs(c).getString("tracks", "[]"));
            for (int i = 0; i < a.length(); i++) { JSONObject o = a.getJSONObject(i); T t = new T(); t.artist = o.optString("a"); t.title = o.optString("t"); t.station = o.optString("s"); t.at = o.optLong("at"); l.add(t); } } catch (Exception ignored) {}
        return l;
    }
    static void save(Context c, List<T> l) {
        JSONArray a = new JSONArray();
        try { for (T t : l) a.put(new JSONObject().put("a", t.artist).put("t", t.title).put("s", t.station).put("at", t.at)); } catch (Exception ignored) {}
        U.prefs(c).edit().putString("tracks", a.toString()).apply();
    }
    static boolean has(Context c, String artist, String title) {
        for (T t : list(c)) if (t.title.equalsIgnoreCase(title) && t.artist.equalsIgnoreCase(artist)) return true;
        return false;
    }
    /** @return true wenn neu gemerkt, false wenn schon vorhanden (dann entfernt) */
    static boolean toggle(Context c, String artist, String title, String station) {
        List<T> l = list(c);
        for (Iterator<T> it = l.iterator(); it.hasNext();) { T t = it.next(); if (t.title.equalsIgnoreCase(title) && t.artist.equalsIgnoreCase(artist)) { it.remove(); save(c, l); return false; } }
        T t = new T(); t.artist = artist; t.title = title; t.station = station; t.at = System.currentTimeMillis();
        l.add(0, t);
        while (l.size() > 500) l.remove(l.size() - 1);
        save(c, l);
        return true;
    }
    static void remove(Context c, T x) {
        List<T> l = list(c);
        for (Iterator<T> it = l.iterator(); it.hasNext();) { T t = it.next(); if (t.at == x.at && t.title.equals(x.title)) { it.remove(); break; } }
        save(c, l);
    }
}
