package de.midnox.radio;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.*;

/** Liste der gemerkten Titel mit Links zu Spotify / YouTube. */
public class TracksActivity extends Activity {
    LinearLayout col, box;
    TextView count;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        U.init(this);
        if (U.tv) {
            setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        } else if (Build.VERSION.SDK_INT >= 21) { getWindow().setStatusBarColor(U.BG); getWindow().setNavigationBarColor(U.BG); }
        FrameLayout root = new FrameLayout(this);
        Ui.Bg bg = new Ui.Bg(); bg.tint = U.C1; root.setBackground(bg);
        ScrollView sv = new ScrollView(this); sv.setVerticalScrollBarEnabled(false); sv.setFillViewport(true);
        col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL);
        int side = U.tv ? 70 : 18;
        col.setPadding(U.px(side), U.px(U.tv ? 34 : 18), U.px(side), U.px(30));
        sv.addView(col, new FrameLayout.LayoutParams(-1, -2));
        root.addView(sv, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout head = new LinearLayout(this); head.setGravity(Gravity.CENTER_VERTICAL);
        col.addView(head, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout titles = new LinearLayout(this); titles.setOrientation(LinearLayout.VERTICAL);
        head.addView(titles, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView k = U.text(this, "TITEL MERKEN", 11, U.MUTED); k.setLetterSpacing(0.22f); titles.addView(k);
        TextView t = U.text(this, "Gemerkte Titel", U.tv ? 32 : 26, 0xFFFFFFFF);
        t.setTypeface(Typeface.create("sans-serif", Typeface.BOLD)); t.setPadding(0, U.px(4), 0, 0); titles.addView(t);
        count = U.text(this, "", 12, U.MUTED); titles.addView(count);
        Ui.Pill share = new Ui.Pill(this, "↗  Liste teilen", new Runnable() { public void run() { shareAll(); } });
        head.addView(share, new LinearLayout.LayoutParams(-2, -2));
        box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams bl = new LinearLayout.LayoutParams(-1, -2); bl.topMargin = U.px(16);
        col.addView(box, bl);
        setContentView(root);
        if (U.tv) share.requestFocus();
    }

    @Override protected void onResume() { super.onResume(); show(); }

    void show() {
        box.removeAllViews();
        final List<Tracks.T> l = Tracks.list(this);
        count.setText(l.size() + (l.size() == 1 ? " Titel" : " Titel") + " · im Auto: Lesezeichen-Taste in der Wiedergabe oder sagen „Titel merken“");
        if (l.isEmpty()) { TextView m = U.text(this, "Noch nichts gemerkt. Im Auto beim Hören auf das Lesezeichen tippen, dann landet der Titel hier.", 15, U.MUTED); m.setPadding(U.px(4), U.px(14), U.px(4), 0); box.addView(m); return; }
        SimpleDateFormat f = new SimpleDateFormat("dd.MM. HH:mm", Locale.GERMANY);
        for (final Tracks.T x : l) {
            LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL);
            c.setPadding(U.px(16), U.px(12), U.px(16), U.px(12));
            GradientDrawable g = new GradientDrawable(); g.setColor(0x22FFFFFF); g.setCornerRadius(U.px(14)); c.setBackground(g);
            c.setFocusable(true); c.setClickable(true);
            TextView a = U.text(this, x.title, 16, 0xFFFFFFFF); a.setTypeface(Typeface.create("sans-serif", Typeface.BOLD)); c.addView(a);
            TextView b2 = U.text(this, (x.artist.isEmpty() ? "" : x.artist + " · ") + x.station + " · " + f.format(new Date(x.at)), 13, U.MUTED); b2.setPadding(0, U.px(3), 0, 0); c.addView(b2);
            c.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { menu(x); } });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.bottomMargin = U.px(8); c.setLayoutParams(lp);
            box.addView(c);
        }
    }

    void open(String url) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { Toast.makeText(this, "Kein passendes Programm gefunden", Toast.LENGTH_SHORT).show(); } }
    String enc(String s) { try { return URLEncoder.encode(s, "UTF-8"); } catch (Exception e) { return s; } }

    void menu(final Tracks.T x) {
        new AlertDialog.Builder(this).setTitle(x.title).setItems(new String[]{"In Spotify suchen", "Auf YouTube suchen", "Teilen", "Aus der Liste löschen"}, new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int i) {
            if (i == 0) open("https://open.spotify.com/search/" + enc(x.q()).replace("+", "%20"));
            else if (i == 1) open("https://www.youtube.com/results?search_query=" + enc(x.q()));
            else if (i == 2) send(x.q());
            else { Tracks.remove(TracksActivity.this, x); show(); }
        }}).setNegativeButton("Zurück", null).show();
    }

    void send(String text) { Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text); try { startActivity(Intent.createChooser(i, "Teilen")); } catch (Exception ignored) {} }
    void shareAll() { StringBuilder s = new StringBuilder("Meine gemerkten Titel (midnox Radio):\n"); for (Tracks.T x : Tracks.list(this)) s.append("• ").append(x.q()).append('\n'); send(s.toString()); }
}
