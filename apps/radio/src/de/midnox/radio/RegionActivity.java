package de.midnox.radio;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.text.*;
import android.text.InputType;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.*;
import org.json.*;
import org.xmlpull.v1.XmlPullParser;

/** Wetter und regionale Nachrichten fuer eine einstellbare Stadt oder Postleitzahl. */
public class RegionActivity extends Activity {
    final Handler h = new Handler(Looper.getMainLooper());
    LinearLayout col;
    TextView placeV;
    LinearLayout weatherBox, newsBox;
    int token;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        U.init(this);
        if (U.tv) {
            setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        } else if (Build.VERSION.SDK_INT >= 21) { getWindow().setStatusBarColor(U.BG); getWindow().setNavigationBarColor(U.BG); }
        FrameLayout root = new FrameLayout(this);
        Ui.Bg bg = new Ui.Bg(); bg.tint = U.C3; root.setBackground(bg);
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false); sv.setFillViewport(true);
        col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int side = U.tv ? 70 : 18;
        col.setPadding(U.px(side), U.px(U.tv ? 34 : 18), U.px(side), U.px(30));
        sv.addView(col, new FrameLayout.LayoutParams(-1, -2));
        root.addView(sv, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        col.addView(head, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout titles = new LinearLayout(this); titles.setOrientation(LinearLayout.VERTICAL);
        head.addView(titles, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView k = U.text(this, "WETTER & NACHRICHTEN", 11, U.MUTED); k.setLetterSpacing(0.22f);
        titles.addView(k);
        placeV = U.text(this, "", U.tv ? 32 : 26, 0xFFFFFFFF);
        placeV.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
        placeV.setPadding(0, U.px(4), 0, 0);
        titles.addView(placeV);
        Ui.Pill chg = new Ui.Pill(this, "📍  Ort ändern", new Runnable() { public void run() { askPlace(); } });
        head.addView(chg, new LinearLayout.LayoutParams(-2, -2));

        weatherBox = new LinearLayout(this); weatherBox.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams wl = new LinearLayout.LayoutParams(-1, -2); wl.topMargin = U.px(18);
        col.addView(weatherBox, wl);
        TextView nh = U.text(this, "REGIONALE NACHRICHTEN", 11, U.MUTED); nh.setLetterSpacing(0.22f);
        nh.setPadding(U.px(4), U.px(26), 0, U.px(8));
        col.addView(nh);
        newsBox = new LinearLayout(this); newsBox.setOrientation(LinearLayout.VERTICAL);
        col.addView(newsBox, new LinearLayout.LayoutParams(-1, -2));
        setContentView(root);
        if (U.tv) chg.requestFocus();

        if (loc() == null) askPlace(); else load();
    }

    // ------------------------------------------------------------ Ort
    String[] loc() {   // name, lat, lon
        SharedPreferences p = U.prefs(this);
        String n = p.getString("loc_name", null);
        if (n == null) return null;
        return new String[]{n, p.getString("loc_lat", "0"), p.getString("loc_lon", "0"), p.getString("loc_state", "")};
    }

    void askPlace() {
        final EditText et = new EditText(this);
        et.setHint("Postleitzahl oder Stadt");
        et.setSingleLine(true);
        et.setInputType(InputType.TYPE_CLASS_TEXT);
        et.setImeOptions(EditorInfo.IME_ACTION_DONE);
        String[] cur = loc();
        if (cur != null) et.setText(cur[0]);
        FrameLayout f = new FrameLayout(this); f.setPadding(U.px(20), U.px(8), U.px(20), 0); f.addView(et);
        final AlertDialog d = new AlertDialog.Builder(this).setTitle("Wo bist du?").setView(f)
            .setPositiveButton("Übernehmen", null).setNegativeButton("Abbrechen", null).create();
        d.setOnShowListener(new DialogInterface.OnShowListener() { public void onShow(DialogInterface x) {
            d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
                String q = et.getText().toString().trim();
                if (q.length() < 2) return;
                d.dismiss(); find(q); } });
            et.requestFocus();
        }});
        et.setOnEditorActionListener(new TextView.OnEditorActionListener() { public boolean onEditorAction(TextView v, int a, KeyEvent e) {
            String q = et.getText().toString().trim(); if (q.length() < 2) return true; d.dismiss(); find(q); return true; } });
        d.show();
        if (d.getWindow() != null) d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
    }

    /** Ort suchen (PLZ -> Nominatim, Name -> Open-Meteo, sonst Nominatim) und speichern. */
    void find(final String q) {
        weatherBox.removeAllViews(); newsBox.removeAllViews();
        weatherBox.addView(msg("Suche „" + q + "“ …"));
        placeV.setText(q);
        new Thread(new Runnable() { public void run() {
            String name = null, lat = null, lon = null, state = "";
            try {
                if (q.matches("\\d{5}")) {
                    JSONArray a = new JSONArray(U.get("https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&accept-language=de&countrycodes=de&postalcode=" + q));
                    if (a.length() > 0) { JSONObject o = a.getJSONObject(0); JSONObject ad = o.optJSONObject("address");
                        name = cityOf(ad, q); lat = o.getString("lat"); lon = o.getString("lon"); state = ad == null ? "" : ad.optString("state", ""); }
                } else {
                    JSONObject r = new JSONObject(U.get("https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&format=json&name=" + URLEncoder.encode(q, "UTF-8")));
                    JSONArray a = r.optJSONArray("results");
                    if (a != null && a.length() > 0) { JSONObject o = a.getJSONObject(0);
                        name = o.getString("name"); lat = "" + o.getDouble("latitude"); lon = "" + o.getDouble("longitude"); state = o.optString("admin1", ""); }
                }
                if (name == null) {
                    JSONArray a = new JSONArray(U.get("https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&accept-language=de&q=" + URLEncoder.encode(q, "UTF-8")));
                    if (a.length() > 0) { JSONObject o = a.getJSONObject(0); JSONObject ad = o.optJSONObject("address");
                        name = cityOf(ad, q); lat = o.getString("lat"); lon = o.getString("lon"); state = ad == null ? "" : ad.optString("state", ""); }
                }
            } catch (Exception ignored) {}
            final String fn = name, fa = lat, fo = lon, fs = state;
            h.post(new Runnable() { public void run() {
                if (fn == null) { weatherBox.removeAllViews(); weatherBox.addView(msg("Ort nicht gefunden oder keine Verbindung. Bitte anders schreiben (z. B. „23611“ oder „Lübeck“).")); String[] c = loc(); placeV.setText(c == null ? "Kein Ort gewählt" : c[0]); return; }
                U.prefs(RegionActivity.this).edit().putString("loc_name", fn).putString("loc_lat", fa).putString("loc_lon", fo).putString("loc_state", fs).apply();
                load();
            }});
        }}).start();
    }

    static String cityOf(JSONObject ad, String def) {
        if (ad == null) return def;
        for (String k : new String[]{"city", "town", "village", "municipality", "suburb", "county"}) { String v = ad.optString(k, ""); if (!v.isEmpty()) return v; }
        return def;
    }

    // ------------------------------------------------------------ Laden
    void load() {
        final String[] l = loc();
        if (l == null) return;
        final int my = ++token;
        placeV.setText(l[0]);
        weatherBox.removeAllViews(); weatherBox.addView(msg("Lade Wetter …"));
        newsBox.removeAllViews(); newsBox.addView(msg("Lade Nachrichten …"));
        new Thread(new Runnable() { public void run() {
            JSONObject w = null; String err = null;
            try { w = new JSONObject(U.get("https://api.open-meteo.com/v1/forecast?latitude=" + l[1] + "&longitude=" + l[2]
                + "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation,is_day"
                + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5&wind_speed_unit=kmh")); }
            catch (Exception e) { err = "Wetter gerade nicht erreichbar."; }
            final JSONObject fw = w; final String fe = err;
            h.post(new Runnable() { public void run() { if (my == token) showWeather(fw, fe); } });
        }}).start();
        new Thread(new Runnable() { public void run() {
            List<String[]> items = null; String err = null;
            try {
                items = news(l[0]);
                if (items.size() < 3 && !l[3].isEmpty()) { Set<String> have = new HashSet<>(); for (String[] x : items) have.add(x[0]); for (String[] x : news(l[3])) if (have.add(x[0])) items.add(x); }
            } catch (Exception e) { err = "Nachrichten gerade nicht erreichbar."; }
            final List<String[]> fi = items; final String fe = err;
            h.post(new Runnable() { public void run() { if (my == token) showNews(fi, fe); } });
        }}).start();
    }

    /** Google-News-RSS zur Suche nach Ort; je Eintrag: Titel, Quelle, Link, Zeit (ms). */
    List<String[]> news(String q) throws Exception {
        String xml = U.get("https://news.google.com/rss/search?hl=de&gl=DE&ceid=DE:de&q=" + URLEncoder.encode(q + " when:7d", "UTF-8"));
        XmlPullParser p = android.util.Xml.newPullParser();
        p.setInput(new java.io.StringReader(xml));
        List<String[]> out = new ArrayList<>();
        String title = null, link = null, src = "", date = null, tag = null; boolean in = false;
        SimpleDateFormat f = new SimpleDateFormat("EEE, dd MMM yyyy HH:mm:ss zzz", Locale.ENGLISH);
        for (int ev = p.getEventType(); ev != XmlPullParser.END_DOCUMENT; ev = p.next()) {
            if (ev == XmlPullParser.START_TAG) {
                tag = p.getName();
                if (tag.equals("item")) { in = true; title = null; link = null; src = ""; date = null; }
                else if (in) {
                    String t = ""; try { t = p.nextText(); } catch (Exception ignored) {}
                    if (tag.equals("title")) title = t; else if (tag.equals("link")) link = t; else if (tag.equals("source")) src = t; else if (tag.equals("pubDate")) date = t;
                }
            } else if (ev == XmlPullParser.END_TAG && p.getName().equals("item")) {
                in = false;
                if (title != null && link != null) {
                    String ti = title;
                    if (!src.isEmpty() && ti.endsWith(" - " + src)) ti = ti.substring(0, ti.length() - src.length() - 3);
                    long ms = 0; try { ms = f.parse(date).getTime(); } catch (Exception ignored) {}
                    out.add(new String[]{ti, src, link, "" + ms});
                }
                if (out.size() >= 15) break;
            }
        }
        return out;
    }

    // ------------------------------------------------------------ Anzeige
    View msg(String s) {
        TextView t = U.text(this, s, 14, U.MUTED);
        t.setPadding(U.px(6), U.px(10), U.px(6), U.px(10));
        return t;
    }

    static GradientDrawable glass(float rad, boolean focus) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(focus ? 0xFF201E33 : 0xB315141F); g.setCornerRadius(rad * U.dp);
        g.setStroke(Math.round((focus ? 2.5f : 1f) * U.dp), focus ? 0xFF7C8CFF : 0x22FFFFFF);
        return g;
    }

    static String[] wmo(int c) {   // Beschreibung, Symbol
        if (c == 0) return new String[]{"Klar", "☀️"};
        if (c == 1) return new String[]{"Überwiegend klar", "🌤️"};
        if (c == 2) return new String[]{"Teils bewölkt", "⛅"};
        if (c == 3) return new String[]{"Bedeckt", "☁️"};
        if (c == 45 || c == 48) return new String[]{"Nebel", "🌫️"};
        if (c >= 51 && c <= 57) return new String[]{"Nieselregen", "🌦️"};
        if (c >= 61 && c <= 65) return new String[]{c == 65 ? "Starker Regen" : "Regen", "🌧️"};
        if (c == 66 || c == 67) return new String[]{"Gefrierender Regen", "🌧️"};
        if (c >= 71 && c <= 77) return new String[]{"Schnee", "🌨️"};
        if (c >= 80 && c <= 82) return new String[]{"Regenschauer", "🌦️"};
        if (c == 85 || c == 86) return new String[]{"Schneeschauer", "🌨️"};
        if (c >= 95) return new String[]{"Gewitter", "⛈️"};
        return new String[]{"Wechselhaft", "🌥️"};
    }

    void showWeather(JSONObject w, String err) {
        weatherBox.removeAllViews();
        if (w == null) { weatherBox.addView(msg(err == null ? "Kein Wetter." : err)); return; }
        try {
            JSONObject c = w.getJSONObject("current");
            String[] d = wmo(c.getInt("weather_code"));
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setBackground(glass(22, false));
            card.setPadding(U.px(20), U.px(16), U.px(20), U.px(16));
            LinearLayout top = new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL);
            card.addView(top);
            TextView ic = U.text(this, d[1], U.tv ? 56 : 48, 0xFFFFFFFF); ic.setPadding(0, 0, U.px(16), 0);
            top.addView(ic);
            TextView tmp = U.text(this, Math.round(c.getDouble("temperature_2m")) + "°", U.tv ? 54 : 46, 0xFFFFFFFF);
            tmp.setTypeface(Typeface.create("sans-serif", Typeface.BOLD));
            top.addView(tmp);
            LinearLayout det = new LinearLayout(this); det.setOrientation(LinearLayout.VERTICAL); det.setPadding(U.px(18), 0, 0, 0);
            top.addView(det, new LinearLayout.LayoutParams(0, -2, 1f));
            det.addView(U.text(this, d[0], U.tv ? 20 : 18, 0xFFFFFFFF));
            TextView sub = U.text(this, "Gefühlt " + Math.round(c.getDouble("apparent_temperature")) + "°  ·  Wind " + Math.round(c.getDouble("wind_speed_10m")) + " km/h"
                + (c.optDouble("precipitation", 0) > 0 ? "  ·  " + String.format(Locale.GERMANY, "%.1f", c.getDouble("precipitation")) + " mm" : ""), 13, 0xFFC9CCE0);
            sub.setPadding(0, U.px(4), 0, 0); det.addView(sub);

            JSONObject dl = w.getJSONObject("daily");
            JSONArray dt = dl.getJSONArray("time"), wc = dl.getJSONArray("weather_code"), mx = dl.getJSONArray("temperature_2m_max"), mn = dl.getJSONArray("temperature_2m_min"), pr = dl.optJSONArray("precipitation_probability_max");
            LinearLayout row = new LinearLayout(this);
            LinearLayout.LayoutParams rl = new LinearLayout.LayoutParams(-1, -2); rl.topMargin = U.px(16);
            card.addView(row, rl);
            SimpleDateFormat in = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT), out = new SimpleDateFormat("EEE", Locale.GERMANY);
            for (int i = 0; i < dt.length(); i++) {
                LinearLayout cell = new LinearLayout(this); cell.setOrientation(LinearLayout.VERTICAL); cell.setGravity(Gravity.CENTER_HORIZONTAL);
                String day = i == 0 ? "Heute" : out.format(in.parse(dt.getString(i)));
                cell.addView(U.text(this, day, 12, U.MUTED));
                TextView e = U.text(this, wmo(wc.getInt(i))[1], 24, 0xFFFFFFFF); e.setPadding(0, U.px(4), 0, U.px(2)); cell.addView(e);
                cell.addView(U.text(this, Math.round(mx.getDouble(i)) + "°  " + Math.round(mn.getDouble(i)) + "°", 12, 0xFFFFFFFF));
                if (pr != null && !pr.isNull(i)) cell.addView(U.text(this, "💧 " + pr.getInt(i) + " %", 10, 0xFF7FB4FF));
                row.addView(cell, new LinearLayout.LayoutParams(0, -2, 1f));
            }
            weatherBox.addView(card, new LinearLayout.LayoutParams(-1, -2));
        } catch (Exception e) { weatherBox.addView(msg("Wetterdaten konnten nicht gelesen werden.")); }
    }

    void showNews(List<String[]> items, String err) {
        newsBox.removeAllViews();
        if (items == null) { newsBox.addView(msg(err == null ? "Keine Nachrichten." : err)); return; }
        if (items.isEmpty()) { newsBox.addView(msg("Keine aktuellen Meldungen gefunden. Ort evtl. genauer angeben.")); return; }
        long now = System.currentTimeMillis();
        for (final String[] it : items) {
            final LinearLayout r = new LinearLayout(this);
            r.setOrientation(LinearLayout.VERTICAL);
            r.setPadding(U.px(16), U.px(12), U.px(16), U.px(12));
            r.setBackground(glass(16, false));
            r.setFocusable(true); r.setClickable(true);
            TextView t = U.text(this, it[0], U.tv ? 17 : 15, 0xFFFFFFFF);
            t.setLineSpacing(0, 1.1f); r.addView(t);
            long ms = Long.parseLong(it[3]);
            String ago = ms <= 0 ? "" : ms > now - 3600000L ? "vor " + Math.max(1, (now - ms) / 60000) + " Min." : ms > now - 86400000L ? "vor " + (now - ms) / 3600000 + " Std." : "vor " + (now - ms) / 86400000 + " Tg.";
            TextView s = U.text(this, (it[1].isEmpty() ? "" : it[1]) + (ago.isEmpty() ? "" : (it[1].isEmpty() ? "" : "  ·  ") + ago), 12, U.MUTED);
            s.setPadding(0, U.px(5), 0, 0); r.addView(s);
            r.setOnFocusChangeListener(new View.OnFocusChangeListener() { public void onFocusChange(View v, boolean f) { r.setBackground(glass(16, f)); } });
            r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(it[2]))); }
                catch (Exception e) { Toast.makeText(RegionActivity.this, "Kein Browser zum Öffnen gefunden.", Toast.LENGTH_SHORT).show(); } } });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.bottomMargin = U.px(10);
            newsBox.addView(r, lp);
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getAction() == KeyEvent.ACTION_DOWN) {
            int k = e.getKeyCode();
            if (k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || k == KeyEvent.KEYCODE_MEDIA_PLAY || k == KeyEvent.KEYCODE_MEDIA_PAUSE) { PlayerService.toggle(this); return true; }
        }
        return super.dispatchKeyEvent(e);
    }
}
