package de.midnox.live;

import android.content.Context;
import android.graphics.*;
import android.os.Handler;
import android.os.Looper;
import android.text.TextPaint;
import android.view.View;
import java.util.*;
import java.util.regex.*;
import org.json.*;

/**
 * Nachrichtenticker, Uhr und Timer für midnox Live (wie in midnox Media):
 * Laufband unten über die ganze Breite mit fester Uhr links; ohne Ticker die Uhr unten links; Timer oben links bzw. neben der Uhr.
 */
final class News extends View {
    // ------------------------------------------------------------ Quellen
    static final String[][] FEEDS = {
        {"inland", "Inland", "https://www.tagesschau.de/inland/index~rss2.xml", "", "FF2563EB"},
        {"ausland", "Ausland", "https://www.tagesschau.de/ausland/index~rss2.xml", "", "FF0E7490"},
        {"sport", "Sport", "https://www.sportschau.de/index~rss2.xml", "", "FF16A34A"},
        {"sh", "Schleswig-Holstein", "https://www.ndr.de/nachrichten/schleswig-holstein/index-rss.xml", "", "FF1D4ED8"},
        {"hh", "Hamburg", "https://www.ndr.de/nachrichten/hamburg/index-rss.xml", "", "FFDC2626"},
        {"han", "Hannover", "https://www.ndr.de/nachrichten/niedersachsen/hannover_weser-leinegebiet/index-rss.xml", "", "FFCA8A04"},
        {"ber", "Berlin", "https://www.rbb24.de/aktuell/index.xml/feed=rss.xml", "", "FFBE123C"},
        {"h96", "Hannover 96", "https://newsfeed.kicker.de/team/hannover-96", "Hannover|\\b96\\b", "FF15803D"},
        {"fcb", "FC Bayern", "https://newsfeed.kicker.de/team/fc-bayern-muenchen", "Bayern|\\bFCB\\b", "FFB91C1C"},
        {"wetter", "Wetter", "", "", "FF0284C7"},
        {"markt", "Börse", "", "", "FF7C3AED"},
    };
    static final String[][] ORTE = {{"bs", "Bad Schwartau", "53.919", "10.698"}, {"hl", "Lübeck", "53.866", "10.686"}, {"hh", "Hamburg", "53.551", "9.994"},
        {"ki", "Kiel", "54.323", "10.123"}, {"h", "Hannover", "52.376", "9.732"}, {"b", "Berlin", "52.520", "13.405"}};

