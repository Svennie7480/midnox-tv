package de.midnox.radio;

import android.content.Context;
import java.util.*;
import org.json.*;

/** Verkehrsmeldungen der Autobahn GmbH (verkehr.autobahn.de, offene Schnittstelle). */
final class Traffic {
    static final String BASE = "https://verkehr.autobahn.de/o/autobahn/";
    static final String DEFAULT = "A1,A20,A21,A7";
    static final String[] COMMON = {"A1","A2","A3","A4","A5","A6","A7","A8","A9","A10","A19","A20","A21","A23","A24","A25","A26","A27","A28","A29","A30","A31","A33","A40","A42","A43","A44","A45","A46","A57","A59","A61","A63","A65","A66","A67","A70","A71","A72","A73","A81","A92","A93","A94","A95","A96","A99","A100","A210","A215","A250","A255","A261","A352","A391","A392","A395"};

    static final class Item {
        String road, title, sub, text, kind; boolean blocked, closure;
        String spoken() {
            StringBuilder b = new StringBuilder();
            b.append(road.replace("A", "A ")).append(": ").append(title.replaceFirst("^[A-Z]+\\d+\\s*[|:\\-]?\\s*", ""));
            if (!sub.isEmpty()) b.append(". ").append(sub);
            if (!text.isEmpty()) b.append(". ").append(text.length() > 220 ? text.substring(0, 220) : text);
            return b.toString().replace("|", " ").replace("→", " nach ").replace("<->", " und ");
        }
    }

    static String[] roads(Context c) {
        String s = U.prefs(c).getString("tr_roads", DEFAULT);
        List<String> l = new ArrayList<>();
        for (String r : s.split(",")) { r = r.trim().toUpperCase(Locale.ROOT); if (!r.isEmpty() && r.matches("A\\d{1,3}")) l.add(r); }
        return l.toArray(new String[0]);
    }
    static void setRoads(Context c, List<String> l) {
        StringBuilder b = new StringBuilder();
        for (String r : l) { if (b.length() > 0) b.append(','); b.append(r); }
        U.prefs(c).edit().putString("tr_roads", b.toString()).apply();
        cache.clear();
    }

    static final Map<String, Object[]> cache = new HashMap<>();   // road -> {time, List<Item>}

    static synchronized List<Item> road(String road) {
        Object[] c = cache.get(road);
        if (c != null && System.currentTimeMillis() - (Long) c[0] < 150000L) { @SuppressWarnings("unchecked") List<Item> l = (List<Item>) c[1]; return l; }
        List<Item> out = new ArrayList<>();
        boolean ok = false;
        for (String kind : new String[]{"warning", "closure"}) {
            try {
                JSONObject o = new JSONObject(U.get(BASE + road + "/services/" + kind));
                JSONArray a = o.optJSONArray(kind);
                ok = true;
                if (a == null) continue;
                for (int i = 0; i < a.length(); i++) {
                    JSONObject j = a.getJSONObject(i);
                    if ("true".equals(j.optString("future"))) continue;
                    Item it = new Item();
                    it.road = road; it.kind = kind; it.closure = kind.equals("closure");
                    it.title = j.optString("title", "").trim();
                    it.sub = j.optString("subtitle", "").trim();
                    it.blocked = "true".equals(j.optString("isBlocked"));
                    StringBuilder t = new StringBuilder();
                    Object d = j.opt("description");
                    if (d instanceof JSONArray) { JSONArray da = (JSONArray) d; for (int k = 0; k < da.length(); k++) { String s = da.optString(k, "").trim(); if (!s.isEmpty()) { if (t.length() > 0) t.append('\n'); t.append(s); } } }
                    else if (d != null) t.append(String.valueOf(d));
                    it.text = t.toString();
                    out.add(it);
                }
            } catch (Exception ignored) {}
        }
        if (ok) cache.put(road, new Object[]{System.currentTimeMillis(), out});
        else if (c != null) { @SuppressWarnings("unchecked") List<Item> l = (List<Item>) c[1]; return l; }
        return out;
    }

    /** Alle Strecken parallel laden. */
    static Map<String, List<Item>> all(Context ctx) {
        final String[] rs = roads(ctx);
        final Map<String, List<Item>> res = Collections.synchronizedMap(new LinkedHashMap<String, List<Item>>());
        Thread[] ts = new Thread[rs.length];
        for (int i = 0; i < rs.length; i++) { final String r = rs[i]; ts[i] = new Thread(new Runnable() { public void run() { res.put(r, road(r)); } }); ts[i].start(); }
        for (Thread t : ts) try { t.join(20000); } catch (InterruptedException ignored) {}
        Map<String, List<Item>> ordered = new LinkedHashMap<>();
        for (String r : rs) ordered.put(r, res.containsKey(r) ? res.get(r) : new ArrayList<Item>());
        return ordered;
    }

    static String sym(Item i) {
        String t = (i.title + " " + i.sub + " " + i.text).toLowerCase(Locale.GERMANY);
        if (i.closure || i.blocked) return "⛔";
        if (t.contains("stau") || t.contains("stockend") || t.contains("zähfl")) return "🚗";
        if (t.contains("unfall")) return "💥";
        if (t.contains("gefahr") || t.contains("glätte") || t.contains("falschfahrer") || t.contains("gegenstand") || t.contains("tier")) return "⚠️";
        if (t.contains("baustelle") || t.contains("arbeiten")) return "🚧";
        return "⚠️";
    }

    static List<String> roadList() {
        List<String> l = new ArrayList<>();
        try { JSONArray a = new JSONObject(U.get(BASE)).getJSONArray("roads"); for (int i = 0; i < a.length(); i++) { String r = a.getString(i); if (r.matches("A\\d{1,3}")) l.add(r); } } catch (Exception ignored) {}
        if (l.size() < 10) l = new ArrayList<>(Arrays.asList(COMMON));
        Collections.sort(l, new Comparator<String>() { public int compare(String a, String b) { return Integer.parseInt(a.substring(1)) - Integer.parseInt(b.substring(1)); } });
        return l;
    }
}
