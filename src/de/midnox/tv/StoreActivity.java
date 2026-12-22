package de.midnox.tv;

import android.app.Activity;
import android.content.Intent;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.*;
import android.text.TextUtils;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;
import java.util.*;

/** midnox Store: Apps fuer den Fire TV mit einem Klick installieren und aktuell halten. */
public class StoreActivity extends Activity {
    final Handler h = new Handler(Looper.getMainLooper());
    List<Store.App> apps = new ArrayList<>();
    LinearLayout grid;
    TextView status, dTitle, dDesc, dHint;
    Theme.Overlay overlay;
    final List<Card> cards = new ArrayList<>();
    Store.App focused;
    // Filter und "Alle aktualisieren"
    String filter = "alle";
    LinearLayout chips;
    final List<Store.App> queue = new ArrayList<>();
    boolean resumed;
    IconView dIcon;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Style.init(this);
        Theme theme = Theme.current(this);
        theme.apply();
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        FrameLayout root = new FrameLayout(this);
        root.setBackground(new Style.Background());
        overlay = new Theme.Overlay(this, theme);
        root.addView(overlay, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout main = new LinearLayout(this);
        main.setOrientation(LinearLayout.VERTICAL);
        main.setPadding(Style.px(56), Style.px(36), Style.px(56), Style.px(24));
        root.addView(main, new FrameLayout.LayoutParams(-1, -1));
        main.addView(new Style.GradientText(this, "midnox Store", 30), new LinearLayout.LayoutParams(-1, Style.px(44)));
        status = Style.text(this, "Lade Katalog …", 14, Style.MUTED);
        main.addView(status);

        // Detail des fokussierten Eintrags: großes Symbol links, Text rechts (Höhe passt sich an, nichts wird abgeschnitten)
        LinearLayout det = new LinearLayout(this);
        det.setOrientation(LinearLayout.HORIZONTAL);
        det.setGravity(Gravity.CENTER_VERTICAL);
        det.setPadding(0, Style.px(12), 0, Style.px(8));
        det.setMinimumHeight(Style.px(104));
        main.addView(det, new LinearLayout.LayoutParams(-1, -2));
        dIcon = new IconView();
        LinearLayout.LayoutParams il = new LinearLayout.LayoutParams(Style.px(72), Style.px(72)); il.rightMargin = Style.px(20);
        det.addView(dIcon, il);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        det.addView(col, new LinearLayout.LayoutParams(0, -2, 1f));
        dTitle = Style.text(this, "", 18, Color.WHITE);
        dTitle.setTypeface(Typeface.create(Style.POP, Typeface.BOLD));
        dTitle.setSingleLine(true); dTitle.setEllipsize(TextUtils.TruncateAt.END);
        col.addView(dTitle);
        dDesc = Style.text(this, "", 13, 0xFFC9CCE0);
        dDesc.setMaxLines(2); dDesc.setEllipsize(TextUtils.TruncateAt.END);
        dDesc.setLineSpacing(0, 1.1f);
        col.addView(dDesc);
        dHint = Style.text(this, "", 11.5f, 0xFF9CA3C7);
        dHint.setSingleLine(true); dHint.setEllipsize(TextUtils.TruncateAt.END);
        dHint.setPadding(0, Style.px(5), 0, Style.px(2));
        col.addView(dHint);

        // Filter-Leiste
        chips = new LinearLayout(this);
        chips.setOrientation(LinearLayout.HORIZONTAL);
        chips.setPadding(Style.px(8), Style.px(4), 0, Style.px(6));
        chips.setClipChildren(false);
        main.addView(chips, new LinearLayout.LayoutParams(-1, -2));

        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        sv.setClipToPadding(false); sv.setClipChildren(false);
        sv.setPadding(0, Style.px(8), 0, Style.px(30));
        main.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1f));
        grid = new LinearLayout(this);
        grid.setOrientation(LinearLayout.VERTICAL);
        grid.setClipChildren(false);
        grid.setPadding(Style.px(14), Style.px(10), Style.px(14), Style.px(10));   // Platz fürs Vergrößern der fokussierten Kachel – sonst wird der Rand links abgeschnitten
        sv.addView(grid);

        setContentView(root);
        reload();
    }

    void reload() {
        new Thread(new Runnable() { public void run() {
            try {
                final List<Store.App> l = Store.load(StoreActivity.this);
                h.post(new Runnable() { public void run() { apps = l; build(); resolveAll(); } });
            } catch (final Exception e) {
                h.post(new Runnable() { public void run() { status.setText("Katalog nicht erreichbar – Internet prüfen"); } });
            }
        }}).start();
    }

    void resolveAll() {
        status.setText("Suche nach neuesten Versionen …");
        new Thread(new Runnable() { public void run() {
            for (final Store.App a : apps) {
                a.resolving = true;
                Store.resolve(a);
                a.resolving = false;
                h.post(new Runnable() { public void run() { refresh(); } });
            }
            h.post(new Runnable() { public void run() { summary(); } });
        }}).start();
    }

    void summary() {
        int upd = 0, inst = 0;
        for (Store.App a : apps) { if (a.hasUpdate()) upd++; if (a.isInstalled()) inst++; }
        status.setText(apps.size() + " Apps  ·  " + inst + " installiert" + (upd > 0 ? "  ·  " + upd + (upd == 1 ? " Update verfügbar" : " Updates verfügbar") : "  ·  alles aktuell"));
        chips();
    }

    int count(String f) { int n = 0; for (Store.App a : apps) if (match(a, f)) n++; return n; }
    boolean match(Store.App a, String f) {
        if (f.equals("inst")) return a.isInstalled();
        if (f.equals("upd")) return a.hasUpdate();
        if (f.equals("news")) return a.news();
        if (f.equals("neu")) return !a.isInstalled();
        if (f.equals("midnox")) return a.id != null && a.id.startsWith("midnox");
        return true;
    }

    void chips() {
        View had = getCurrentFocus(); String hadTag = had != null && had.getParent() == chips ? (String) had.getTag() : null;
        chips.removeAllViews();
        int upd = count("upd");
        int nw = count("news");
        if (nw > 0) chips.addView(chip("news", "✨  Neu & Aktualisiert (" + nw + ")", false), chipLp());
        String[][] defs = { { "alle", "Alle" }, { "midnox", "midnox-Apps" }, { "inst", "Installiert (" + count("inst") + ")" }, { "upd", "Updates (" + upd + ")" }, { "neu", "Noch nicht installiert" } };
        for (String[] d : defs) chips.addView(chip(d[0], d[1], false), chipLp());
        if (upd > 0) chips.addView(chip("all", "⟳  Alle " + upd + " aktualisieren", true), chipLp());
        if (hadTag != null) for (int i = 0; i < chips.getChildCount(); i++) if (hadTag.equals(chips.getChildAt(i).getTag())) chips.getChildAt(i).requestFocus();
    }
    LinearLayout.LayoutParams chipLp() { LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(-2, Style.px(34)); l.rightMargin = Style.px(10); return l; }
    TextView chip(final String id, String label, final boolean action) {
        final TextView t = Style.text(this, label, 12.5f, Color.WHITE);
        t.setTag(id); t.setGravity(Gravity.CENTER); t.setPadding(Style.px(16), 0, Style.px(16), 0);
        t.setFocusable(true); t.setClickable(true);
        final Runnable paint = new Runnable() { public void run() {
            android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable();
            g.setCornerRadius(Style.px(17));
            boolean on = id.equals(filter), f = t.isFocused();
            if (f) { g.setColors(new int[] { Style.C1, Style.C3 }); g.setOrientation(android.graphics.drawable.GradientDrawable.Orientation.LEFT_RIGHT); }
            else g.setColor(action ? 0x55F59E0B : on ? 0x553B5BF0 : 0x3315141F);
            g.setStroke(Style.px(1.5), f ? 0x00000000 : on ? 0xAA7C9CFF : action ? 0xAAF59E0B : 0x33FFFFFF);
            t.setBackground(g); t.setTextColor(f || on || action ? Color.WHITE : 0xFFC9CCE0);
        }};
        paint.run();
        t.setOnFocusChangeListener(new View.OnFocusChangeListener() { public void onFocusChange(View v, boolean has) { paint.run(); } });
        t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            if (action) { updateAll(); return; }
            filter = id; build(false); chips();
        }});
        return t;
    }

    // Alle Updates nacheinander: nach jeder Installation (und Rückkehr vom Installationsdialog) kommt die nächste
    void updateAll() {
        queue.clear();
        for (Store.App a : apps) if (a.hasUpdate() && !a.appstore() && a.apk != null) queue.add(a);
        if (queue.isEmpty()) { Style.toast(this, "Alles aktuell"); return; }
        Style.toast(this, queue.size() == 1 ? "Ein Update wird installiert" : queue.size() + " Updates werden nacheinander installiert");
        next();
    }
    void next() {
        if (queue.isEmpty() || Installer.busy) return;
        for (Store.App a : apps) if (a.busy) return;
        Store.App a = queue.remove(0);
        if (a.hasUpdate()) act(a); else next();
    }

    void build() { build(true); }
    void build(boolean focus) {
        grid.removeAllViews(); cards.clear();
        int cols = 6;
        LinkedHashMap<String, List<Store.App>> groups = new LinkedHashMap<>();
        List<Store.App> src = apps;
        if (filter.equals("news")) { src = new ArrayList<>(apps); Collections.sort(src, new Comparator<Store.App>() { public int compare(Store.App x, Store.App y) {
            if (x.hasUpdate() != y.hasUpdate()) return x.hasUpdate() ? -1 : 1;
            return String.valueOf(y.updated).compareTo(String.valueOf(x.updated)); } }); }
        for (Store.App a : src) { if (!match(a, filter)) continue; if (filter.equals("news")) { String k = a.hasUpdate() ? "Updates für deine Apps" : "Neu & aktualisiert"; if (!groups.containsKey(k)) groups.put(k, new ArrayList<Store.App>()); groups.get(k).add(a); continue; } String k = a.cat.isEmpty() ? "Weitere" : a.cat; if (!groups.containsKey(k)) groups.put(k, new ArrayList<Store.App>()); groups.get(k).add(a); }
        for (Map.Entry<String, List<Store.App>> g : groups.entrySet()) {
        TextView gh = Style.text(this, g.getKey().toUpperCase(Locale.GERMANY), 11, Style.MUTED);
        gh.setLetterSpacing(0.25f);
        gh.setPadding(Style.px(4), Style.px(4), 0, Style.px(10));
        grid.addView(gh);
        LinearLayout row = null;
        List<Store.App> sorted = g.getValue();
        for (int i = 0; i < sorted.size(); i++) {
            if (i % cols == 0) {
                row = new LinearLayout(this);
                row.setClipChildren(false);
                LinearLayout.LayoutParams rl = new LinearLayout.LayoutParams(-1, Style.px(140));
                rl.bottomMargin = Style.px(16);
                grid.addView(row, rl);
            }
            Card c = new Card(sorted.get(i));
            LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(0, -1, 1f);
            cl.rightMargin = Style.px(16);
            row.addView(c, cl);
            cards.add(c);
        }
        if (sorted.size() % cols != 0) for (int i = sorted.size() % cols; i < cols; i++) row.addView(new View(this), new LinearLayout.LayoutParams(0, -1, 1f));
        }
        if (cards.isEmpty()) { TextView e = Style.text(this, filter.equals("upd") ? "Alles aktuell – keine Updates nötig ✓" : "Hier ist gerade nichts", 14, Style.MUTED); e.setPadding(Style.px(6), Style.px(20), 0, 0); grid.addView(e); }
        if (focus && !cards.isEmpty()) cards.get(0).requestFocus();
        chips();
    }

    void refresh() {
        Store.refreshInstalled(this, apps);
        for (Card c : cards) c.invalidate();
        if (focused != null) detail(focused);
    }

    void detail(Store.App a) {
        focused = a;
        if (dIcon != null) { dIcon.a = a; dIcon.invalidate(); }
        dTitle.setText(a.name + (a.cat.isEmpty() ? "" : "   ·   " + a.cat));
        dDesc.setText(a.notes != null && !a.notes.isEmpty() && a.news() ? "✨ Neu" + (a.latest != null ? " in " + a.latest : "") + ":  " + a.notes : a.desc);
        String v = a.isInstalled() ? "Installiert: " + a.installed + (a.latest != null ? "   ·   Neueste: " + a.latest : "") : a.latest != null ? "Neueste Version: " + a.latest : "";
        if (a.appstore()) {
            dHint.setText(a.isInstalled() ? "Installiert: " + a.installed + "      OK: öffnen   \u00b7   OK lang drücken: Optionen" : "OK: im Amazon Appstore öffnen und dort installieren");
            return;
        }
        String act = a.busy ? "" : a.hasUpdate() ? "OK: aktualisieren   ·   OK lang drücken: Optionen" : a.isInstalled() ? "OK: öffnen   ·   OK lang drücken: Optionen (deinstallieren)" : a.apk != null ? "OK: installieren" : "";
        dHint.setText(v + (v.isEmpty() || act.isEmpty() ? "" : "      ") + act + (a.error != null && !a.isInstalled() ? a.error : ""));
    }

    void act(final Store.App a) {
        if (a.busy) return;
        if (a.appstore() && !a.isInstalled()) {   // Amazon Appstore uebernimmt Installation und Updates
            String u = a.amazon != null ? "amzn://apps/android?p=" + a.amazon : "amzn://apps/android?s=" + Uri.encode(a.search);
            try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(u)); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); }
            catch (Exception e) { Style.toast(this, "Amazon Appstore nicht gefunden"); }
            return;
        }
        if (a.isInstalled() && !a.hasUpdate()) {
            Intent li = Style.launchIntent(getPackageManager(), a.pkg);
            if (li != null) Style.start(this, li); else Style.toast(this, a.name + " hat kein Startsymbol");
            return;
        }
        if (a.apk == null) { Style.toast(this, a.resolving ? "Moment, Version wird gesucht …" : a.error != null ? a.error : "Keine APK verfügbar"); return; }
        a.busy = true; a.status = a.isInstalled() ? "Aktualisiere …" : "Lädt …";
        refresh();
        new Thread(new Runnable() { public void run() {
            String msg; boolean ok;
            try { JSONObject r = new JSONObject(Installer.fromUrl(StoreActivity.this, a.apk)); ok = r.optBoolean("ok"); msg = r.optString("msg"); }
            catch (Exception e) { ok = false; msg = "Fehler: " + e.getMessage(); }
            final boolean fok = ok; final String fmsg = msg;
            h.post(new Runnable() { public void run() {
                a.busy = false;
                a.status = fok ? "" : "Fehlgeschlagen";
                if (!fok) Style.toast(StoreActivity.this, fmsg);
                refresh(); summary();
                SetupActivity.changed = true;   // Startseite zeigt die neue App
                if (!queue.isEmpty()) { if (!fok) queue.clear(); else if (resumed) h.postDelayed(new Runnable() { public void run() { next(); } }, 1500); }
            }});
        }}).start();
    }

    void uninstall(final Store.App a) {
        if (!a.isInstalled()) return;
        if (a.pkg.equals(getPackageName()) && getPackageName().equals("de.midnox.tv")) { Style.toast(this, "midnox TV ist dein Startbildschirm und kann sich nicht selbst entfernen"); return; }
        Intent i = new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + a.pkg));
        i.putExtra(Intent.EXTRA_RETURN_RESULT, false);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(i); return; } catch (Exception ignored) {}
        // Fallback: App-Info der Fire-TV-Einstellungen, dort „Deinstallieren“
        try {
            Intent s = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.pkg));
            s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(s);
            Style.toast(this, "Dort „Deinstallieren“ wählen");
        } catch (Exception e) { Style.toast(this, "Deinstallieren nicht möglich"); }
    }

    /** Optionen einer App: OK lang drücken oder Menü-Taste. */
    void options(final Store.App a) {
        if (a.busy) return;
        final android.app.Dialog d = new android.app.Dialog(this, android.R.style.Theme_Translucent_NoTitleBar);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0x99000000);
        LinearLayout card = new LinearLayout(this) {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            { setWillNotDraw(false); }
            @Override protected void onDraw(Canvas c) {
                float dp = Style.dp; RectF r = new RectF(0, 0, getWidth(), getHeight());
                p.setStyle(Paint.Style.FILL); p.setShader(null); p.setColor(0xF2121120);
                c.drawRoundRect(r, 20 * dp, 20 * dp, p);
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(2 * dp); p.setShader(Style.brand(0, getWidth()));
                c.drawRoundRect(new RectF(dp, dp, getWidth() - dp, getHeight() - dp), 20 * dp, 20 * dp, p);
            }
        };
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(Style.px(36), Style.px(28), Style.px(36), Style.px(28));
        card.addView(new Style.GradientText(this, a.name, 26));
        String info = a.isInstalled() ? "Installiert: " + a.installed + (a.latest != null && a.hasUpdate() ? "   ·   Neu: " + a.latest : "") : a.latest != null ? "Neueste Version: " + a.latest : "Noch nicht installiert";
        TextView t = Style.text(this, info, 15, 0xFFE6E8F2);
        t.setPadding(0, Style.px(10), 0, Style.px(a.notes != null && !a.notes.isEmpty() ? 8 : 22));
        card.addView(t);
        if (a.notes != null && !a.notes.isEmpty()) {
            TextView nt = Style.text(this, "Was ist neu" + (a.latest != null ? " in " + a.latest : "") + ":\n" + a.notes, 13.5f, 0xFFC9CCE0);
            nt.setMaxWidth(Style.px(620)); nt.setLineSpacing(0, 1.15f); nt.setPadding(0, 0, 0, Style.px(20));
            card.addView(nt);
        }
        LinearLayout btns = new LinearLayout(this);
        card.addView(btns);
        Pill first = null;
        if (a.isInstalled()) first = option(btns, "Öffnen", d, new Runnable() { public void run() {
            Intent li = Style.launchIntent(getPackageManager(), a.pkg);
            if (li != null) Style.start(StoreActivity.this, li); else Style.toast(StoreActivity.this, a.name + " hat kein Startsymbol"); } });
        if (a.hasUpdate() && !a.appstore()) { Pill u = option(btns, "Aktualisieren", d, new Runnable() { public void run() { act(a); } }); if (first == null) first = u; }
        if (!a.isInstalled() && !a.appstore() && a.apk != null) first = option(btns, "Installieren", d, new Runnable() { public void run() { act(a); } });
        if (a.isInstalled()) { Pill del = option(btns, "Deinstallieren", d, new Runnable() { public void run() { uninstall(a); } }); if (first == null) first = del; }
        Pill close = option(btns, "Abbrechen", d, null);
        if (first == null) first = close;
        root.addView(card, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        d.setContentView(root);
        d.show();
        first.requestFocus();
        card.setAlpha(0f); card.setScaleX(0.96f); card.setScaleY(0.96f);
        card.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(200).start();
    }

    Pill option(LinearLayout row, String s, final android.app.Dialog d, final Runnable r) {
        Pill p = new Pill(this, s, new Runnable() { public void run() { d.dismiss(); if (r != null) r.run(); } });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.rightMargin = Style.px(12);
        row.addView(p, lp);
        return p;
    }

    @Override protected void onResume() { super.onResume(); resumed = true; overlay.start(); if (!apps.isEmpty()) { refresh(); summary(); } if (!queue.isEmpty()) h.postDelayed(new Runnable() { public void run() { next(); } }, 1200); }
    @Override protected void onPause() { super.onPause(); resumed = false; overlay.stop(); }

    /** Großes App-Symbol im Detailbereich. */
    class IconView extends View {
        Store.App a;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        IconView() { super(StoreActivity.this); }
        @Override protected void onDraw(Canvas c) {
            if (a == null) return;
            float w = getWidth(), dp = Style.dp;
            Drawable icon = null;
            if (a.isInstalled()) try { icon = getPackageManager().getApplicationIcon(a.pkg); } catch (Exception ignored) {}
            if (icon != null) { icon.setBounds(0, 0, (int) w, (int) w); icon.draw(c); return; }
            p.setShader(new LinearGradient(0, 0, w, w, Style.C1, Style.C3, Shader.TileMode.CLAMP));
            c.drawRoundRect(new RectF(0, 0, w, w), 18 * dp, 18 * dp, p);
            p.setShader(null); p.setColor(Color.WHITE); p.setTextSize(34 * dp); p.setTextAlign(Paint.Align.CENTER); p.setFakeBoldText(true); p.setTypeface(Style.POP);
            c.drawText(a.name.replace("midnox ", "").substring(0, 1).toUpperCase(Locale.GERMANY), w / 2, w / 2 + 12 * dp, p);
        }
    }

    /** Kachel einer App. */
    class Card extends View {
        final Store.App a;
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG), t = new Paint(Paint.ANTI_ALIAS_FLAG);
        Card(Store.App a) {
            super(StoreActivity.this);
            this.a = a;
            setFocusable(true); setClickable(true);
            setOnClickListener(new OnClickListener() { public void onClick(View v) { act(Card.this.a); } });
            setOnFocusChangeListener(new OnFocusChangeListener() { public void onFocusChange(View v, boolean has) {
                animate().scaleX(has ? 1.07f : 1f).scaleY(has ? 1.07f : 1f).setDuration(130).start();
                if (has) detail(Card.this.a);
                invalidate();
            }});
            setLongClickable(true);
            setOnLongClickListener(new OnLongClickListener() { public boolean onLongClick(View v) { options(Card.this.a); return true; } });
            setOnKeyListener(new OnKeyListener() { public boolean onKey(View v, int code, KeyEvent e) {
                if (code == KeyEvent.KEYCODE_MENU && e.getAction() == KeyEvent.ACTION_UP) { options(Card.this.a); return true; }
                return false;
            }});
            t.setTypeface(Style.POP);
        }

        @Override protected void onDraw(Canvas c) {
            float dp = Style.dp, w = getWidth(), hgt = getHeight();
            RectF r = new RectF(2 * dp, 2 * dp, w - 2 * dp, hgt - 2 * dp);
            p.setShader(null); p.setStyle(Paint.Style.FILL);
            p.setColor(isFocused() ? 0xF21C1A2C : 0xCC15141F);
            c.drawRoundRect(r, 16 * dp, 16 * dp, p);
            if (isFocused()) {
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(2.5f * dp); p.setShader(Style.brand(r.left, r.right));
                c.drawRoundRect(r, 16 * dp, 16 * dp, p);
                p.setStyle(Paint.Style.FILL); p.setShader(null);
            }
            // Symbol: echtes App-Icon wenn installiert, sonst Monogramm im Verlauf
            float is = 54 * dp, ix = w / 2 - is / 2, iy = 18 * dp;
            Drawable icon = null;
            if (a.isInstalled()) try { icon = getPackageManager().getApplicationIcon(a.pkg); } catch (Exception ignored) {}
            if (icon != null) { icon.setBounds((int) ix, (int) iy, (int) (ix + is), (int) (iy + is)); icon.draw(c); }
            else {
                p.setShader(new LinearGradient(ix, iy, ix + is, iy + is, Style.C1, Style.C3, Shader.TileMode.CLAMP));
                c.drawRoundRect(new RectF(ix, iy, ix + is, iy + is), 14 * dp, 14 * dp, p);
                p.setShader(null);
                t.setColor(Color.WHITE); t.setTextSize(26 * dp); t.setTextAlign(Paint.Align.CENTER); t.setFakeBoldText(true);
                c.drawText(a.name.replace("midnox ", "").substring(0, 1).toUpperCase(Locale.GERMANY), w / 2, iy + is / 2 + 9 * dp, t);
                t.setFakeBoldText(false);
            }
            // Name
            t.setColor(Color.WHITE); t.setTextSize(14 * dp); t.setTextAlign(Paint.Align.CENTER);
            c.drawText(TextUtils.ellipsize(a.name, new android.text.TextPaint(t), w - 20 * dp, TextUtils.TruncateAt.END).toString(), w / 2, iy + is + 24 * dp, t);
            // Status-Pille
            String s; int col;
            if (a.busy) { s = a.status; col = Style.C2; }
            else if (a.appstore() && !a.isInstalled()) { s = "Appstore"; col = 0xFFFBBF24; }
            else if (a.hasUpdate()) { s = "Update " + a.latest; col = 0xFFF59E0B; }
            else if (a.isInstalled() && a.fresh()) { s = "Aktuell ✨"; col = 0xFF22C55E; }
            else if (a.isInstalled()) { s = "Installiert ✓"; col = 0xFF22C55E; }
            else if (a.fresh() && a.apk != null && !a.resolving) { s = "Neu ✨"; col = Style.C3; }
            else if (a.resolving || (a.github != null || a.page != null) && a.apk == null && a.error == null) { s = "…"; col = Style.MUTED; }
            else if (a.apk == null) { s = "nicht verfügbar"; col = Style.MUTED; }
            else { s = !a.status.isEmpty() ? a.status : "Installieren"; col = Style.C3; }
            t.setTextSize(11 * dp);
            float tw = t.measureText(s) + 20 * dp, py = hgt - 30 * dp;
            RectF pill = new RectF(w / 2 - tw / 2, py, w / 2 + tw / 2, py + 20 * dp);
            p.setColor((col & 0x00FFFFFF) | 0x33000000);
            c.drawRoundRect(pill, 10 * dp, 10 * dp, p);
            t.setColor(col);
            c.drawText(s, w / 2, py + 14 * dp, t);
        }
    }
}