    // ------------------------------------------------------------ Klick-Köder-Filter (wie midnox Media)
    static final Pattern Q_END = Pattern.compile("\\?\\s*[\"“”»«']?\\s*$");
    static final Pattern W = Pattern.compile("^(so|wie|was|wo|wann|warum|wieso|weshalb|welche[rsmn]?|wer|wen|wem|diese[rsmn]?|das sind|hier|alles|alle|fünf|sechs|sieben|acht|neun|zehn|\\d+)\\b", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    static final Pattern KW = Pattern.compile("tipps?\\b|öffnungszeit|geöffnet|einkaufen|einkaufsmöglich|im überblick|überblick|aktuell:|nachrichten im|liveblog|live-?ticker|\\blive\\b|\\bquiz|podcast|video|bilder|fotos|bildergalerie|rezept|gewinnspiel|verlosung|ausflugs?tipp|veranstaltung|termine\\b|programm\\b|kommentar|meinung|interview|alles wichtige|müssen sie wissen|wissen müssen|so läuft|zeitplan|ratgeber|service|checkliste|newsletter|ranking|die besten|die schönsten|kurios|rückblick|nachrichten aus|(fußball|sport)?jahr 20\\d\\d\\b|des jahres\\b", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    static boolean bad(String t) {
        if (t == null || t.length() < 12) return true;
        if (Q_END.matcher(t).find()) return true;
        String[] p = t.split(":\\s+|\\s[-–]\\s");
        if (W.matcher(t.trim()).find()) return true;
        for (int i = 1; i < p.length; i++) if (W.matcher(p[i].trim()).find()) return true;
        return KW.matcher(t).find();
    }

    // ------------------------------------------------------------ Zustand
    static final class Seg { String s; int color; boolean chip, sep; Seg(String s, int color, boolean chip) { this.s = s; this.color = color; this.chip = chip; } }
    final Handler h = new Handler(Looper.getMainLooper());
    final Context ctx;
    boolean ticker, clock; Set<String> cats = new LinkedHashSet<>(); String ort = "bs";
    long timerAt; int timerMins; Runnable onTimer;
    List<Seg> segs = new ArrayList<>(), pend; float total; long loadedAt; boolean loading;
    long t0 = System.currentTimeMillis(); float shift;   // Laufband-Position
    final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); final TextPaint t = new TextPaint(Paint.ANTI_ALIAS_FLAG);
    boolean blocked;   // andere Anzeigen offen → Overlay aus
    java.util.concurrent.Callable<Boolean> isBlocked;

    News(Context c) {
        super(c); ctx = c; setWillNotDraw(false);
        android.content.SharedPreferences sp = U.prefs(c);
        ticker = sp.getBoolean("ticker_on", false); clock = sp.getBoolean("hud_clock", false); ort = sp.getString("ticker_ort", "bs");
        String cs = sp.getString("ticker_cats", ""); if (cs.isEmpty()) for (String[] f : FEEDS) cats.add(f[0]); else cats.addAll(Arrays.asList(cs.split(",")));
        h.post(sec);
    }
    void save() {
        StringBuilder b = new StringBuilder(); for (String k : cats) b.append(b.length() > 0 ? "," : "").append(k);
        U.prefs(ctx).edit().putBoolean("ticker_on", ticker).putBoolean("hud_clock", clock).putString("ticker_cats", b.toString()).putString("ticker_ort", ort).apply();
    }
    void setTicker(boolean on) { ticker = on; save(); if (on) load(true); invalidate(); }
    void setClock(boolean on) { clock = on; save(); invalidate(); }
    void setTimer(int mins) { timerMins = mins; timerAt = mins > 0 ? System.currentTimeMillis() + mins * 60000L : 0; invalidate(); }
    String timerLeft() { long s = Math.max(0, (timerAt - System.currentTimeMillis() + 999) / 1000); return (s / 60) + ":" + String.format(Locale.GERMANY, "%02d", s % 60); }
    static String label(String k) { for (String[] f : FEEDS) if (f[0].equals(k)) return f[1]; return k; }
    static String ortName(String k) { for (String[] o : ORTE) if (o[0].equals(k)) return o[1]; return ORTE[0][1]; }

    final Runnable sec = new Runnable() { public void run() {
        if (timerAt > 0 && System.currentTimeMillis() >= timerAt) { timerAt = 0; if (onTimer != null) onTimer.run(); }
        if (isBlocked != null) try { blocked = isBlocked.call(); } catch (Exception ignored) {}
        if (ticker && System.currentTimeMillis() - loadedAt > 10 * 60000L) load(false);
        invalidate(); h.postDelayed(this, 1000);
    }};

    // ------------------------------------------------------------ Laden
    void load(boolean force) {
        if (loading || (!force && System.currentTimeMillis() - loadedAt < 10 * 60000L)) return;
        loading = true;
        final Set<String> want = new LinkedHashSet<>(cats); final String o = ort;
        new Thread(new Runnable() { public void run() {
            final Map<String, List<List<Seg>>> per = new LinkedHashMap<>();
            for (String[] f : FEEDS) {
                if (!want.contains(f[0])) continue;
                try {
                    if (f[0].equals("wetter")) { List<Seg> w = weather(o); if (w != null) per.put(f[0], Collections.singletonList(w)); continue; }
                    if (f[0].equals("markt")) { List<Seg> m = markets(); if (m != null && !m.isEmpty()) per.put(f[0], Collections.singletonList(m)); continue; }
                    List<List<Seg>> l = new ArrayList<>(); Pattern must = f[3].isEmpty() ? null : Pattern.compile(f[3]);
                    for (String[] it : rss(get(f[2]))) {
                        String tt = it[0], d = it[1], use = null;
                        if (must != null && !must.matcher(tt + " " + d).find()) continue;
                        if (!bad(tt)) use = tt;
                        else if (Q_END.matcher(tt).find()) { Matcher m = Pattern.compile("^.{40,170}?[^\\d\\s][.!](?=\\s|$)").matcher(d); if (m.find() && !bad(m.group())) use = m.group(); }
                        if (use != null) l.add(Collections.singletonList(new Seg(use, 0xFFF4F4FB, false)));
                        if (l.size() >= 6) break;
                    }
                    if (!l.isEmpty()) per.put(f[0], l);
                } catch (Exception ignored) {}
            }
            // abwechselnd mischen, damit jedes Thema regelmäßig drankommt
            final List<Seg> out = new ArrayList<>();
            for (int i = 0; ; i++) {
                boolean any = false;
                for (Map.Entry<String, List<List<Seg>>> e : per.entrySet()) {
                    if (i >= e.getValue().size()) continue; any = true;
                    out.add(new Seg(label(e.getKey()).toUpperCase(Locale.GERMANY), (int) Long.parseLong(color(e.getKey()), 16), true));
                    out.addAll(e.getValue().get(i));
                }
                if (!any) break;
            }
            h.post(new Runnable() { public void run() {
                loading = false; loadedAt = System.currentTimeMillis();
                if (!out.isEmpty()) { if (segs.isEmpty()) { segs = out; total = 0; } else pend = out; }
                invalidate();
            } });
        } }).start();
    }
    static String color(String k) { for (String[] f : FEEDS) if (f[0].equals(k)) return f[4]; return "FF6D5BD0"; }
    static String get(String url) throws Exception { Map<String, String> hd = new HashMap<>(); hd.put("User-Agent", "Mozilla/5.0"); hd.put("Accept", "application/rss+xml, application/xml, application/json, */*"); return U.get(url, hd); }
    static String clean(String s) {
        if (s == null) return "";
        s = s.replace("<![CDATA[", "").replace("]]>", "");
        s = android.text.Html.fromHtml(s).toString();   // Entities + Tags
        return s.replaceAll("\\s+", " ").trim();
    }
    static List<String[]> rss(String x) {
        List<String[]> r = new ArrayList<>();
        Matcher m = Pattern.compile("<item[\\s>](.*?)</item>", Pattern.DOTALL).matcher(x);
        while (m.find()) {
            String it = m.group(1);
            Matcher a = Pattern.compile("<title[^>]*>(.*?)</title>", Pattern.DOTALL).matcher(it), b = Pattern.compile("<description[^>]*>(.*?)</description>", Pattern.DOTALL).matcher(it);
            r.add(new String[]{a.find() ? clean(a.group(1)) : "", b.find() ? clean(b.group(1)) : ""});
        }
        return r;
    }
    static String num(double v, int d) { java.text.NumberFormat f = java.text.NumberFormat.getNumberInstance(Locale.GERMANY); f.setMinimumFractionDigits(d); f.setMaximumFractionDigits(d); return f.format(v); }
    static void chg(List<Seg> l, double pct) {
        boolean up = pct >= 0;
        l.add(new Seg((up ? " ▲ +" : " ▼ −") + num(Math.abs(pct), 1) + " %", up ? 0xFF4ADE80 : 0xFFF87171, false));
    }
    static List<Seg> markets() {
        List<Seg> l = new ArrayList<>(); List<List<Seg>> parts = new ArrayList<>();
        String[][] y = {{"^GDAXI", "DAX", "", "0"}, {"BZ=F", "Brent-Öl", " $", "2"}, {"GC=F", "Gold", " $", "0"}, {"EURUSD=X", "Euro/Dollar", "", "4"}};
        List<Seg> dax = null, brent = null, gold = null, fx = null, btc = null, eth = null, xrp = null;
        for (int i = 0; i < y.length; i++) {
            try {
                JSONObject res = new JSONObject(get("https://query1.finance.yahoo.com/v8/finance/chart/" + java.net.URLEncoder.encode(y[i][0], "UTF-8") + "?range=5d&interval=1d")).getJSONObject("chart").getJSONArray("result").getJSONObject(0);
                JSONObject meta = res.getJSONObject("meta"); double price = meta.getDouble("regularMarketPrice");
                JSONArray cl = res.getJSONObject("indicators").getJSONArray("quote").getJSONObject(0).getJSONArray("close");
                List<Double> ok = new ArrayList<>(); for (int k = 0; k < cl.length(); k++) if (!cl.isNull(k)) ok.add(cl.getDouble(k));
                double pc = ok.size() >= 2 ? ok.get(ok.size() - 2) : meta.optDouble("previousClose", 0);
                List<Seg> s = new ArrayList<>(); s.add(new Seg(y[i][1] + " " + num(price, Integer.parseInt(y[i][3])) + y[i][2], 0xFFF4F4FB, false)); if (pc > 0) chg(s, (price / pc - 1) * 100);
                if (i == 0) dax = s; else if (i == 1) brent = s; else if (i == 2) gold = s; else fx = s;
            } catch (Exception ignored) {}
        }
        try {
            JSONObject c = new JSONObject(get("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,ripple&vs_currencies=eur&include_24hr_change=true"));
            String[][] k = {{"bitcoin", "Bitcoin", "0"}, {"ethereum", "Ethereum", "0"}, {"ripple", "XRP", "3"}};
            for (int i = 0; i < k.length; i++) { JSONObject x = c.optJSONObject(k[i][0]); if (x == null) continue;
                List<Seg> s = new ArrayList<>(); s.add(new Seg(k[i][1] + " " + num(x.getDouble("eur"), Integer.parseInt(k[i][2])) + " €", 0xFFF4F4FB, false)); chg(s, x.optDouble("eur_24h_change", 0));
                if (i == 0) btc = s; else if (i == 1) eth = s; else xrp = s; }
        } catch (Exception ignored) {}
        for (List<Seg> s : Arrays.asList(dax, btc, xrp, brent, gold, eth, fx)) if (s != null) parts.add(s);
        for (int i = 0; i < parts.size(); i++) { if (i > 0) { Seg sp = new Seg("   ·   ", 0x66FFFFFF, false); sp.sep = true; l.add(sp); } l.addAll(parts.get(i)); }
        return l;
    }
    static final Map<Integer, String[]> WMO = new HashMap<>();
    static { Object[][] w = {{0, "☀️", "sonnig"}, {1, "🌤️", "überwiegend sonnig"}, {2, "⛅", "teils bewölkt"}, {3, "☁️", "bewölkt"}, {45, "🌫️", "Nebel"}, {48, "🌫️", "Reifnebel"},
        {51, "🌦️", "Nieselregen"}, {53, "🌦️", "Nieselregen"}, {55, "🌧️", "starker Niesel"}, {61, "🌧️", "leichter Regen"}, {63, "🌧️", "Regen"}, {65, "🌧️", "starker Regen"},
        {66, "🌧️", "Eisregen"}, {67, "🌧️", "Eisregen"}, {71, "🌨️", "leichter Schnee"}, {73, "🌨️", "Schnee"}, {75, "❄️", "starker Schnee"}, {77, "🌨️", "Schneegriesel"},
        {80, "🌦️", "Schauer"}, {81, "🌧️", "Schauer"}, {82, "⛈️", "heftige Schauer"}, {85, "🌨️", "Schneeschauer"}, {86, "🌨️", "Schneeschauer"}, {95, "⛈️", "Gewitter"}, {96, "⛈️", "Gewitter mit Hagel"}, {99, "⛈️", "Gewitter mit Hagel"}};
        for (Object[] x : w) WMO.put((Integer) x[0], new String[]{(String) x[1], (String) x[2]}); }
    static List<Seg> weather(String ort) throws Exception {
        String[] o = ORTE[0]; for (String[] x : ORTE) if (x[0].equals(ort)) o = x;
        JSONObject d = new JSONObject(get("https://api.open-meteo.com/v1/forecast?latitude=" + o[2] + "&longitude=" + o[3] + "&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=Europe%2FBerlin&forecast_days=2"));
        JSONObject c = d.getJSONObject("current"), dd = d.getJSONObject("daily");
        String[] now = WMO.containsKey(c.getInt("weather_code")) ? WMO.get(c.getInt("weather_code")) : new String[]{"🌡️", ""};
        String[] mo = WMO.containsKey(dd.getJSONArray("weather_code").getInt(1)) ? WMO.get(dd.getJSONArray("weather_code").getInt(1)) : new String[]{"🌡️", ""};
        String s = o[1] + ": " + now[0] + " " + Math.round(c.getDouble("temperature_2m")) + " °C, " + now[1] + ", Wind " + Math.round(c.getDouble("wind_speed_10m")) + " km/h · heute "
            + Math.round(dd.getJSONArray("temperature_2m_min").getDouble(0)) + " bis " + Math.round(dd.getJSONArray("temperature_2m_max").getDouble(0)) + " °C, Regen " + dd.getJSONArray("precipitation_probability_max").optInt(0, 0) + " %"
            + " · morgen " + mo[0] + " " + Math.round(dd.getJSONArray("temperature_2m_min").getDouble(1)) + " bis " + Math.round(dd.getJSONArray("temperature_2m_max").getDouble(1)) + " °C";
        return Collections.singletonList(new Seg(s, 0xFFF4F4FB, false));
    }

    // ------------------------------------------------------------ Zeichnen
    float segW(Seg s, float dp) {
        if (s.chip) { t.setTextSize(10.5f * dp); t.setTypeface(U.BOLD); t.setLetterSpacing(0.08f); float w = t.measureText(s.s) + 14 * dp; t.setLetterSpacing(0); return 26 * dp + w + 9 * dp; }
        t.setTextSize(17 * dp); t.setTypeface(s.color == 0xFFF4F4FB ? Typeface.create("sans-serif-medium", Typeface.NORMAL) : U.BOLD); return t.measureText(s.s);
    }
    @Override protected void onDraw(Canvas c) {
        if (blocked) return;
        float dp = U.dp, W = getWidth(), H = getHeight();
        boolean tk = ticker && !segs.isEmpty();
        String now = new java.text.SimpleDateFormat("HH:mm", Locale.GERMANY).format(new Date());
        if (tk) drawBar(c, dp, W, H, now);
        else if (clock) pill(c, dp, 32 * dp, H - 30 * dp, now, Color.WHITE, 0xA0080714);
        if (timerAt > 0) {
            String s = "⏱ " + timerLeft(); boolean urgent = timerAt - System.currentTimeMillis() < 60000;
            float x = tk || !clock ? 32 * dp : 32 * dp + pillW(dp, now) + 8 * dp, y = tk ? 28 * dp + 34 * dp : H - 30 * dp;
            pill(c, dp, x, y, s, urgent ? Color.WHITE : 0xFFFBBF24, urgent ? ((System.currentTimeMillis() / 500) % 2 == 0 ? 0xD0DC2626 : 0x70DC2626) : 0xA0080714);
        }
        if (tk) postInvalidateOnAnimation();
    }
    float pillW(float dp, String s) { t.setTextSize(19 * dp); t.setTypeface(U.BOLD); return t.measureText(s) + 24 * dp; }
    void pill(Canvas c, float dp, float x, float bottom, String s, int fg, int bg) {
        float w = pillW(dp, s), hgt = 34 * dp; p.setShader(null); p.setColor(bg);
        c.drawRoundRect(new RectF(x, bottom - hgt, x + w, bottom), 14 * dp, 14 * dp, p);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(dp); p.setColor(0x26FFFFFF); c.drawRoundRect(new RectF(x, bottom - hgt, x + w, bottom), 14 * dp, 14 * dp, p); p.setStyle(Paint.Style.FILL);
        t.setColor(fg); c.drawText(s, x + 12 * dp, bottom - hgt / 2 + 7 * dp, t);
    }
    void drawBar(Canvas c, float dp, float W, float H, String now) {
        float bh = 46 * dp, by = H - 18 * dp - bh, cw = 108 * dp, lw = 92 * dp;
        // Grund + Markenlinie
        p.setShader(new LinearGradient(0, by, 0, by + bh, 0xEB0E0C20, 0xF0080714, Shader.TileMode.CLAMP)); c.drawRect(0, by, W, by + bh, p);
        p.setShader(U.brand(0, W)); c.drawRect(0, by - 2.5f * dp, W, by, p); p.setShader(null);
        // Laufband
        if (total == 0) { for (Seg s : segs) total += segW(s, dp); }
        float speed = 55 * dp, x0 = cw - 6 * dp, x1 = W - lw;
        long nowMs = System.currentTimeMillis(); shift = ((nowMs - t0) / 1000f) * speed;
        if (total > 0 && shift >= total) { t0 += (long) (total / speed * 1000); shift -= total; if (pend != null) { segs = pend; pend = null; total = 0; for (Seg s : segs) total += segW(s, dp); t0 = nowMs; shift = 0; } }
        c.save(); c.clipRect(x0, by, x1, by + bh);
        float x = x0 + 20 * dp - shift, cy = by + bh / 2;
        for (int rep = 0; rep < 2 && x < x1; rep++) for (Seg s : segs) {
            float w = segW(s, dp);
            if (x + w > x0 && x < x1) {
                if (s.chip) {
                    t.setTextSize(10.5f * dp); t.setTypeface(U.BOLD); t.setLetterSpacing(0.08f);
                    float cwid = t.measureText(s.s) + 14 * dp, cx = x + 26 * dp; p.setColor(s.color);
                    c.drawRoundRect(new RectF(cx, cy - 10 * dp, cx + cwid, cy + 10 * dp), 4 * dp, 4 * dp, p);
                    t.setColor(Color.WHITE); c.drawText(s.s, cx + 7 * dp, cy + 4 * dp, t); t.setLetterSpacing(0);
                } else { segW(s, dp); t.setColor(s.color); c.drawText(s.s, x, cy + 6 * dp, t); }
            }
            x += w;
        }
        c.restore();
        // weiche Kanten
        p.setShader(new LinearGradient(x0, 0, x0 + 28 * dp, 0, 0xF00B0A1C, 0x000B0A1C, Shader.TileMode.CLAMP)); c.drawRect(x0, by, x0 + 28 * dp, by + bh, p);
        p.setShader(new LinearGradient(x1 - 28 * dp, 0, x1, 0, 0x000B0A1C, 0xF00B0A1C, Shader.TileMode.CLAMP)); c.drawRect(x1 - 28 * dp, by, x1, by + bh, p); p.setShader(null);
        // Uhr-Block links (schräge Kante)
        Path ph = new Path(); ph.moveTo(0, by); ph.lineTo(cw, by); ph.lineTo(cw - 14 * dp, by + bh); ph.lineTo(0, by + bh); ph.close();
        p.setShader(new LinearGradient(0, by, cw, by + bh, 0xFF7C3AED, 0xFF2563EB, Shader.TileMode.CLAMP)); c.drawPath(ph, p); p.setShader(null);
        t.setTypeface(U.BOLD); t.setTextSize(22 * dp); t.setColor(Color.WHITE); t.setTextAlign(Paint.Align.CENTER);
        float mid = (cw - 14 * dp) / 2 + 8 * dp; c.drawText(now, mid, by + 24 * dp, t);
        String[] wd = {"SO", "MO", "DI", "MI", "DO", "FR", "SA"}; Calendar k = Calendar.getInstance();
        t.setTextSize(9.5f * dp); t.setLetterSpacing(0.1f); t.setColor(0xDDFFFFFF);
        c.drawText(wd[k.get(Calendar.DAY_OF_WEEK) - 1] + " " + String.format(Locale.GERMANY, "%02d.%02d.", k.get(Calendar.DAY_OF_MONTH), k.get(Calendar.MONTH) + 1), mid, by + 38 * dp, t);
        t.setLetterSpacing(0); t.setTextAlign(Paint.Align.LEFT);
        // midnox NEWS rechts
        p.setColor(0x1FFFFFFF); c.drawRect(x1, by + 8 * dp, x1 + dp, by + bh - 8 * dp, p);
        t.setTextAlign(Paint.Align.RIGHT); t.setTextSize(15 * dp); t.setColor(Color.WHITE); t.setTypeface(U.BOLD); c.drawText("midnox", W - 26 * dp, by + 22 * dp, t);
        t.setTextSize(8.5f * dp); t.setLetterSpacing(0.32f); t.setShader(U.brand(W - 90 * dp, W - 26 * dp)); c.drawText("NEWS", W - 24 * dp, by + 36 * dp, t);
        t.setShader(null); t.setLetterSpacing(0); t.setTextAlign(Paint.Align.LEFT);
    }
}
