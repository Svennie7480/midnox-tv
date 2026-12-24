package de.midnox.live;

import android.content.Context;
import org.json.*;
import java.io.*;
import java.net.*;
import java.util.*;

/** Einrichtung per Handy/PC: Quellen (M3U, Xtream, Stalker), EPG-Adressen, Gruppen ein-/ausblenden. */
final class Web {
    static ServerSocket server;
    static int port;
    static Runnable onChange;
    /** Anmeldung am PC ohne QR-Code: 4-stelliger Code wird am Fernseher angezeigt. */
    interface PinCb { void show(String pin); }
    static PinCb onPin;
    static volatile String pin; static volatile long pinUntil; static volatile int pinFails;

    static String key(Context c) {
        String k = U.prefs(c).getString("webkey", "");
        if (k.isEmpty()) { k = Long.toHexString(new Random().nextLong() & 0xFFFFFFFFFFFFL); U.prefs(c).edit().putString("webkey", k).apply(); }
        return k;
    }
    static String url(Context c) { return "http://" + U.ownIp() + ":" + port + "/?k=" + key(c); }

    static synchronized void start(final Context ctx) {
        if (server != null) return;
        final Context c = ctx.getApplicationContext();
        for (port = 8150; port < 8170; port++) { try { server = new ServerSocket(port); break; } catch (IOException e) { server = null; } }
        if (server == null) return;
        new Thread(new Runnable() { public void run() {
            while (true) {
                try { final Socket s = server.accept(); new Thread(new Runnable() { public void run() { serve(c, s); } }).start(); }
                catch (IOException e) { return; }
            }
        }}, "web").start();
    }

    static String line(InputStream in) throws IOException {
        StringBuilder sb = new StringBuilder(); int ch;
        while ((ch = in.read()) >= 0) { if (ch == '\n') break; if (ch != '\r') sb.append((char) ch); }
        return ch < 0 && sb.length() == 0 ? null : sb.toString();
    }

