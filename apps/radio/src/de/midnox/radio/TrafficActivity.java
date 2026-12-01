package de.midnox.radio;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.*;

/** Verkehrsmeldungen (Stau, Gefahren, Sperrungen) fuer die gewaehlten Autobahnen. */
public class TrafficActivity extends Activity {
    final Handler h = new Handler(Looper.getMainLooper());
    LinearLayout col, box;
    TextView stand;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        U.init(this);
        if (U.tv) {
            setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        } else if (Build.VERSION.SDK_INT >= 21) { getWindow().setStatusBarColor(U.BG); getWindow().setNavigationBarColor(U.BG); }
        FrameLayout root = new FrameLayout(this);
        Ui.Bg bg = new Ui.Bg(); bg.tint = U.C2; root.setBackground(bg);
        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false); sv.setFillViewport(true);
        col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL);
        int side = U.tv ? 70 : 18;
        col.setPadding(U.px(side), U.px(U.tv ? 34 : 18), U.px(side), U.px(30));
        sv.addView(col, new FrameLayout.LayoutParams(-1, -2));
        root.addView(sv, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout head = new LinearLayout(this); head.setGravity(Gravity.CENTER_VERTICAL);
        col.addView(head, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout titles = new LinearLayout(this); titles.setOrientation(LinearLayout.VERTICAL);
        head.addView(titles, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView k = U.text(this, "VERKEHR · AUTOBAHN GMBH", 11, U.MUTED); k.setLetterSpacing(0.22f); titles.addView(k);
        TextView t = U.text(this, "Stau & Sperrungen", U.tv ? 32 : 26, 0xFFFFFFFF);
        t.setTypeface(Typeface.create("sans-serif", Typeface.BOLD)); t.setPadding(0, U.px(4), 0, 0); titles.addView(t);
        stand = U.text(this, "", 12, U.MUTED); titles.addView(stand);
        Ui.Pill chg = new Ui.Pill(this, "🛣  Strecken", new Runnable() { public void run() { pick(); } });
        head.addView(chg, new LinearLayout.LayoutParams(-2, -2));
        box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams bl = new LinearLayout.LayoutParams(-1, -2); bl.topMargin = U.px(16);
        col.addView(box, bl);
        setContentView(root);
        if (U.tv) chg.requestFocus();
        load();
    }

    TextView msg(String s) { TextView v = U.text(this, s, 15, U.MUTED); v.setPadding(U.px(4), U.px(12), U.px(4), U.px(12)); return v; }

    void load() {
        box.removeAllViews(); box.addView(msg("Lade Verkehrslage …"));
        new Thread(new Runnable() { public void run() {
            final Map<String, List<Traffic.Item>> m = Traffic.all(TrafficActivity.this);
            h.post(new Runnable() { public void run() { if (!isFinishing()) show(m); } });
        }}).start();
    }

    void show(Map<String, List<Traffic.Item>> m) {
        box.removeAllViews();
        stand.setText("Stand " + new java.text.SimpleDateFormat("HH:mm", Locale.GERMANY).format(new Date()) + " · " + Arrays.toString(Traffic.roads(this)).replace("[", "").replace("]", ""));
        if (m.isEmpty()) { box.addView(msg("Keine Strecken gewählt – oben „Strecken“ antippen.")); return; }
        for (Map.Entry<String, List<Traffic.Item>> e : m.entrySet()) {
            TextView rh = U.text(this, e.getKey() + "  ·  " + (e.getValue().isEmpty() ? "frei" : e.getValue().size() + " Meldung" + (e.getValue().size() == 1 ? "" : "en")), 13, e.getValue().isEmpty() ? 0xFF4ADE80 : 0xFFFBBF24);
            rh.setLetterSpacing(0.1f); rh.setTypeface(Typeface.create("sans-serif", Typeface.BOLD)); rh.setPadding(U.px(4), U.px(18), 0, U.px(8));
            box.addView(rh);
            for (Traffic.Item it : e.getValue()) box.addView(card(it));
        }
    }

    View card(Traffic.Item it) {
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(U.px(16), U.px(12), U.px(16), U.px(12));
        GradientDrawable g = new GradientDrawable(); g.setColor(0x22FFFFFF); g.setCornerRadius(U.px(14));
        if (it.blocked || it.closure) g.setStroke(U.px(1), 0x88EF4444);
        c.setBackground(g);
        c.setFocusable(true);
        TextView t = U.text(this, Traffic.sym(it) + "  " + it.title, 15, 0xFFFFFFFF);
        t.setTypeface(Typeface.create("sans-serif", Typeface.BOLD)); c.addView(t);
        if (!it.sub.isEmpty()) { TextView s = U.text(this, it.sub, 14, 0xFFE5E7EB); s.setPadding(0, U.px(3), 0, 0); c.addView(s); }
        if (!it.text.isEmpty()) { TextView s = U.text(this, it.text, 13, U.MUTED); s.setPadding(0, U.px(4), 0, 0); c.addView(s); }
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.bottomMargin = U.px(8);
        c.setLayoutParams(lp);
        return c;
    }

    void pick() {
        Toast.makeText(this, "Lade Liste …", Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() { public void run() {
            final List<String> all = Traffic.roadList();
            h.post(new Runnable() { public void run() {
                final Set<String> sel = new LinkedHashSet<>(Arrays.asList(Traffic.roads(TrafficActivity.this)));
                final String[] names = all.toArray(new String[0]);
                final boolean[] on = new boolean[names.length];
                for (int i = 0; i < names.length; i++) on[i] = sel.contains(names[i]);
                new AlertDialog.Builder(TrafficActivity.this).setTitle("Welche Autobahnen?")
                    .setMultiChoiceItems(names, on, new DialogInterface.OnMultiChoiceClickListener() { public void onClick(DialogInterface d, int i, boolean c) { on[i] = c; } })
                    .setPositiveButton("Übernehmen", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                        List<String> l = new ArrayList<>(); for (int i = 0; i < names.length; i++) if (on[i]) l.add(names[i]);
                        Traffic.setRoads(TrafficActivity.this, l); load();
                    }}).setNegativeButton("Abbrechen", null).show();
            }});
        }}).start();
    }
}
