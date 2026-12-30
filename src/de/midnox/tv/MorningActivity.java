package de.midnox.tv;

import android.app.Activity;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.text.TextPaint;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.*;
import android.widget.*;
import java.text.SimpleDateFormat;
import java.util.*;

/** Guten-Morgen-Bildschirm: Uhr, Wetter (mit 3-Tage-Vorschau), "Dein Tag" und Nachrichten. */
public class MorningActivity extends Activity {
    final Handler h = new Handler(Looper.getMainLooper());
    TextView clock, date, sun, wTemp, wLine, newsTitle, newsDesc, newsChip, status;
    Weather.Icon wIcon;
    LinearLayout lines, newsList, weatherBox, foreRow, left, mid, right;
    ImageView newsImg;
    Marquee marquee;
    Theme.Overlay overlay;
    Morning.Day day;
    final Map<String, Bitmap> imgs = new HashMap<>();
    long lastKey = System.currentTimeMillis();
    String nameShown = "";
    int rotIdx;
    boolean rotating = true, animated;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Style.init(this);
        Theme theme = Theme.current(this);
        theme.apply();
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        FrameLayout root = new FrameLayout(this);
        root.setBackground(new Style.Background());
        overlay = new Theme.Overlay(this, theme);
        root.addView(overlay, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        root.addView(content, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout main = new LinearLayout(this);
        main.setOrientation(LinearLayout.HORIZONTAL);
        main.setPadding(Style.px(52), Style.px(38), Style.px(52), Style.px(20));
        content.addView(main, new LinearLayout.LayoutParams(-1, 0, 1f));

        // ---------------- links: Uhr, Begruessung, Wetter, Knoepfe
        left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        main.addView(left, new LinearLayout.LayoutParams(Style.px(300), -1));
        clock = Style.text(this, "", 64, Color.WHITE);
        clock.setTypeface(Typeface.create(Style.POP, Typeface.BOLD));
        clock.setIncludeFontPadding(false);
        left.addView(clock);
        final FrameLayout greetBox = new FrameLayout(this);
        left.addView(greetBox, new LinearLayout.LayoutParams(-1, Style.px(42)));
        greetBox.setTag("greet");
        date = Style.text(this, "", 15, 0xFFC9CCE0);
        date.setLineSpacing(Style.px(2), 1f);
        left.addView(date);

        weatherBox = new LinearLayout(this);
        weatherBox.setOrientation(LinearLayout.VERTICAL);
        weatherBox.setPadding(0, Style.px(24), 0, 0);
        weatherBox.setVisibility(View.GONE);
        left.addView(weatherBox);
        LinearLayout wRow = new LinearLayout(this);
        wRow.setGravity(Gravity.CENTER_VERTICAL);
        weatherBox.addView(wRow);
        wIcon = new Weather.Icon(this);
        wRow.addView(wIcon, new LinearLayout.LayoutParams(Style.px(60), Style.px(60)));
        wTemp = Style.text(this, "", 36, Color.WHITE);
        wTemp.setPadding(Style.px(14), 0, 0, 0);
        wRow.addView(wTemp);
        wLine = Style.text(this, "", 13, 0xFFC9CCE0);
        wLine.setPadding(0, Style.px(6), 0, 0);
        weatherBox.addView(wLine);
        sun = Style.text(this, "", 12, Style.MUTED);
        sun.setPadding(0, Style.px(4), 0, 0);
        weatherBox.addView(sun);
        foreRow = new LinearLayout(this);
        foreRow.setOrientation(LinearLayout.HORIZONTAL);
        foreRow.setPadding(0, Style.px(16), 0, 0);
        weatherBox.addView(foreRow);

        View spacer = new View(this);
        left.addView(spacer, new LinearLayout.LayoutParams(1, 0, 1f));
        LinearLayout btns = new LinearLayout(this);
        btns.setOrientation(LinearLayout.VERTICAL);
        left.addView(btns);
        Pill go = new Pill(this, "Los geht’s", new Runnable() { public void run() { finish(); } });
        btns.addView(go, wrap(0));
        Pill radio = new Pill(this, "Radio dazu", new Runnable() { public void run() { RadioService.start(MorningActivity.this, "play"); finish(); } });
        btns.addView(radio, wrap(Style.px(10)));
        go.requestFocus();

        // ---------------- Mitte: Dein Tag
        mid = new LinearLayout(this);
        mid.setOrientation(LinearLayout.VERTICAL);
        mid.setPadding(Style.px(30), Style.px(8), Style.px(30), 0);
        main.addView(mid, new LinearLayout.LayoutParams(0, -1, 1f));
        mid.addView(head("DEIN TAG"));
        status = Style.text(this, "Lade die Infos für heute …", 14, Style.MUTED);
        mid.addView(status);
        lines = new LinearLayout(this);
        lines.setOrientation(LinearLayout.VERTICAL);
        mid.addView(lines);

        // ---------------- rechts: Nachrichten
        right = new LinearLayout(this);
        right.setOrientation(LinearLayout.VERTICAL);
        right.setPadding(0, Style.px(8), 0, 0);
        right.setTag("news");
        main.addView(right, new LinearLayout.LayoutParams(Style.px(350), -1));
        right.addView(head("NACHRICHTEN"));
        newsImg = new ImageView(this);
        newsImg.setScaleType(ImageView.ScaleType.CENTER_CROP);
        newsImg.setBackgroundColor(0x3315141F);
        newsImg.setClipToOutline(true);
        newsImg.setOutlineProvider(new ViewOutlineProvider() { public void getOutline(View v, Outline o) { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), 12 * Style.dp); } });
        right.addView(newsImg, new LinearLayout.LayoutParams(-1, Style.px(150)));
        newsChip = new TextView(this);
        newsChip.setVisibility(View.GONE);
        LinearLayout.LayoutParams chlp = new LinearLayout.LayoutParams(-2, -2);
        chlp.topMargin = Style.px(10);
        right.addView(newsChip, chlp);
        newsTitle = Style.text(this, "", 15, Color.WHITE);
        newsTitle.setTypeface(Typeface.create(Style.POP, Typeface.BOLD));
        newsTitle.setMaxLines(2); newsTitle.setEllipsize(TextUtils.TruncateAt.END);
        newsTitle.setPadding(0, Style.px(6), 0, 0);
        right.addView(newsTitle);
        newsDesc = Style.text(this, "", 12, 0xFFC9CCE0);
        newsDesc.setMaxLines(3); newsDesc.setEllipsize(TextUtils.TruncateAt.END);
        newsDesc.setLineSpacing(Style.px(2), 1f);
        newsDesc.setPadding(0, Style.px(3), 0, Style.px(10));
        right.addView(newsDesc);
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setClipToPadding(false);
        right.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1f));
        newsList = new LinearLayout(this);
        newsList.setOrientation(LinearLayout.VERTICAL);
        sv.addView(newsList);
        right.setVisibility(Style.prefs(this).getInt("morning_news", 2) == 0 ? View.GONE : View.VISIBLE);

        // ---------------- unten: Lauf-Ticker
        marquee = new Marquee(this);
        content.addView(marquee, new LinearLayout.LayoutParams(-1, Style.px(44)));

        setContentView(root);
        tick.run();
        new Thread(new Runnable() { public void run() {
            final Morning.Day d = Morning.load(MorningActivity.this);
            h.post(new Runnable() { public void run() { day = d; fill(); } });
        }}).start();
    }

    LinearLayout.LayoutParams wrap(int top) { LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2); lp.topMargin = top; return lp; }

    TextView head(String s) {
        TextView t = Style.text(this, s, 11, Style.MUTED);
        t.setLetterSpacing(0.25f);
        t.setPadding(0, 0, 0, Style.px(12));
        return t;
    }

    final Runnable tick = new Runnable() { public void run() {
        Date now = new Date();
        clock.setText(new SimpleDateFormat("HH:mm", Locale.GERMANY).format(now));
        String g = Morning.greeting() + (day == null || day.name.isEmpty() ? "" : ", " + day.name);
        if (!g.equals(nameShown)) {
            nameShown = g;
            FrameLayout box = (FrameLayout) clock.getRootView().findViewWithTag("greet");
            if (box != null) { box.removeAllViews(); box.addView(new Style.GradientText(MorningActivity.this, g, 28), new FrameLayout.LayoutParams(-1, -1)); }
        }
        String dt = new SimpleDateFormat("EEEE, d. MMMM yyyy", Locale.GERMANY).format(now);
        if (day != null && !day.holiday.isEmpty()) dt += "\n" + day.holiday;
        date.setText(dt);
        if (System.currentTimeMillis() - lastKey > 15 * 60000L) { finish(); return; }
        h.postDelayed(this, 15000);
    }};

    void fill() {
        tick.run();
        // Wetter
        Weather.Now w = day.weather;
        if (w != null) {
            weatherBox.setVisibility(View.VISIBLE);
            wIcon.set(w.cond);
            wTemp.setText(Double.isNaN(w.temp) ? "" : Weather.deg(w.temp));
            StringBuilder sb = new StringBuilder(Weather.name(w.cond));
            if (!Double.isNaN(w.hi) && !Double.isNaN(w.lo)) sb.append("  ·  ").append(Weather.deg(w.lo)).append(" bis ").append(Weather.deg(w.hi));
            if (w.rain >= 0) sb.append("\nRegenrisiko ").append(w.rain).append(" %").append(w.rain >= 50 ? " – Schirm mitnehmen" : "");
            wLine.setText(sb.toString());
        }
        sun.setText(day.sun);
        // 3-Tage-Vorschau
        foreRow.removeAllViews();
        for (int i = 0; i < day.fore.size(); i++) foreRow.addView(foreCard(day.fore.get(i)), foreLp(i));
        // Tag
        lines.removeAllViews();
        status.setVisibility(day.lines.isEmpty() ? View.VISIBLE : View.GONE);
        status.setText(Style.loadConfig(this) == null ? "Mit Home Assistant verbunden siehst du hier Dienst, Termine, Müll und mehr." : "Heute steht nichts Besonderes an. Genieß den Tag!");
        int max = 9;
        for (Morning.Line l : day.lines) { if (max-- <= 0) break; lines.addView(line(l)); }
        // Nachrichten
        newsList.removeAllViews();
        for (int i = 0; i < day.news.size(); i++) newsList.addView(newsRow(day.news.get(i)));
        if (!day.news.isEmpty()) { rotIdx = 0; showNews(day.news.get(0)); startRotation(); }
        else if (Style.prefs(this).getInt("morning_news", 2) > 0) { newsTitle.setText("Nachrichten gerade nicht erreichbar"); newsImg.setVisibility(View.GONE); }
        // Ticker
        StringBuilder tk = new StringBuilder();
        for (Morning.News n : day.news) { if (tk.length() > 0) tk.append("      •      "); tk.append(n.title); }
        marquee.setText(tk.toString());
        marquee.start();
        // Einblenden
        if (!animated) {
            animated = true;
            View[] cols = { left, mid, right };
            for (int i = 0; i < cols.length; i++) {
                cols[i].setAlpha(0f); cols[i].setTranslationY(Style.px(28));
                cols[i].animate().alpha(1f).translationY(0).setStartDelay(i * 90).setDuration(430).start();
            }
            marquee.setAlpha(0f); marquee.animate().alpha(1f).setStartDelay(320).setDuration(430).start();
        }
    }

    // ---------------- 3-Tage-Wetter
    LinearLayout.LayoutParams foreLp(int i) { LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1f); lp.leftMargin = i == 0 ? 0 : Style.px(8); return lp; }
    View foreCard(final Weather.Fore f) {
        LinearLayout c = new LinearLayout(this) {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            { setWillNotDraw(false); }
            @Override protected void onDraw(Canvas cv) { p.setColor(0x6615141F); cv.drawRoundRect(new RectF(0, 0, getWidth(), getHeight()), 12 * Style.dp, 12 * Style.dp, p); }
        };
        c.setOrientation(LinearLayout.VERTICAL);
        c.setGravity(Gravity.CENTER_HORIZONTAL);
        c.setPadding(Style.px(6), Style.px(9), Style.px(6), Style.px(9));
        TextView lbl = Style.text(this, f.label, 11, 0xFFC9CCE0);
        lbl.setGravity(Gravity.CENTER); c.addView(lbl);
        Weather.Icon ic = new Weather.Icon(this); ic.set(f.cond);
        LinearLayout.LayoutParams il = new LinearLayout.LayoutParams(Style.px(38), Style.px(38)); il.topMargin = Style.px(5); il.bottomMargin = Style.px(5);
        c.addView(ic, il);
        String hv = Double.isNaN(f.hi) ? "" : Weather.deg(f.hi), lv = Double.isNaN(f.lo) ? "" : Weather.deg(f.lo);
        TextView tmp = Style.text(this, hv + (lv.isEmpty() ? "" : " / " + lv), 12, Color.WHITE);
        tmp.setGravity(Gravity.CENTER); c.addView(tmp);
        if (f.rain >= 0) { TextView rn = Style.text(this, "\uD83D\uDCA7 " + f.rain + "%", 10, 0xFF8FB7D8); rn.setGravity(Gravity.CENTER); rn.setPadding(0, Style.px(2), 0, 0); c.addView(rn); }
        return c;
    }

    static int color(int kind) {
        switch (kind) {
            case Morning.WARN: return 0xFFEF4444;
            case Morning.SHIFT: return Style.C1;
            case Morning.CAL: return Style.C3;
            case Morning.BDAY: return 0xFFEC4899;
            case Morning.TRASH: return 0xFF22C55E;
            case Morning.CAR: return Style.C2;
            default: return Style.MUTED;
        }
    }

    // ---------------- Dein Tag mit Icon-Badge
    View line(final Morning.Line l) {
        LinearLayout row = new LinearLayout(this) {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            { setWillNotDraw(false); }
            @Override protected void onDraw(Canvas c) {
                p.setColor(l.kind == Morning.WARN ? 0x33EF4444 : 0x6615141F);
                c.drawRoundRect(new RectF(0, 0, getWidth(), getHeight()), 12 * Style.dp, 12 * Style.dp, p);
            }
        };
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(Style.px(12), Style.px(9), Style.px(14), Style.px(9));
        KindBadge badge = new KindBadge(this, l.kind);
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(Style.px(38), Style.px(38));
        blp.rightMargin = Style.px(13);
        row.addView(badge, blp);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        TextView t = Style.text(this, l.title, 16, Color.WHITE);
        t.setMaxLines(2); t.setEllipsize(TextUtils.TruncateAt.END);
        col.addView(t);
        if (!l.sub.isEmpty()) {
            TextView s = Style.text(this, l.sub, 12, l.kind == Morning.WARN ? 0xFFFCA5A5 : 0xFF9EA2B8);
            s.setMaxLines(1); s.setEllipsize(TextUtils.TruncateAt.END);
            col.addView(s);
        }
        row.addView(col, new LinearLayout.LayoutParams(0, -2, 1f));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.bottomMargin = Style.px(8);
        row.setLayoutParams(lp);
        return row;
    }

    /** Rundes Icon je Tagespunkt (Dienst, Termin, Müll, Auto …). */
    final class KindBadge extends View {
        final int kind;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        KindBadge(android.content.Context c, int k) { super(c); kind = k; }
        @Override protected void onDraw(Canvas c) {
            float w = getWidth(), hh = getHeight(), s = Math.min(w, hh), cx = w / 2f, cy = hh / 2f, r = s * 0.5f;
            p.setStyle(Paint.Style.FILL); p.setColor(color(kind) & 0x33FFFFFF | 0x33000000);
            p.setColor((color(kind) & 0x00FFFFFF) | 0x33000000);
            c.drawRoundRect(new RectF(cx - r, cy - r, cx + r, cy + r), r * 0.42f, r * 0.42f, p);
            int col = color(kind);
            p.setColor(col); p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(s * 0.09f); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
            float u = s * 0.26f;
            if (kind == Morning.SHIFT) {                       // Uhr
                c.drawCircle(cx, cy, u, p);
                c.drawLine(cx, cy, cx, cy - u * 0.55f, p);
                c.drawLine(cx, cy, cx + u * 0.5f, cy, p);
            } else if (kind == Morning.CAL) {                  // Kalender
                c.drawRoundRect(new RectF(cx - u, cy - u * 0.8f, cx + u, cy + u), u * 0.25f, u * 0.25f, p);
                c.drawLine(cx - u, cy - u * 0.25f, cx + u, cy - u * 0.25f, p);
                c.drawLine(cx - u * 0.45f, cy - u * 0.8f, cx - u * 0.45f, cy - u * 1.15f, p);
                c.drawLine(cx + u * 0.45f, cy - u * 0.8f, cx + u * 0.45f, cy - u * 1.15f, p);
            } else if (kind == Morning.BDAY) {                 // Geschenk
                c.drawRect(cx - u, cy - u * 0.2f, cx + u, cy + u, p);
                c.drawLine(cx, cy - u * 0.2f, cx, cy + u, p);
                c.drawLine(cx - u, cy - u * 0.2f, cx + u, cy - u * 0.2f, p);
                c.drawLine(cx, cy - u * 0.2f, cx - u * 0.5f, cy - u * 0.75f, p);
                c.drawLine(cx, cy - u * 0.2f, cx + u * 0.5f, cy - u * 0.75f, p);
            } else if (kind == Morning.TRASH) {                // Tonne
                c.drawLine(cx - u, cy - u * 0.55f, cx + u, cy - u * 0.55f, p);
                c.drawLine(cx - u * 0.7f, cy - u * 0.55f, cx - u * 0.6f, cy + u, p);
                c.drawLine(cx + u * 0.7f, cy - u * 0.55f, cx + u * 0.6f, cy + u, p);
                c.drawLine(cx - u * 0.6f, cy + u, cx + u * 0.6f, cy + u, p);
                c.drawLine(cx - u * 0.3f, cy - u * 0.55f, cx - u * 0.3f, cy - u, p);
                c.drawLine(cx + u * 0.3f, cy - u * 0.55f, cx + u * 0.3f, cy - u, p);
            } else if (kind == Morning.CAR) {                  // Auto
                c.drawRoundRect(new RectF(cx - u, cy - u * 0.1f, cx + u, cy + u * 0.55f), u * 0.3f, u * 0.3f, p);
                Path rf = new Path(); rf.moveTo(cx - u * 0.55f, cy - u * 0.1f); rf.lineTo(cx - u * 0.3f, cy - u * 0.6f); rf.lineTo(cx + u * 0.3f, cy - u * 0.6f); rf.lineTo(cx + u * 0.55f, cy - u * 0.1f);
                c.drawPath(rf, p);
                p.setStyle(Paint.Style.FILL);
                c.drawCircle(cx - u * 0.5f, cy + u * 0.6f, u * 0.22f, p);
                c.drawCircle(cx + u * 0.5f, cy + u * 0.6f, u * 0.22f, p);
            } else {                                           // ! (Warnung/Info)
                c.drawLine(cx, cy - u, cx, cy + u * 0.35f, p);
                p.setStyle(Paint.Style.FILL);
                c.drawCircle(cx, cy + u * 0.8f, s * 0.06f, p);
            }
        }
    }

    // ---------------- Kategorie-Chip
    TextView chip(String text, int col, float sizeSp) {
        TextView c = new TextView(this);
        c.setText(text == null ? "" : text.toUpperCase(Locale.GERMANY));
        c.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        c.setTextColor(Color.WHITE);
        c.setTypeface(Typeface.create(Style.POP, Typeface.BOLD));
        c.setLetterSpacing(0.08f);
        c.setPadding(Style.px(9), Style.px(3), Style.px(9), Style.px(3));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(col == 0 ? Style.MUTED : col);
        bg.setCornerRadius(Style.px(100));
        c.setBackground(bg);
        return c;
    }

    // ---------------- Nachrichten-Listenzeile mit Thumbnail + Chip
    View newsRow(final Morning.News n) {
        final LinearLayout row = new LinearLayout(this) {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            { setWillNotDraw(false); }
            @Override protected void onDraw(Canvas c) {
                if (isFocused() || hasFocus()) { p.setShader(Style.brand(0, getWidth())); c.drawRoundRect(new RectF(0, 0, getWidth(), getHeight()), 10 * Style.dp, 10 * Style.dp, p); }
            }
        };
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(Style.px(8), Style.px(6), Style.px(10), Style.px(6));
        row.setFocusable(true);

        final ImageView th = new ImageView(this);
        th.setScaleType(ImageView.ScaleType.CENTER_CROP);
        th.setBackgroundColor(0x3315141F);
        th.setClipToOutline(true);
        th.setOutlineProvider(new ViewOutlineProvider() { public void getOutline(View v, Outline o) { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), 8 * Style.dp); } });
        LinearLayout.LayoutParams tlp = new LinearLayout.LayoutParams(Style.px(62), Style.px(44));
        tlp.rightMargin = Style.px(10);
        row.addView(th, tlp);
        loadThumb(th, n.img);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        TextView ch = chip(n.cat, n.catColor, 8);
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(-2, -2); clp.bottomMargin = Style.px(3);
        col.addView(ch, clp);
        TextView t = Style.text(this, n.title, 13, 0xFFE6E8F2);
        t.setTypeface(Style.POP);
        t.setMaxLines(2); t.setEllipsize(TextUtils.TruncateAt.END);
        col.addView(t);
        row.addView(col, new LinearLayout.LayoutParams(0, -2, 1f));

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.bottomMargin = Style.px(4);
        row.setLayoutParams(lp);
        row.setOnFocusChangeListener(new View.OnFocusChangeListener() { public void onFocusChange(View v, boolean has) {
            row.invalidate();
            if (has) { rotating = false; showNews(n); }
            else { rotating = true; }
        }});
        return row;
    }

    void loadThumb(final ImageView iv, final String url) {
        iv.setTag(url);
        if (url == null) { iv.setImageDrawable(null); return; }
        Bitmap cached = imgs.get(url);
        if (cached != null) { iv.setImageBitmap(cached); return; }
        iv.setImageDrawable(null);
        new Thread(new Runnable() { public void run() {
            Bitmap b = Emby.fetch(url);
            if (b == null) b = RadioNet.bitmap(url);
            final Bitmap fb = b;
            if (fb != null) h.post(new Runnable() { public void run() {
                imgs.put(url, fb);
                if (url.equals(iv.getTag())) iv.setImageBitmap(fb);
            }});
        }}).start();
    }

    // ---------------- Auto-Rotation der Hero-Meldung
    void startRotation() { h.removeCallbacks(rotRun); h.postDelayed(rotRun, 7000); }
    final Runnable rotRun = new Runnable() { public void run() {
        if (day != null && rotating && day.news.size() > 1) {
            rotIdx = (rotIdx + 1) % day.news.size();
            showNews(day.news.get(rotIdx));
        }
        h.postDelayed(this, 7000);
    }};

    void showNews(final Morning.News n) {
        if (n.cat != null && !n.cat.isEmpty()) {
            newsChip.setText(n.cat.toUpperCase(Locale.GERMANY));
            newsChip.setTextColor(Color.WHITE);
            newsChip.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
            newsChip.setTypeface(Typeface.create(Style.POP, Typeface.BOLD));
            newsChip.setLetterSpacing(0.08f);
            newsChip.setPadding(Style.px(10), Style.px(3), Style.px(10), Style.px(3));
            GradientDrawable bg = new GradientDrawable(); bg.setColor(n.catColor == 0 ? Style.MUTED : n.catColor); bg.setCornerRadius(Style.px(100));
            newsChip.setBackground(bg);
            newsChip.setVisibility(View.VISIBLE);
        } else newsChip.setVisibility(View.GONE);
        newsTitle.setText(n.title);
        newsDesc.setText(n.desc);
        newsImg.setVisibility(View.VISIBLE);
        if (n.img == null) { newsImg.setImageDrawable(null); return; }
        Bitmap cached = imgs.get(n.img);
        newsImg.setImageBitmap(cached);
        if (cached != null) return;
        new Thread(new Runnable() { public void run() {
            Bitmap b = Emby.fetch(n.img);
            if (b == null) b = RadioNet.bitmap(n.img);
            final Bitmap fb = b;
            if (fb != null) h.post(new Runnable() { public void run() {
                imgs.put(n.img, fb);
                if (n.title.contentEquals(newsTitle.getText())) newsImg.setImageBitmap(fb);
            }});
        }}).start();
    }

    // ---------------- Lauf-Ticker unten
    final class Marquee extends View {
        final TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        final Paint bar = new Paint(Paint.ANTI_ALIAS_FLAG);
        String txt = ""; float off = Float.NaN, tw;
        final Runnable step = new Runnable() { public void run() {
            off -= Style.dp * 1.5f;
            if (tw > 0 && off < -tw) off = getWidth();
            invalidate();
            h.postDelayed(this, 16);
        }};
        Marquee(android.content.Context c) {
            super(c);
            tp.setColor(0xFFE6E8F2); tp.setTextSize(Style.px(13)); tp.setTypeface(Style.POP);
        }
        void setText(String s) { txt = s == null ? "" : s; tw = tp.measureText(txt); off = getWidth(); }
        void start() { h.removeCallbacks(step); if (!txt.isEmpty()) h.post(step); }
        void stop() { h.removeCallbacks(step); }
        @Override protected void onDraw(Canvas c) {
            bar.setColor(0x55000000);
            c.drawRect(0, 0, getWidth(), getHeight(), bar);
            bar.setShader(Style.brand(0, getWidth())); bar.setAlpha(230);
            c.drawRect(0, 0, getWidth(), Style.dp * 2, bar); bar.setShader(null); bar.setAlpha(255);
            if (txt.isEmpty()) return;
            if (Float.isNaN(off)) off = getWidth();
            float y = getHeight() / 2f - (tp.descent() + tp.ascent()) / 2f;
            c.drawText(txt, off, y, tp);
            float gap = Style.px(70);
            if (tw > 0 && off + tw + gap < getWidth()) c.drawText(txt, off + tw + gap, y, tp);
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        lastKey = System.currentTimeMillis();
        return super.dispatchKeyEvent(e);
    }

    @Override protected void onResume() { super.onResume(); overlay.start(); if (marquee != null) marquee.start(); }
    @Override protected void onPause() { super.onPause(); overlay.stop(); if (marquee != null) marquee.stop(); }
    @Override protected void onDestroy() { super.onDestroy(); h.removeCallbacksAndMessages(null); }
}