    static void serve(Context c, Socket s) {
        try {
            s.setSoTimeout(20000);
            BufferedInputStream in = new BufferedInputStream(s.getInputStream());
            String req = line(in);
            if (req == null) return;
            String[] parts = req.split(" ");
            String path = parts.length > 1 ? parts[1] : "/";
            long len = 0; String l;
            while ((l = line(in)) != null && !l.isEmpty()) if (l.toLowerCase(Locale.ROOT).startsWith("content-length:")) len = Long.parseLong(l.substring(15).trim());
            boolean ok = path.contains("k=" + key(c));
            String type = "application/json", body;
            if (path.startsWith("/export") && ok) {   // Sicherung als Datei herunterladen
                byte[] out = export(c).toString(1).getBytes("UTF-8");
                OutputStream o = s.getOutputStream();
                String fn = "midnox-live-" + new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date()) + ".json";
                o.write(("HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\nContent-Disposition: attachment; filename=\"" + fn + "\"\r\nContent-Length: " + out.length + "\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
                o.write(out); o.flush();
                return;
            }
            if (path.startsWith("/sync")) {   // Quickuebertragen zwischen Geraeten im Netzwerk
                String code = U.prefs(c).getString("sync_pin", "");
                java.util.regex.Matcher pm = java.util.regex.Pattern.compile("[?&]pin=([^&]*)").matcher(path);
                String given = pm.find() ? pm.group(1) : "";
                if (code.isEmpty() || !code.equals(given)) body = "{\"ok\":false,\"msg\":\"Netzwerk-Code stimmt nicht\"}";
                else if (path.contains("import=1")) {
                    s.setSoTimeout(180000);
                    try { int nn = merge(c, readJson(in, len)); body = new JSONObject().put("ok", true).put("added", nn).put("name", devName(c)).toString(); }
                    catch (Exception e) { body = "{\"ok\":false,\"msg\":\"Übertragung fehlgeschlagen\"}"; }
                } else body = export(c).toString();
            } else if (path.startsWith("/upload")) {
                s.setSoTimeout(180000);
                body = !ok ? "{\"ok\":false,\"msg\":\"QR-Code neu scannen\"}" : path.contains("import=1") ? importFile(c, in, len) : upload(c, path, in, len);
            } else {
                byte[] b = new byte[(int) Math.min(len, 2L * 1024 * 1024)]; int r = 0;
                while (r < b.length) { int n = in.read(b, r, b.length - r); if (n < 0) break; r += n; }
                String data = new String(b, 0, r, "UTF-8");
                if (path.startsWith("/api/pin")) body = newPin();
                else if (path.startsWith("/api/login")) body = login(c, data);
                else if (path.startsWith("/api/")) body = ok ? api(c, path.substring(5).replaceAll("\\?.*", ""), data.isEmpty() ? new JSONObject() : new JSONObject(data)) : "{\"ok\":false,\"msg\":\"QR-Code neu scannen\"}";
                else { type = "text/html"; body = ok ? page(key(c)) : loginPage(); }
            }
            byte[] out = body.getBytes("UTF-8");
            OutputStream o = s.getOutputStream();
            o.write(("HTTP/1.1 200 OK\r\nContent-Type: " + type + "; charset=utf-8\r\nContent-Length: " + out.length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes("UTF-8"));
            o.write(out); o.flush();
        } catch (Exception ignored) {
        } finally { try { s.close(); } catch (Exception ignored) {} }
    }

    static String newPin() {
        if (onPin == null) return "{\"ok\":false,\"msg\":\"Bitte midnox Live am Fernseher öffnen\"}";
        pin = String.format(Locale.ROOT, "%04d", new Random().nextInt(10000));
        pinUntil = System.currentTimeMillis() + 3 * 60000L; pinFails = 0;
        final String p = pin;
        Img.ui.post(new Runnable() { public void run() { if (onPin != null) onPin.show(p); } });
        return "{\"ok\":true}";
    }
    static String login(Context c, String data) {
        try {
            String p = new JSONObject(data).optString("pin");
            if (pin == null || System.currentTimeMillis() > pinUntil) return "{\"ok\":false,\"msg\":\"Code abgelaufen – neu anfordern\"}";
            if (!pin.equals(p)) { if (++pinFails >= 5) pin = null; return "{\"ok\":false,\"msg\":\"Code falsch\"}"; }
            pin = null;
            Img.ui.post(new Runnable() { public void run() { if (onPin != null) onPin.show(null); } });
            return new JSONObject().put("ok", true).put("k", key(c)).toString();
        } catch (Exception e) { return "{\"ok\":false}"; }
    }
    static String loginPage() {
        return "<!doctype html><html lang=de><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>midnox Live – Anmelden</title><style>"
            + "body{margin:0;font-family:system-ui,Segoe UI,Roboto,sans-serif;background:#0b0a14;color:#e6e8f2;display:flex;min-height:100vh;align-items:center;justify-content:center}"
            + ".c{background:#15141f;border:1px solid #26243a;border-radius:18px;padding:30px;max-width:380px;width:90%;text-align:center}h1{font-weight:300;margin:0 0 6px}h1 b{background:linear-gradient(90deg,#7C3AED,#3B5BF0,#06B6D4);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:300}"
            + "p{color:#8a8fa8;font-size:14px}input{width:100%;box-sizing:border-box;font-size:34px;letter-spacing:.4em;text-align:center;padding:12px;border-radius:12px;border:1px solid #2e2c45;background:#0e0d18;color:#fff;margin:10px 0}"
            + "button{padding:11px 20px;border:0;border-radius:999px;background:linear-gradient(90deg,#7C3AED,#3B5BF0,#06B6D4);color:#fff;font-size:15px;cursor:pointer;margin:4px}#m{min-height:20px;color:#fca5a5;font-size:14px}</style></head><body><div class=c>"
            + "<h1><b>midnox</b> Live</h1><p>Zur Einrichtung am PC einmal anmelden – der Browser merkt sich das.</p><button onclick=req()>Code am Fernseher anzeigen</button>"
            + "<input id=p maxlength=4 inputmode=numeric placeholder='····' oninput=\"if(this.value.length==4)go()\"><div id=m></div></div><script>"
            + "var k=null;try{k=localStorage.getItem('mlk')}catch(e){}if(k&&location.search.indexOf('k=')<0)location.replace('/?k='+k);"
            + "function req(){fetch('/api/pin',{method:'POST'}).then(function(r){return r.json()}).then(function(j){document.getElementById('m').style.color=j.ok?'#86efac':'#fca5a5';document.getElementById('m').textContent=j.ok?'Der Code steht jetzt auf dem Fernseher.':j.msg;document.getElementById('p').focus()})}"
            + "function go(){fetch('/api/login',{method:'POST',body:JSON.stringify({pin:document.getElementById('p').value})}).then(function(r){return r.json()}).then(function(j){if(j.ok){try{localStorage.setItem('mlk',j.k)}catch(e){}location.replace('/?k='+j.k)}else{document.getElementById('m').style.color='#fca5a5';document.getElementById('m').textContent=j.msg;document.getElementById('p').value=''}})}"
            + "</script></body></html>";
    }

    static void changed() { if (onChange != null) Img.ui.post(onChange); }

    static String api(final Context c, String cmd, JSONObject in) throws Exception {
        switch (cmd) {
            case "state": {
                JSONArray a = new JSONArray();
                Map<String, Integer> cnt = new HashMap<>();
                for (Model.Channel ch : Lib.channels) cnt.put(ch.src, cnt.containsKey(ch.src) ? cnt.get(ch.src) + 1 : 1);
                for (Model.Source s : Lib.sources(c)) {
                    JSONObject o = s.json();
                    if (s.type.equals("stalker")) { int n = Stalker.macs(s).size(); o.put("macinfo", n + (n == 1 ? " MAC" : " MACs") + (n > 1 ? " · aktiv: MAC " + (Stalker.activeIndex(s) + 1) : "")); }
                    o.put("pass", s.pass.isEmpty() ? "" : "••••").put("label", s.label()).put("error", Lib.errors.containsKey(s.id) ? Lib.errors.get(s.id) : "").put("count", cnt.containsKey(s.id) ? cnt.get(s.id) : 0);
                    o.put("work", U.prefs(c).getString("work_" + s.id, ""));
                    a.put(o);
                }
                JSONArray ex = new JSONArray();
                for (Expiry.Entry e : Expiry.cached(c)) ex.put(new JSONObject().put("src", e.src).put("label", e.label).put("text", e.text()).put("warn", e.warn()));
                return new JSONObject().put("sources", a).put("expiry", ex).put("status", Lib.loading ? Lib.status : Lib.channels.size() + " Sender").put("epg", Epg.loading ? Epg.status : Epg.status)
                    .put("epg_extra", U.prefs(c).getString("epg_extra", Epg.DEFAULT_EXTRA)).put("buf", U.prefs(c).getString("buf", "schnell")).put("diag", U.prefs(c).getBoolean("diag", false)).put("busy", Lib.loading || Epg.loading).toString();
            }
            case "add": {
                Model.Source s = new Model.Source();
                s.id = Long.toHexString(System.currentTimeMillis() & 0xFFFFFFFFL);
                s.type = in.optString("type", "m3u");
                s.url = in.optString("url").trim(); s.user = in.optString("user").trim(); s.pass = in.optString("pass").trim();
                s.mac = in.optString("mac").trim(); s.epg = in.optString("epg").trim();
                for (String b : in.optString("backups").split("[\\r\\n,; ]+")) { b = b.trim(); if (b.matches("(?i)^https?://.*")) s.backups.add(b); }
                s.name = in.optString("name").trim();
                if (s.name.isEmpty()) s.name = s.type.equals("m3u") ? "M3U-Liste" : s.url.replaceAll("^https?://", "").replaceAll("[:/].*", "");
                if (s.url.isEmpty()) return "{\"ok\":false,\"msg\":\"Bitte eine Adresse eingeben\"}";
                if (s.type.equals("stalker") && Stalker.macs(s).isEmpty()) return "{\"ok\":false,\"msg\":\"MAC-Adresse im Format 00:1A:79:XX:XX:XX\"}";
                List<Model.Source> l = Lib.sources(c);
                if (s.type.equals("stalker")) {
                    s.mac = android.text.TextUtils.join("\n", Stalker.macs(s));
                    String np = Stalker.normPortal(s.url);
                    for (Model.Source e : l) if (e.type.equals("stalker") && Stalker.normPortal(e.url).equals(np)) {   // gleiches Portal: MACs zusammenfuehren
                        List<String> have = Stalker.macs(e); int added = 0;
                        for (String m : Stalker.macs(s)) if (!have.contains(m)) { have.add(m); added++; }
                        e.mac = android.text.TextUtils.join("\n", have);
                        if (!s.epg.isEmpty() && e.epg.isEmpty()) e.epg = s.epg;
                        Lib.saveSources(c, l); reloadAll(c);
                        return new JSONObject().put("ok", true).put("msg", added == 0 ? "Alle MAC-Adressen waren schon bei „" + e.name + "“ vorhanden" : added + (added == 1 ? " neue MAC-Adresse" : " neue MAC-Adressen") + " zu „" + e.name + "“ hinzugefügt").toString();
                    }
                }
                l.add(s); Lib.saveSources(c, l);
                reloadAll(c);
                return "{\"ok\":true,\"msg\":\"Quelle hinzugefügt – Sender werden geladen …\"}";
            }
            case "parse": {   // Portal-URL und MACs aus beliebigem Text filtern
                String text = in.optString("text", "");
                String url = Stalker.findPortal(text);
                List<String> ms = Stalker.findMacs(text);
                JSONArray a = new JSONArray(); for (String m : ms) a.put(m);
                return new JSONObject().put("ok", true).put("url", url).put("macs", a).toString();
            }
            case "del": {
                List<Model.Source> l = Lib.sources(c), n = new ArrayList<>();
                for (Model.Source s : l) if (!s.id.equals(in.optString("id"))) n.add(s); else Lib.m3uFile(c, s.id).delete();
                Lib.saveSources(c, n); reloadAll(c);
                return "{\"ok\":true}";
            }
            case "macs": {   // MAC-Liste einer Stalker-Quelle aendern
                List<Model.Source> l = Lib.sources(c);
                for (Model.Source s : l) if (s.id.equals(in.optString("id"))) {
                    Model.Source t = new Model.Source(); t.mac = in.optString("mac");
                    List<String> ms = Stalker.macs(t);
                    if (ms.isEmpty()) return "{\"ok\":false,\"msg\":\"Keine gültige MAC-Adresse\"}";
                    s.mac = android.text.TextUtils.join("\n", ms);
                    Stalker.active.put(s.id, 0);
                }
                Lib.saveSources(c, l); reloadAll(c);
                return "{\"ok\":true,\"msg\":\"MAC-Adressen gespeichert\"}";
            }
            case "toggle": {
                List<Model.Source> l = Lib.sources(c);
                for (Model.Source s : l) if (s.id.equals(in.optString("id"))) s.on = !s.on;
                Lib.saveSources(c, l); reloadAll(c);
                return "{\"ok\":true}";
            }
            case "backups": {   // Ausweich-URLs einer Quelle setzen (ersetzt die Liste)
                List<Model.Source> l = Lib.sources(c);
                for (Model.Source s : l) if (s.id.equals(in.optString("id"))) {
                    s.backups.clear();
                    for (String b : in.optString("backups").split("[\\r\\n,; ]+")) { b = b.trim(); if (b.matches("(?i)^https?://.*")) s.backups.add(b); }
                }
                U.prefs(c).edit().remove("work_" + in.optString("id")).apply();   // nächster Lauf beginnt wieder beim Hauptserver
                Lib.saveSources(c, l); reloadAll(c);
                return "{\"ok\":true,\"msg\":\"Ausweich-URLs gespeichert – wird neu geladen …\"}";
            }
            case "buf": {   // Puffer-/Umschalt-Voreinstellung (greift am Fernseher beim nächsten Senderwechsel)
                String v = in.optString("buf", "schnell");
                if (!v.matches("turbo|schnell|normal|stabil")) v = "schnell";
                U.prefs(c).edit().putString("buf", v).apply();
                return "{\"ok\":true,\"msg\":\"Gespeichert – wirkt am Fernseher beim nächsten Senderwechsel.\"}";
            }
            case "diag": {   // Diagnose: Umschaltzeiten am Fernseher als kurze Einblendung anzeigen
                U.prefs(c).edit().putBoolean("diag", in.optBoolean("on")).apply();
                return "{\"ok\":true,\"msg\":\"" + (in.optBoolean("on") ? "Diagnose an – beim Umschalten erscheinen die Zeiten am Fernseher." : "Diagnose aus.") + "\"}";
            }
            case "epg": {
                U.prefs(c).edit().putString("epg_extra", in.optString("extra").trim()).apply();
                new Thread(new Runnable() { public void run() { Epg.reload(c); changed(); } }).start();
                return "{\"ok\":true,\"msg\":\"Programm wird neu geladen …\"}";
            }
            case "map_list": {
                JSONArray a = new JSONArray();
                for (Mapping.Group g : Mapping.load(c)) {
                    JSONArray ch = new JSONArray();
                    for (String id : g.ids) { Model.Channel x = Lib.byId(id); ch.put(x != null ? Mapping.channelJson(x) : new JSONObject().put("id", id).put("name", "(nicht mehr vorhanden)").put("src", "")); }
                    a.put(new JSONObject().put("n", g.name).put("ids", new JSONArray(g.ids)).put("ch", ch));
                }
                return new JSONObject().put("groups", a).toString();
            }
            case "map_suggest": {
                JSONArray a = new JSONArray();
                for (Mapping.Group g : Mapping.suggest(c)) {
                    JSONArray ch = new JSONArray();
                    for (String id : g.ids) { Model.Channel x = Lib.byId(id); if (x != null) ch.put(Mapping.channelJson(x)); }
                    a.put(new JSONObject().put("n", g.name).put("ids", new JSONArray(g.ids)).put("ch", ch));
                }
                return new JSONObject().put("groups", a).toString();
            }
            case "map_save": {
                List<Mapping.Group> l = new ArrayList<>();
                JSONArray a = in.optJSONArray("groups");
                for (int i = 0; a != null && i < a.length(); i++) {
                    JSONObject o = a.getJSONObject(i);
                    Mapping.Group g = new Mapping.Group(); g.name = o.optString("n");
                    JSONArray ids = o.optJSONArray("ids");
                    for (int k = 0; ids != null && k < ids.length(); k++) if (!g.ids.contains(ids.getString(k))) g.ids.add(ids.getString(k));
                    l.add(g);
                }
                Mapping.save(c, l);
                return "{\"ok\":true}";
            }
            case "chan_search": {
                String q = U.norm(in.optString("q"));
                String raw = in.optString("q").toLowerCase(Locale.GERMANY);
                JSONArray a = new JSONArray();
                for (Model.Channel ch : Lib.channels) {
                    if (a.length() >= 60) break;
                    if ((!q.isEmpty() && U.key(ch).contains(q)) || ch.name.toLowerCase(Locale.GERMANY).contains(raw)) a.put(Mapping.channelJson(ch));
                }
                return new JSONObject().put("channels", a).toString();
            }
            case "reload": reloadAll(c); return "{\"ok\":true,\"msg\":\"Wird neu geladen …\"}";
            case "groups": {
                Set<String> hid = Lib.hiddenGroups(c);
                Map<String, String> srcName = new HashMap<>();
                for (Model.Source s : Lib.sources(c)) srcName.put(s.id, s.name);
                Map<String, String> gSrc = new HashMap<>();
                for (Map.Entry<String, List<String>> e : Lib.groupsBySource(c).entrySet()) { String nm = srcName.containsKey(e.getKey()) ? srcName.get(e.getKey()) : "Unbekannt"; for (String g : e.getValue()) gSrc.put(g, nm); }
                JSONArray a = new JSONArray();
                for (String[] g : Lib.allGroups(c)) a.put(new JSONObject().put("name", g[0]).put("count", Integer.parseInt(g[1])).put("hidden", hid.contains(g[0])).put("src", gSrc.containsKey(g[0]) ? gSrc.get(g[0]) : ""));
                return new JSONObject().put("groups", a).toString();
            }
            case "hide": {
                Set<String> s = new HashSet<>();
                JSONArray a = in.optJSONArray("hidden");
                for (int i = 0; a != null && i < a.length(); i++) s.add(a.getString(i));
                Lib.setHidden(c, s); changed();
                return "{\"ok\":true}";
            }
            case "vodcats": {   // Film-/Serien-Kategorien (kann kurz dauern, da von den Portalen geladen)
                Set<String> hid = Lib.hiddenVod(c);
                JSONArray a = new JSONArray();
                for (int kind : new int[]{Vod.MOVIE, Vod.SERIES})
                    try { for (Vod.Cat k : Vod.categories(c, kind)) a.put(new JSONObject().put("key", Lib.vodKey(k)).put("name", k.name).put("kind", kind).put("hidden", hid.contains(Lib.vodKey(k)))); } catch (Exception ignored) {}
                return new JSONObject().put("cats", a).toString();
            }
            case "vodhide": {
                Set<String> s = new HashSet<>();
                JSONArray a = in.optJSONArray("hidden");
                for (int i = 0; a != null && i < a.length(); i++) s.add(a.getString(i));
                List<String> allK = new ArrayList<>();
                for (int kind : new int[]{Vod.MOVIE, Vod.SERIES}) try { for (Vod.Cat k : Vod.categories(c, kind)) allK.add(Lib.vodKey(k)); } catch (Exception ignored) {}
                Lib.setHiddenVodFull(c, s, allK); changed();
                return "{\"ok\":true}";
            }
        }
        return "{\"ok\":false}";
    }

    static void reloadAll(final Context c) {
        new Thread(new Runnable() { public void run() { Lib.reload(c); changed(); Epg.reload(c); changed(); } }).start();
    }

    // ------------------------------------------------------------ Sichern und Uebertragen
    /** Alles, was man fuer einen zweiten Stick braucht: Quellen (mit Zugangsdaten/MACs), Favoriten, ausgeblendete Gruppen, EPG. */
    static JSONObject export(Context c) throws Exception {
        JSONArray src = new JSONArray();
        for (Model.Source s : Lib.sources(c)) {
            JSONObject o = s.json();
            if (s.type.equals("m3u") && s.url.startsWith("datei:")) try { o.put("file", U.readFile(Lib.m3uFile(c, s.id))); } catch (Exception ignored) {}
            src.put(o);
        }
        return new JSONObject().put("midnox_live", 1).put("exported", System.currentTimeMillis()).put("sources", src)
            .put("favs", new JSONArray(Lib.favs(c))).put("hidden", new JSONArray(new ArrayList<>(Lib.hiddenGroups(c))))
            .put("epg_extra", U.prefs(c).getString("epg_extra", Epg.DEFAULT_EXTRA))
            .put("mapping", new JSONArray(U.prefs(c).getString("mapping", "[]")));
    }
    static JSONObject readJson(InputStream in, long len) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] b = new byte[65536]; long n = 0; int r;
        while ((len < 0 || n < len) && (r = in.read(b, 0, (int) (len < 0 ? b.length : Math.min(b.length, len - n)))) > 0) { bo.write(b, 0, r); n += r; }
        return new JSONObject(bo.toString("UTF-8"));
    }
    static String devName(Context c) {
        String n = U.prefs(c).getString("sync_name", "");
        return n.isEmpty() ? android.os.Build.MODEL : n;
    }

