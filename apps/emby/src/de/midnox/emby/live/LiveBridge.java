package de.midnox.emby.live;

import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import org.json.*;
import java.io.*;
import java.net.*;
import java.util.*;

/**
 * Live-TV in midnox Media: Quellen (Stalker-Portale, Xtream, M3U), Senderliste, TV-Guide und Abspiel-Adressen.
 * Die Daten-Schicht stammt aus midnox Live; die Oberflaeche baut die Web-UI (js/live.js).
 * In JS erreichbar als window.Live; Ergebnisse langsamer Aufrufe kommen als Ereignis LIVE.ev({...}).
 */
public class LiveBridge {
    public interface Out { void js(String code); }
    final Context c; final Out out;
    volatile boolean ready;
    volatile int ver = 1;          // steigt, wenn sich die Senderliste aendert
    volatile String chJson; volatile int chVer = -1; final Object buildLock = new Object();  // fertige Senderliste fuer die Oberflaeche

    final Object wake = new Object(); volatile boolean woken;
    /** von der Oberflaeche: Live-TV wird gebraucht → sofort laden */
    @JavascriptInterface public void warm() { if (woken) return; synchronized (wake) { woken = true; wake.notifyAll(); } }
    public LiveBridge(Context ctx, Out o) {
        c = ctx.getApplicationContext(); out = o;
        U.init(c);
        // Live-TV startet nicht mit der App: erst wenn die Oberflaeche danach fragt – mit niedriger Prioritaet
        new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY);
            synchronized (wake) { while (!woken) try { wake.wait(); } catch (InterruptedException ignored) {} }   // erst, wenn die Oberflaeche Live-TV braucht (aus = nie)
            Lib.loadCache(c);
            for (Model.Source s : Lib.sources(c)) if (s.type.equals("stalker")) Stalker.active.put(s.id, U.prefs(c).getInt("mac_" + s.id, 0));
            Epg.loadOverrides(c); Epg.loadCache(c); Logos.load(c);
            ready = true; ver++; build();   // Liste schon im Hintergrund vorbereiten
            ev("{\"e\":\"cache\"}");
            if (Lib.sources(c).isEmpty()) importLocal(true);                    // erster Start: still aus midnox Live uebernehmen
            else if (Lib.channels.isEmpty()) reloadAll();
            else {   // veraltete Listen/Programm erst auffrischen, wenn die App eine Weile laeuft
                try { Thread.sleep(woken ? 20000 : 60000); } catch (InterruptedException ignored) {}
                if (Lib.stale()) reloadAll(); else if (Epg.stale()) reloadEpg();
            }
        }}, "live-init").start();
    }

    void ev(String json) { out.js("window.LIVE&&LIVE.ev(" + json + ")"); }
    static String q(String s) { return JSONObject.quote(s == null ? "" : s); }

    // ------------------------------------------------------------ Status und Daten
    @JavascriptInterface public String status() {
        try {
            JSONArray src = new JSONArray();
            for (Model.Source s : Lib.sources(c)) {
                JSONObject o = new JSONObject().put("id", s.id).put("name", s.name).put("type", s.type).put("label", s.label()).put("on", s.on).put("typeOn", Lib.typeOn(c, s.type));
                String err = Lib.errors.get(s.id); if (err != null) o.put("err", err);
                if (s.type.equals("stalker")) o.put("macs", Stalker.macs(s).size());
                src.put(o);
            }
            return new JSONObject().put("ready", ready).put("sources", src).put("types", new JSONObject().put("stalker", Lib.typeOn(c, "stalker")).put("xtream", Lib.typeOn(c, "xtream")).put("m3u", Lib.typeOn(c, "m3u"))).put("count", Lib.channels.size()).put("loading", Lib.loading)
                .put("status", Lib.status).put("epgLoading", Epg.loading).put("epgStatus", Epg.status).put("epgAt", Epg.loadedAt)
                .put("liveInstalled", liveInstalled()).toString();
        } catch (Exception e) { return "{}"; }
    }

    /** Alle sichtbaren Sender: [id, name, gruppe, nummer, logos (mit | getrennt), quelle]. */
    /** Stand der fertigen Liste – die Oberflaeche wartet nie auf einen Neuaufbau. */
    @JavascriptInterface public int ver() { return chVer; }
    @JavascriptInterface public String channels() { warm(); String j = chJson; if (j == null) { if (!ready) return "[]"; build(); j = chJson; } return j; }
    void build() { synchronized (buildLock) { buildLocked(); } }
    private void buildLocked() {
        if (chJson != null && chVer == ver) return;
        int v = ver;
        JSONArray a = new JSONArray();
        Set<String> act = activeIds(); LinkedHashSet<String> gs = new LinkedHashSet<>();
        for (Model.Channel ch : Lib.channels) {
            if (!act.contains(ch.src)) continue;   // Quelle oder ihre Art abgeschaltet
            gs.add(ch.group);
            JSONArray r = new JSONArray();
            r.put(ch.id).put(ch.name).put(ch.group).put(ch.num).put(android.text.TextUtils.join("|", Logos.candidates(ch))).put(ch.src);
            a.put(r);
        }
        List<String> g = new ArrayList<>(); for (String x : Lib.groups) if (gs.contains(x)) g.add(x);
        grJson = new JSONArray(g).toString();
        chJson = a.toString(); chVer = v;
    }
    volatile String grJson = "[]";
    Set<String> activeIds() { Set<String> s = new HashSet<>(); for (Model.Source x : Lib.sources(c)) if (Lib.active(c, x)) s.add(x.id); return s; }
    @JavascriptInterface public String groups() { if (chJson == null && ready) build(); return grJson; }
    /** Ganze Art von Quellen ein-/ausschalten (stalker, xtream, m3u) */
    @JavascriptInterface public void setTypeOn(final String type, final boolean on) {
        U.prefs(c).edit().putBoolean("type_off_" + type, !on).apply();
        new Thread(new Runnable() { public void run() {
            Thread.currentThread().setPriority(Thread.MIN_PRIORITY);
            boolean have = false; Set<String> act = activeIds();
            for (Model.Channel ch : Lib.channels) if (act.contains(ch.src)) { Model.Source so = Lib.source(c, ch.src); if (so != null && so.type.equals(type)) { have = true; break; } }
            if (on && !have && ready) { reloadAll(); return; }   // Sender dieser Art waren nie geladen
            ver++; build(); ev("{\"e\":\"channels\"}");
        }}).start();
    }
    @JavascriptInterface public String sourceNames() { return new JSONObject(Lib.srcNames).toString(); }
    @JavascriptInterface public String favs() { return new JSONArray(Lib.favs(c)).toString(); }
    @JavascriptInterface public boolean fav(String id) { return Lib.toggleFav(c, id); }

    /** Programm fuer Sender im Zeitfenster: {id: [[start, stop, titel, text], ...]}. */
    @JavascriptInterface public String epg(String idsJson, double from, double to) {
        JSONObject o = new JSONObject();
        try {
            JSONArray ids = new JSONArray(idsJson);
            for (int i = 0; i < ids.length(); i++) {
                Model.Channel ch = Lib.byId(ids.getString(i)); if (ch == null) continue;
                JSONArray l = new JSONArray();
                for (Model.Prog p : Epg.list(ch)) if (p.stop > from && p.start < to) l.put(new JSONArray().put(p.start).put(p.stop).put(p.title).put(p.desc));
                o.put(ch.id, l);
            }
        } catch (Exception ignored) {}
        return o.toString();
    }
    /** Kurz-EPG vom Portal nachladen (Stalker, wenn kein XMLTV passt) – meldet sich mit {e:"epg"}. */
    final java.util.concurrent.ExecutorService shortPool = java.util.concurrent.Executors.newFixedThreadPool(2);   // hoechstens 2 Portal-Anfragen gleichzeitig
    final Set<String> shortAsked = Collections.synchronizedSet(new HashSet<String>());
    @JavascriptInterface public void shortEpg(String id) {
        final Model.Channel ch = Lib.byId(id); if (ch == null) return;
        if (!ch.tvgId.startsWith("stalker:") || !Epg.list(ch).isEmpty() || !shortAsked.add(ch.id)) return;
        final Model.Source s = Lib.source(c, ch.src); if (s == null) return;
        shortPool.submit(new Runnable() { public void run() {
            try { Epg.shortCache.put(ch.id, Stalker.shortEpg(s, ch)); ev("{\"e\":\"epg\",\"id\":" + q(ch.id) + "}"); } catch (Exception ignored) {}
        }});
    }

    // ------------------------------------------------------------ Laden
    @JavascriptInterface public void reload() { new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY); reloadAll(); } }).start(); }
    void reloadAll() {
        ev("{\"e\":\"loading\"}");
        Lib.reload(c); ver++; build();
        ev("{\"e\":\"channels\"}");
        reloadEpg();
    }
    void reloadEpg() { Epg.reload(c); ver++; build(); ev("{\"e\":\"epg\"}"); }   // neue Logos aus dem EPG

    // ------------------------------------------------------------ Abspielen
    static final class Try { Model.Channel ch; int mac; String label; }
    /** Reihenfolge der Versuche: alle MACs des Senders, dann gleichnamige/zugeordnete Sender anderer Quellen. */
    List<Try> plan(Model.Channel ch) {
        List<Try> l = new ArrayList<>();
        addTries(l, ch);
        List<Model.Channel> others = new ArrayList<>();
        try { for (Mapping.Group g : Mapping.load(c)) if (g.ids.contains(ch.id)) for (String id : g.ids) { Model.Channel o = Lib.byId(id); if (o != null && o != ch) others.add(o); } } catch (Exception ignored) {}
        for (Model.Channel o : Lib.sameName(ch)) if (o != ch && !others.contains(o)) others.add(o);
        for (Model.Channel o : others) { if (l.size() >= 24) break; if (!o.src.equals(ch.src) || o.cmd.isEmpty()) addTries(l, o); }
        return l;
    }
    void addTries(List<Try> l, Model.Channel ch) {
        Model.Source s = Lib.source(c, ch.src);
        String sn = s == null ? "" : s.name;
        if (s != null && s.type.equals("stalker")) {
            int n = Math.max(1, Stalker.macs(s).size()), st = Stalker.activeIndex(s);
            for (int k = 0; k < n; k++) { Try t = new Try(); t.ch = ch; t.mac = (st + k) % n; t.label = sn + (n > 1 ? " · MAC " + (t.mac + 1) + "/" + n : ""); l.add(t); }
        } else { Try t = new Try(); t.ch = ch; t.mac = -1; t.label = sn; l.add(t); }
    }
    /** Abspiel-Adresse fuer Versuch k ermitteln; Antwort: {e:"tune", req, k, n, url, ua, ref, label} oder mit err. */
    @JavascriptInterface public void tune(final String req, final String id, final int k) {
        new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY);
            try {
                Model.Channel ch = Lib.byId(id);
                if (ch == null) throw new Exception("Sender nicht gefunden");
                List<Try> pl = plan(ch);
                if (k >= pl.size()) { ev("{\"e\":\"tune\",\"req\":" + q(req) + ",\"k\":" + k + ",\"n\":" + pl.size() + ",\"end\":true}"); return; }
                Try t = pl.get(k);
                Model.Source s = Lib.source(c, t.ch.src);
                String url, ua;
                if (s != null && s.type.equals("stalker")) { url = Stalker.link(s, t.ch, Math.max(0, t.mac)); ua = Stalker.MAG_UA; }
                else { url = t.ch.url; ua = t.ch.ua.isEmpty() ? U.UA : t.ch.ua; if (s != null && s.type.equals("pack")) url = Packs.playUrl(c, url); }
                JSONObject o = new JSONObject().put("e", "tune").put("req", req).put("k", k).put("n", pl.size()).put("url", url).put("ua", ua)
                    .put("ref", t.ch.referer).put("label", t.label).put("cid", t.ch.id).put("mac", t.mac);
                ev(o.toString());
            } catch (Exception e) {
                ev("{\"e\":\"tune\",\"req\":" + q(req) + ",\"k\":" + k + ",\"err\":" + q(e.getMessage() == null ? e.toString() : e.getMessage()) + "}");
            }
        }}, "live-tune").start();
    }
    /** Erste Abspiel-Adresse eines Senders: {url, ua, ref, name, typ}. */
    String[] resolve(String id) throws Exception {
        Model.Channel ch = Lib.byId(id); if (ch == null) throw new Exception("Sender nicht gefunden");
        List<Try> pl = plan(ch); if (pl.isEmpty()) throw new Exception("Keine Adresse");
        Try t = pl.get(0);
        Model.Source s = Lib.source(c, t.ch.src);
        String url, ua;
        if (s != null && s.type.equals("stalker")) { url = Stalker.link(s, t.ch, Math.max(0, t.mac)); ua = Stalker.MAG_UA; }
        else { url = t.ch.url; ua = t.ch.ua.isEmpty() ? U.UA : t.ch.ua; if (s != null && s.type.equals("pack")) url = Packs.playUrl(c, url); }
        return new String[]{url, ua, t.ch.referer, ch.name, s == null ? "" : s.type};
    }

    // ------------------------------------------------------------ Schnelles Umschalten (MagentaTV): naechsten Sender vorwaermen
    @JavascriptInterface public void mcPrep(final String id) {
        new Thread(new Runnable() { public void run() {
            try {
                if (id == null || id.isEmpty() || !U.prefs(c).getBoolean("mc_warm", true)) { de.midnox.emby.Warm.stop(); return; }
                Model.Channel ch = Lib.byId(id); Model.Source src = ch == null ? null : Lib.source(c, ch.src);
                if (src == null || !"pack".equals(src.type)) { de.midnox.emby.Warm.stop(); return; }
                String[] r = resolve(id);
                if (r[0] != null && r[0].startsWith("rtp://")) de.midnox.emby.Warm.start(c, r[0]); else de.midnox.emby.Warm.stop();
            } catch (Throwable t) { de.midnox.emby.Warm.stop(); }
        }}, "mc-prep").start();
    }
    @JavascriptInterface public boolean mcWarmOn() { return U.prefs(c).getBoolean("mc_warm", true); }
    @JavascriptInterface public void setMcWarm(boolean on) { U.prefs(c).edit().putBoolean("mc_warm", on).apply(); if (!on) de.midnox.emby.Warm.stop(); }

    // ------------------------------------------------------------ Aufnahmen
    @JavascriptInterface public String recStart(String id, String title, String endMs) {
        try {
            String[] r = resolve(id);
            long end = 0; try { end = (long) Double.parseDouble(endMs); } catch (Exception ignored) {}
            return de.midnox.emby.Rec.start(c, id, r[3], title, r[0], r[1], r[2], end);
        } catch (Throwable t) { return t.getMessage() == null ? "Aufnahme nicht möglich" : t.getMessage(); }
    }
    @JavascriptInterface public void recStop(String id) { de.midnox.emby.Rec.stop(id); }
    @JavascriptInterface public String recState() { return de.midnox.emby.Rec.state(); }
    @JavascriptInterface public String recList() { return de.midnox.emby.Rec.list(c); }
    @JavascriptInterface public boolean recDel(String path) { return de.midnox.emby.Rec.del(c, path); }
    @JavascriptInterface public String recFree() { return String.valueOf(de.midnox.emby.Rec.free(c)); }

    /** Versuch hat geklappt: funktionierende MAC merken. */
    @JavascriptInterface public void ok(String cid, int mac) {
        Model.Channel ch = Lib.byId(cid); if (ch == null) return;
        U.prefs(c).edit().putString("last", cid).apply();
        if (mac >= 0) { Stalker.active.put(ch.src, mac); U.prefs(c).edit().putInt("mac_" + ch.src, mac).apply(); }
    }
    @JavascriptInterface public String last() { return U.prefs(c).getString("last", ""); }

    // ------------------------------------------------------------ Pakete (optional zuschaltbar)
    @JavascriptInterface public String packs() {
        boolean on = false; for (Model.Source s : Lib.sources(c)) if (s.id.equals(Packs.MAGENTA_ID)) on = true;
        try { return new JSONArray().put(new JSONObject().put("id", Packs.MAGENTA).put("name", "MagentaTV (Multicast)").put("on", on).put("count", Packs.MAGENTA_LIST.length)
            .put("proxy", U.prefs(c).getString("mc_proxy", ""))).toString(); } catch (Exception e) { return "[]"; }
    }
    @JavascriptInterface public void setPack(String id, boolean on) {
        if (!Packs.MAGENTA.equals(id)) return;
        boolean have = false; for (Model.Source s : Lib.sources(c)) if (s.id.equals(Packs.MAGENTA_ID)) have = true;
        if (on && !have) {
            Model.Source s = new Model.Source(); s.id = Packs.MAGENTA_ID; s.type = "pack"; s.name = "MagentaTV (Multicast)"; s.url = "pack:magenta";
            List<Model.Source> l = Lib.sources(c); l.add(s); Lib.saveSources(c, l); reload();
        } else if (!on && have) removeSource(Packs.MAGENTA_ID);
    }
    /** Optional: udpxy-Proxy im Heimnetz (Adresse mit Port), leer = direkter Multicast-Empfang. */
    @JavascriptInterface public void setProxy(String hostPort) { U.prefs(c).edit().putString("mc_proxy", hostPort == null ? "" : hostPort.trim()).apply(); }
    /** Zusaetzliche Programmfuehrer-Adresse (XMLTV, auch .gz); leer = Standard (epgshare01 Deutschland). */
    @JavascriptInterface public String epgExtra() { return U.prefs(c).getString("epg_extra", Epg.DEFAULT_EXTRA); }
    @JavascriptInterface public void setEpgExtra(String url) {
        U.prefs(c).edit().putString("epg_extra", url == null || url.trim().isEmpty() ? Epg.DEFAULT_EXTRA : url.trim()).apply();
        new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY); reloadEpg(); } }).start();
    }
    @JavascriptInterface public String mcInfo() { return RtpInfo.get(); }

    // ------------------------------------------------------------ Quellen verwalten
    @JavascriptInterface public String addSource(String json) {
        try {
            JSONObject o = new JSONObject(json);
            Model.Source s = new Model.Source();
            s.id = Long.toHexString(System.currentTimeMillis() & 0xFFFFFFFFL);
            s.type = o.optString("type", "m3u"); s.name = o.optString("name").trim(); s.url = o.optString("url").trim();
            s.user = o.optString("user").trim(); s.pass = o.optString("pass").trim();
            if (s.type.equals("stalker")) {
                String txt = o.optString("mac") + "\n" + s.url;
                List<String> ms = Stalker.findMacs(txt);
                if (ms.isEmpty()) return "{\"ok\":false,\"msg\":\"Keine gültige MAC-Adresse gefunden\"}";
                s.mac = android.text.TextUtils.join("\n", ms);
                String p = Stalker.findPortal(s.url); if (!p.isEmpty()) s.url = p;
            }
            if (s.url.isEmpty()) return "{\"ok\":false,\"msg\":\"Bitte eine Adresse eingeben\"}";
            if (s.name.isEmpty()) s.name = s.label();
            List<Model.Source> l = Lib.sources(c); l.add(s); Lib.saveSources(c, l);
            reload();
            return "{\"ok\":true}";
        } catch (Exception e) { return "{\"ok\":false,\"msg\":" + q(e.getMessage()) + "}"; }
    }
    @JavascriptInterface public void removeSource(String id) {
        List<Model.Source> l = Lib.sources(c), keep = new ArrayList<>();
        for (Model.Source s : l) if (!s.id.equals(id)) keep.add(s);
        Lib.saveSources(c, keep);
        List<Model.Channel> rest = new ArrayList<>(); for (Model.Channel ch : Lib.channels) if (!ch.src.equals(id)) rest.add(ch);
        Lib.set(c, rest);
        reload();
    }
    @JavascriptInterface public void toggleSource(String id) {
        List<Model.Source> l = Lib.sources(c);
        for (Model.Source s : l) if (s.id.equals(id)) s.on = !s.on;
        Lib.saveSources(c, l); reload();
    }

    // ------------------------------------------------------------ Uebernehmen aus midnox Live
    static final Uri LIVE_EXPORT = Uri.parse("content://de.midnox.live.export/all");
    boolean liveInstalled() { try { c.getPackageManager().getPackageInfo("de.midnox.live", 0); return true; } catch (Exception e) { return false; } }
    /** Liest die Einstellungen der midnox-Live-App auf diesem Geraet (gleiche Signatur noetig). */
    @JavascriptInterface public void importLocal() { new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY); importLocal(false); } }).start(); }
    void importLocal(boolean quiet) {
        String msg;
        try {
            Cursor cu = c.getContentResolver().query(LIVE_EXPORT, null, null, null, null);
            if (cu == null) throw new Exception("midnox Live ist nicht installiert oder zu alt – bitte midnox Live im Store aktualisieren");
            String json = null;
            try { if (cu.moveToFirst()) json = cu.getString(0); } finally { cu.close(); }
            if (json == null) throw new Exception("keine Daten");
            int n = LiveSync.merge(c, new JSONObject(json));
            msg = n == 0 ? "Schon aktuell – alles aus midnox Live ist da" : n + (n == 1 ? " Quelle" : " Quellen") + " aus midnox Live übernommen";
            ev("{\"e\":\"import\",\"ok\":true,\"n\":" + n + ",\"msg\":" + q(msg) + "}");
            reloadAll();
        } catch (Exception e) {
            if (!quiet) ev("{\"e\":\"import\",\"ok\":false,\"msg\":" + q(e.getMessage()) + "}");
        }
    }
    /** midnox-Live-Geraete im Netzwerk suchen (Quickübertragen). */
    @JavascriptInterface public void peers() {
        new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY);
            JSONArray a = new JSONArray();
            for (LiveSync.Peer p : LiveSync.discover()) try { a.put(new JSONObject().put("name", p.name).put("ip", p.ip).put("port", p.port).put("count", p.count)); } catch (Exception ignored) {}
            ev("{\"e\":\"peers\",\"list\":" + a + "}");
        }}).start();
    }
    @JavascriptInterface public void pull(final String ip, final int port, final String pin) {
        new Thread(new Runnable() { public void run() { Thread.currentThread().setPriority(Thread.MIN_PRIORITY);
            String msg; boolean ok = false;
            try { int n = LiveSync.pull(c, ip, port, pin); ok = true; msg = n == 0 ? "Schon aktuell" : n + (n == 1 ? " Quelle" : " Quellen") + " übernommen"; if (n > 0) reloadAll(); }
            catch (Exception e) { msg = e.getMessage(); }
            ev("{\"e\":\"import\",\"ok\":" + ok + ",\"msg\":" + q(msg) + "}");
        }}).start();
    }
}