    /** Sicherung einlesen: vorhandene Quellen bleiben, gleiche werden nicht doppelt angelegt. */
    static String importFile(Context c, InputStream in, long len) throws Exception {
        JSONObject o;
        try { o = readJson(in, len); } catch (Exception e) { return "{\"ok\":false,\"msg\":\"Das ist keine midnox-Live-Sicherung\"}"; }
        if (!o.has("midnox_live")) return "{\"ok\":false,\"msg\":\"Das ist keine midnox-Live-Sicherung\"}";
        int added = merge(c, o);
        return new JSONObject().put("ok", true).put("msg", added + (added == 1 ? " Quelle" : " Quellen") + " übernommen – Sender werden geladen …").toString();
    }

    /** Fuehrt eine Sicherung/Uebertragung mit dem lokalen Bestand zusammen. Gibt die Zahl der Aenderungen zurueck. */
    static int merge(Context c, JSONObject o) throws Exception {
        List<Model.Source> have = Lib.sources(c);
        int added = 0;
        JSONArray a = o.optJSONArray("sources");
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject so = a.getJSONObject(i);
            Model.Source s = Model.Source.from(so);
            if (s.type.equals("stalker")) {   // gleiches Portal: MAC-Adressen zusammenfuehren statt doppelt anlegen
                String np = Stalker.normPortal(s.url);
                Model.Source match = null;
                for (Model.Source h : have) if (h.type.equals("stalker") && Stalker.normPortal(h.url).equals(np)) { match = h; break; }
                if (match != null) {
                    List<String> hv = Stalker.macs(match); int add = 0;
                    for (String m : Stalker.macs(s)) if (!hv.contains(m)) { hv.add(m); add++; }
                    if (add > 0) { match.mac = android.text.TextUtils.join("\n", hv); added++; }
                    if (match.epg.isEmpty() && !s.epg.isEmpty()) match.epg = s.epg;
                    continue;
                }
            }
            boolean dup = false;
            for (Model.Source h : have) if (h.id.equals(s.id) || (h.type.equals(s.type) && h.url.equals(s.url) && h.user.equals(s.user) && h.mac.equals(s.mac))) dup = true;
            if (dup) continue;
            if (so.has("file")) try { U.writeFile(Lib.m3uFile(c, s.id), so.getString("file")); } catch (Exception ignored) {}
            have.add(s); added++;
        }
        Lib.saveSources(c, have);
        List<String> favs = Lib.favs(c);
        JSONArray f = o.optJSONArray("favs");
        for (int i = 0; f != null && i < f.length(); i++) if (!favs.contains(f.getString(i))) favs.add(f.getString(i));
        Set<String> hid = Lib.hiddenGroups(c);
        JSONArray hg = o.optJSONArray("hidden");
        for (int i = 0; hg != null && i < hg.length(); i++) hid.add(hg.getString(i));
        android.content.SharedPreferences.Editor ed = U.prefs(c).edit().putString("favs", new JSONArray(favs).toString()).putStringSet("hidden", hid);
        if (o.has("epg_extra")) ed.putString("epg_extra", o.getString("epg_extra"));
        if (o.has("mapping")) {   // Zuordnungen anhaengen, aber keine Dubletten
            JSONArray cur = new JSONArray(U.prefs(c).getString("mapping", "[]")), add = o.getJSONArray("mapping");
            Set<String> seen = new HashSet<>();
            for (int i = 0; i < cur.length(); i++) seen.add(cur.getJSONObject(i).toString());
            for (int i = 0; i < add.length(); i++) if (seen.add(add.getJSONObject(i).toString())) cur.put(add.get(i));
            ed.putString("mapping", cur.toString());
        }
        ed.apply();
        reloadAll(c);
        return added;
    }

    /** M3U-Datei hochladen -> neue Quelle. */
    static String upload(Context c, String path, InputStream in, long len) throws Exception {
        String name = "Playlist";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("[?&]name=([^&]*)").matcher(path);
        if (m.find()) name = URLDecoder.decode(m.group(1), "UTF-8");
        Model.Source s = new Model.Source();
        s.id = Long.toHexString(System.currentTimeMillis() & 0xFFFFFFFFL);
        s.type = "m3u"; s.url = "datei:" + name; s.name = name.replaceAll("\\.m3u8?$", "");
        File f = Lib.m3uFile(c, s.id);
        try (OutputStream o = new FileOutputStream(f)) {
            byte[] b = new byte[65536]; long n = 0; int r;
            while ((len < 0 || n < len) && (r = in.read(b, 0, (int) (len < 0 ? b.length : Math.min(b.length, len - n)))) > 0) { o.write(b, 0, r); n += r; }
        }
        List<Model.Source> l = Lib.sources(c); l.add(s); Lib.saveSources(c, l);
        reloadAll(c);
        return "{\"ok\":true,\"msg\":\"Playlist gespeichert – Sender werden geladen …\"}";
    }

    static String page(String k) {
        return "<!doctype html><html lang=de><head><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\"><title>midnox Live – Quellen</title><style>"
            + ":root{--g:linear-gradient(90deg,#7C3AED,#3B5BF0,#06B6D4)}*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0b0a14;color:#e6e8f2;padding:22px 16px 60px}"
            + ".w{max-width:720px;margin:0 auto}h1{font-weight:300;font-size:32px;margin:0 0 4px}h1 b{background:var(--g);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:300}h1 i{font-style:normal;font-size:14px;background:#ef4444;color:#fff;padding:3px 9px;border-radius:7px;vertical-align:middle;margin-left:6px;font-weight:700}"
            + ".sub{color:#8a8fa8;margin:0 0 18px;font-size:14px}h3{font-size:12px;letter-spacing:.25em;color:#8a8fa8;font-weight:500;margin:26px 0 10px}"
            + ".card{background:#15141f;border:1px solid #26243a;border-radius:16px;padding:16px;margin-bottom:12px}input,select,textarea{width:100%;font-family:inherit;padding:12px;border-radius:10px;border:1px solid #2e2c45;background:#0e0d18;color:#fff;font-size:16px;margin-bottom:8px}"
            + "button{padding:10px 18px;border:0;border-radius:999px;background:var(--g);color:#fff;font-size:14px;cursor:pointer}button.g{background:#26243a}.tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}.tabs button{background:#26243a}.tabs button.on{background:var(--g)}"
            + ".src{display:flex;gap:12px;align-items:center}.src b{display:block}.src span{color:#8a8fa8;font-size:13px}.err{color:#fca5a5!important}.src .bt{margin-left:auto;display:flex;gap:6px}#msg{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#26243a;padding:12px 18px;border-radius:12px;display:none}"
            + ".grp{display:flex;flex-wrap:wrap;gap:6px}.grp label{padding:6px 12px;border-radius:999px;border:1px solid #2e2c45;font-size:13px;cursor:pointer}.grp label.on{background:#3B5BF0;border-color:#3B5BF0}.grp input{display:none}.hint{color:#8a8fa8;font-size:13px}"
            + "</style></head><body><div class=w><h1><b>midnox</b> Live<i>LIVE</i></h1><p class=sub id=st>Lade …</p>"
            + "<h3>DEINE QUELLEN</h3><div id=src></div>"
            + "<h3>QUELLE HINZUFÜGEN</h3><div class=card><div class=tabs><button class=on data-t=m3u>M3U-Adresse</button><button data-t=file>M3U-Datei</button><button data-t=xtream>Xtream Codes</button><button data-t=stalker>Stalker-Portal</button></div>"
            + "<div id=f_m3u><input id=m_url placeholder='http://…/playlist.m3u'><input id=m_name placeholder='Name (optional)'><input id=m_epg placeholder='EPG-Adresse (optional, sonst aus der Playlist)'><textarea id=m_back rows=2 placeholder='Ausweich-URLs (optional, eine pro Zeile) – midnox Live wechselt automatisch, falls die Liste nicht erreichbar ist'></textarea><button onclick=add('m3u')>Hinzufügen</button></div>"
            + "<div id=f_file style=display:none><input type=file id=file accept='.m3u,.m3u8,audio/x-mpegurl,application/x-mpegurl,text/plain'><button onclick=up()>Hochladen</button></div>"
            + "<div id=f_xtream style=display:none><input id=x_url placeholder='Server, z. B. http://anbieter.tv:8080'><input id=x_user placeholder='Benutzername'><input id=x_pass placeholder='Passwort' type=password><input id=x_name placeholder='Name (optional)'><textarea id=x_back rows=2 placeholder='Ausweich-Server (optional, eine Adresse pro Zeile) – gleiche Zugangsdaten, automatischer Wechsel bei Ausfall'></textarea><button onclick=add('xtream')>Hinzufügen</button></div>"
            + "<div id=f_stalker style=display:none><details style='margin-bottom:10px'><summary style='cursor:pointer;color:#9EC5FF'>Aus Textdatei / Zwischenablage filtern</summary><textarea id=s_paste rows=5 placeholder='Hier den kompletten Text einfügen – auch mit Ablaufdatum, Hinweisen usw. midnox Live sucht Portal-Adresse und MAC-Adressen selbst heraus.'></textarea><button class=g onclick=sparse()>Filtern</button> <span class=hint id=s_pres></span></details><input id=s_url placeholder='Portal-Adresse, z. B. http://portal.tv:8080/c/'><textarea id=s_mac rows=3 placeholder='MAC-Adresse(n), eine pro Zeile:&#10;00:1A:79:XX:XX:XX&#10;00:1A:79:YY:YY:YY'></textarea><input id=s_name placeholder='Name (optional)'><input id=s_epg placeholder='Zusätzliche EPG-Adresse (optional)'><button onclick=add('stalker')>Hinzufügen</button><p class=hint>midnox Live meldet sich beim Portal wie eine MAG-Box an. Die MAC-Adressen müssen bei deinem Anbieter freigeschaltet sein. Mehrere MACs werden gestapelt: Geht ein Sender über eine MAC nicht, versucht midnox Live automatisch die nächste – und merkt sich die, die funktioniert.</p></div></div>"
            + "<h3>PROGRAMMFÜHRER (EPG)</h3><div class=card><p class=hint style=margin-top:0>Zusätzliche XMLTV-Adressen (auch .gz), mehrere mit Komma. Die Sender werden über tvg-id oder den Namen zugeordnet. Voreingestellt ist ein freies deutsches EPG.</p><input id=epg><button onclick=epg()>Speichern und neu laden</button> <span class=hint id=epgst></span></div>"
            + "<h3>BILD &amp; UMSCHALTEN</h3><div class=card><p class=hint style=margin-top:0>Wie früh das Bild beim Umschalten startet. Kleinerer Puffer = schnelleres Umschalten, braucht aber eine stabile Verbindung; größerer = ruckelfreier, startet etwas träger. Der Rest der Umschaltzeit ist das Keyframe-Intervall des Senders (2–4 s) und lässt sich nicht beeinflussen. Wirkt am Fernseher beim nächsten Senderwechsel.</p><select id=buf onchange=bufsave()><option value=turbo>Turbo – schnellster Start (nur bei stabiler Leitung)</option><option value=schnell>Schnell – empfohlen</option><option value=normal>Normal – ausgewogen</option><option value=stabil>Stabil – ruckelfrei, träger Start</option></select> <span class=hint id=bufst></span><label style='display:block;margin-top:10px;color:#8a8fa8;font-size:13px'><input type=checkbox id=diag onchange=diagsave() style='width:auto;margin-right:8px'>Diagnose: Umschaltzeiten am Fernseher einblenden</label></div>"
            + "<h3>GRUPPEN (TV)</h3><div class=card><p class=hint style=margin-top:0>Angetippte Gruppen werden am Fernseher ausgeblendet (praktisch bei großen Listen mit vielen Ländern).</p><div class=grp id=grp></div></div>"
            + "<h3>FILME &amp; SERIEN</h3><div class=card><p class=hint style=margin-top:0>Angetippte Kategorien werden in „Filme &amp; Serien\" ausgeblendet.</p><div id=vgrp><span class=hint>Lade …</span></div></div>"
            + "<h3>SENDER ZUORDNEN</h3><div class=card><p class=hint style=margin-top:0>Gleiche Sender, die bei deinen Anbietern unterschiedlich heißen (z. B. „ARD“ und „Das Erste HD“), zu einer Gruppe zusammenfassen. Geht ein Sender nicht, probiert midnox Live erst alle MACs und dann die anderen Sender der Gruppe – von oben nach unten.</p>\n<div id=maps></div>\n<div style='margin-top:12px'><input id=mq placeholder='Sender suchen und zu einer Gruppe hinzufügen …' oninput=ms()><div class=row style='display:flex;gap:10px;align-items:center'><span class=hint id=mtarget style='flex:1'>Treffer landen in einer neuen Gruppe.</span><button class=g onclick=mnew()>Neue Gruppe beginnen</button></div><div id=mres></div></div>\n<h3 style='margin-top:18px'>VORSCHLÄGE</h3><div id=msug class=hint>Lade …</div></div>"
            + "<h3>SICHERN UND AUF ANDEREN STICK ÜBERTRAGEN</h3><div class=card><p class=hint style=margin-top:0>Die Sicherung enthält alle Quellen mit Zugangsdaten und MACs, Favoriten, ausgeblendete Gruppen und EPG-Adressen. Gut aufbewahren – sie enthält deine Passwörter.</p>"
            + "<p><a href='/export?k=" + k + "'><button>⬇ Sicherung herunterladen</button></a></p><p class=hint>Auf dem anderen Stick midnox Live öffnen, dessen QR-Code scannen und hier die Datei einspielen:</p><input type=file id=imp accept='.json,application/json'><button onclick=imp()>⬆ Sicherung einspielen</button></div>"
            + "<p><button class=g onclick=\"api('reload').then(msg)\">Alles neu laden</button></p><div id=msg></div></div><script>"
            + "var K='" + k + "';try{localStorage.setItem('mlk',K)}catch(e){}function $(i){return document.getElementById(i)}function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}"
            + "function api(c,o){return fetch('/api/'+c+'?k='+K,{method:'POST',body:JSON.stringify(o||{})}).then(function(r){return r.json()})}"
            + "function msg(j){var m=$('msg');m.textContent=j&&j.msg?j.msg:'OK';m.style.display='block';clearTimeout(m.t);m.t=setTimeout(function(){m.style.display='none'},3500);setTimeout(load,600)}"
            + "document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on',x==b)});['m3u','file','xtream','stalker'].forEach(function(t){$('f_'+t).style.display=t==b.dataset.t?'block':'none'})}});"
            + "function v(i){return $(i).value.trim()}"
            + "function sparse(){var t=v('s_paste');if(!t){$('s_pres').textContent='Bitte zuerst Text einfügen';return}$('s_pres').textContent='Suche …';api('parse',{text:t}).then(function(r){if(r.url)$('s_url').value=r.url;if(r.macs&&r.macs.length)$('s_mac').value=r.macs.join('\\n');$('s_pres').textContent=(r.macs?r.macs.length:0)+' MAC-Adresse(n)'+(r.url?' · Portal gefunden':' · keine Portal-Adresse gefunden – bitte oben eintragen');})}"
            + "function add(t){var o={type:t};if(t=='m3u')o={type:t,url:v('m_url'),name:v('m_name'),epg:v('m_epg'),backups:v('m_back')};if(t=='xtream')o={type:t,url:v('x_url'),user:v('x_user'),pass:v('x_pass'),name:v('x_name'),backups:v('x_back')};if(t=='stalker')o={type:t,url:v('s_url'),mac:v('s_mac'),name:v('s_name'),epg:v('s_epg')};api('add',o).then(msg)}"
            + "function bk(i){var x=S[i];var cur=(x.bk||[]).join('\\n');var r=prompt('Ausweich-URLs für „'+x.name+'“ – eine pro Zeile (oder mit Komma getrennt).\\nFällt der Hauptserver aus, schaltet midnox Live automatisch auf die erste erreichbare Adresse um und merkt sie sich.',cur);if(r!=null)api('backups',{id:x.id,backups:r}).then(msg)}"
            + "function up(){var f=$('file').files[0];if(!f)return;msg({msg:'Lade hoch …'});var x=new XMLHttpRequest();x.open('POST','/upload?k='+K+'&name='+encodeURIComponent(f.name));x.onload=function(){try{msg(JSON.parse(x.responseText))}catch(e){msg({msg:'Fehler beim Hochladen'})}};x.send(f)}"
            + "function mc(i){var x=S[i];var v=prompt('MAC-Adressen für '+x.name+' (mit Komma getrennt). Reihenfolge = Reihenfolge beim Ausweichen:',x.mac.split('\\n').join(', '));if(v)api('macs',{id:x.id,mac:v}).then(msg)}"
            + "function imp(){var f=$('imp').files[0];if(!f)return;msg({msg:'Spiele Sicherung ein …'});var x=new XMLHttpRequest();x.open('POST','/upload?k='+K+'&import=1');x.onload=function(){try{msg(JSON.parse(x.responseText))}catch(e){msg({msg:'Fehler beim Einspielen'})}};x.send(f)}"
            + "\nvar MG=[],SG=[],MT=-1,MST;\nfunction mload(){api('map_list').then(function(j){MG=j.groups;mdraw()});api('map_suggest').then(function(j){SG=j.groups;sdraw()})}\nfunction chl(c){return '<b>'+esc(c.name)+'</b> <span class=hint>· '+esc(c.src||'?')+'</span>'}\nfunction mdraw(){$('maps').innerHTML=MG.length?MG.map(function(g,i){return '<div class=card style=\"background:#100f1a\"><div class=src><input value=\"'+esc(g.n)+'\" onchange=\"MG['+i+'].n=this.value;msave()\" style=\"margin:0;flex:1\"><div class=bt><button class=g onclick=\"mtarget('+i+')\">＋ Sender</button><button class=g onclick=\"if(confirm(\\'Gruppe löschen?\\')){MG.splice('+i+',1);msave()}\">Löschen</button></div></div>'\n +g.ch.map(function(c,k){return '<div class=src style=\"margin-top:6px\"><span>'+(k+1)+'. '+chl(c)+'</span><div class=bt><button class=g onclick=\"mmove('+i+','+k+',-1)\">▲</button><button class=g onclick=\"mmove('+i+','+k+',1)\">▼</button><button class=g onclick=\"mrem('+i+','+k+')\">✕</button></div></div>'}).join('')+'</div>'}).join(''):'<div class=hint>Noch keine Zuordnung – übernimm unten Vorschläge oder suche Sender.</div>';\n $('mtarget').textContent=MT>=0&&MG[MT]?'Treffer landen in der Gruppe „'+MG[MT].n+'“.':'Treffer landen in einer neuen Gruppe.'}\nfunction mnew(){MT=-1;mdraw()}\nfunction mtarget(i){MT=i;mdraw();$('mq').focus()}\nfunction mmove(i,k,d){var g=MG[i],n=k+d;if(n<0||n>=g.ids.length)return;[g.ids[k],g.ids[n]]=[g.ids[n],g.ids[k]];[g.ch[k],g.ch[n]]=[g.ch[n],g.ch[k]];msave()}\nfunction mrem(i,k){MG[i].ids.splice(k,1);MG[i].ch.splice(k,1);if(MG[i].ids.length<2&&!confirm('Eine Gruppe braucht mindestens zwei Sender. Trotzdem so lassen? (Sie wird beim Speichern verworfen)'))return mload();msave()}\nfunction msave(){mdraw();api('map_save',{groups:MG.map(function(g){return{n:g.n,ids:g.ids}})}).then(function(){msg({msg:'Zuordnung gespeichert'})})}\nfunction ms(){clearTimeout(MST);MST=setTimeout(function(){var q=$('mq').value.trim();if(q.length<2){$('mres').innerHTML='';return}api('chan_search',{q:q}).then(function(j){$('mres').innerHTML=j.channels.map(function(c,i){return '<div class=src style=\"margin-top:6px\"><span>'+chl(c)+'</span><div class=bt><button class=g onclick=\\'madd('+JSON.stringify(c).replace(/'/g,\"&#39;\")+')\\'>＋ hinzufügen</button></div></div>'}).join('')||'<div class=hint>Nichts gefunden</div>'})},250)}\nfunction madd(c){if(MT<0||!MG[MT]){MG.push({n:c.name.replace(/^\\s*\\|?[A-Z]{2,3}\\|?\\s*[:|•-]?\\s*/,'').replace(/\\s*\\b(FHD|UHD|HD|SD|4K|HEVC|RAW)\\b\\s*/ig,' ').trim(),ids:[],ch:[]});MT=MG.length-1}var g=MG[MT];if(g.ids.indexOf(c.id)>=0)return;g.ids.push(c.id);g.ch.push(c);if(g.ids.length>1)msave();else mdraw()}\nfunction sdraw(){$('msug').innerHTML=SG.length?'<p><button onclick=\"sugAll()\">Alle '+SG.length+' Vorschläge übernehmen</button></p>'+SG.map(function(g,i){return '<div class=src style=\"margin-top:6px\"><span><b>'+esc(g.n)+'</b>: '+g.ch.map(function(c){return esc(c.name)+' <span class=hint>· '+esc(c.src)+'</span>'}).join(' &nbsp;|&nbsp; ')+'</span><div class=bt><button class=g onclick=\"sugOne('+i+')\">Übernehmen</button></div></div>'}).join(''):'Keine weiteren Vorschläge – bei nur einer Quelle gibt es nichts zuzuordnen.'}\nfunction sugOne(i){MG.push(SG[i]);SG.splice(i,1);sdraw();msave()}\nfunction sugAll(){SG.forEach(function(g){MG.push(g)});SG=[];sdraw();msave()}\nmload();\n"
            + "function epg(){api('epg',{extra:v('epg')}).then(msg)}"
            + "function bufsave(){api('buf',{buf:v('buf')}).then(function(r){$('bufst').textContent=(r&&r.msg)||'Gespeichert'})}"
            + "function diagsave(){api('diag',{on:$('diag').checked}).then(msg)}"
            + "var first=true;function load(){api('state').then(function(s){$('st').textContent=s.status+(s.busy?' · lädt …':'')+(s.epg?' · '+s.epg:'');if(first){$('epg').value=s.epg_extra;$('buf').value=s.buf||'schnell';$('diag').checked=!!s.diag;first=false}"
            + "$('src').innerHTML=s.sources.length?(window.S=s.sources).map(function(x,i){return '<div class=card><div class=src><div><b>'+esc(x.name)+'</b><span>'+esc(x.label)+' · '+(x.on?x.count+' Sender':'ausgeschaltet')+(x.macinfo?' · '+esc(x.macinfo):'')+'</span>'+(s.expiry||[]).filter(function(e){return e.src==x.id}).map(function(e){return '<br><span class=\"'+(e.warn?'err':'hint')+'\">⏳ '+(e.label?esc(e.label)+': ':'')+esc(e.text)+'</span>'}).join('')+(x.work?'<br><span class=hint>↪ Ausweich-Server aktiv</span>':'')+(x.error?'<br><span class=err>'+esc(x.error)+'</span>':'')+'</div><div class=bt>'+(x.type=='stalker'?'<button class=g onclick=\"mc('+i+')\">MACs</button>':'')+'<button class=g onclick=\"bk('+i+')\">Ausweich'+((x.bk&&x.bk.length)?' ('+x.bk.length+')':'')+'</button><button class=g onclick=\"api(\\'toggle\\',{id:\\''+x.id+'\\'}).then(msg)\">'+(x.on?'Aus':'An')+'</button><button class=g onclick=\"if(confirm(\\'Quelle löschen?\\'))api(\\'del\\',{id:\\''+x.id+'\\'}).then(msg)\">Löschen</button></div></div></div>'}).join(''):'<div class=card><span class=hint>Noch keine Quelle – füge unten deine M3U-Liste, Xtream-Zugangsdaten oder dein Stalker-Portal hinzu.</span></div>';"
            + "if(s.busy)setTimeout(load,2500)});"
            + "}"
            + "\nfunction loadGrp(){api('groups').then(function(g){var gs=g.groups||[];if(!gs.length){$('grp').innerHTML='<span class=hint>Gruppen erscheinen, sobald Sender geladen sind.</span>';return}var order=[],map={};gs.forEach(function(x){var s=x.src||'—';if(!map[s]){map[s]=[];order.push(s)}map[s].push(x)});$('grp').innerHTML=order.map(function(s){var items=map[s].map(function(x){return '<label class=\"'+(x.hidden?'':'on')+'\"><input type=checkbox '+(x.hidden?'':'checked')+' data-n=\"'+esc(x.name)+'\">'+esc(x.name||'(ohne Gruppe)')+' · '+x.count+'</label>'}).join('');return '<div style=\"margin-bottom:10px\"><div style=\"display:flex;justify-content:space-between;align-items:center;margin:14px 0 6px\"><b>'+esc(s)+'</b><span><button type=button class=g onclick=\"grpBulk(this,false)\">Alle aus</button> <button type=button class=g onclick=\"grpBulk(this,true)\">Alle an</button></span></div><div class=grp>'+items+'</div></div>'}).join('');document.querySelectorAll('#grp input').forEach(function(c){c.onchange=function(){c.parentNode.classList.toggle('on',c.checked);grpSave()}})})}"
            + "\nfunction grpBulk(btn,on){var p=btn.parentNode.parentNode.parentNode;p.querySelectorAll('input').forEach(function(x){x.checked=on;x.parentNode.classList.toggle('on',on)});grpSave()}"
            + "\nfunction grpSave(){var h=[];document.querySelectorAll('#grp input').forEach(function(x){if(!x.checked)h.push(x.dataset.n)});api('hide',{hidden:h}).then(function(){msg({msg:'Gespeichert'})})}"
            + "\nloadGrp();"
            + "\nfunction vload(){api('vodcats').then(function(g){var cats=g.cats||[];if(!cats.length){$('vgrp').innerHTML='<span class=hint>Keine Film-/Serien-Kategorien gefunden – entweder bieten deine Quellen keine an oder sie sind noch nicht geladen. Dann kurz „Filme & Serien“ am Fernseher öffnen und hier neu laden.</span>';return}var mv=cats.filter(function(x){return x.kind===0}),se=cats.filter(function(x){return x.kind===1});function sec(t,arr){return arr.length?'<div class=hint style=\"margin:6px 0 4px\">'+t+'</div><div class=grp>'+arr.map(function(x){return '<label class=\"'+(x.hidden?'':'on')+'\"><input type=checkbox '+(x.hidden?'':'checked')+' data-k=\"'+esc(x.key)+'\">'+esc(x.name)+'</label>'}).join('')+'</div>':''}$('vgrp').innerHTML=sec('🎬 Filme',mv)+sec('🎞 Serien',se);document.querySelectorAll('#vgrp input').forEach(function(c){c.onchange=function(){c.parentNode.classList.toggle('on',c.checked);var h=[];document.querySelectorAll('#vgrp input').forEach(function(x){if(!x.checked)h.push(x.dataset.k)});api('vodhide',{hidden:h}).then(function(){msg({msg:'Gespeichert'})})}})})}\nvload();\n"
            + "load();</script></body></html>";
    }
}
