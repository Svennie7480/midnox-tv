package de.midnox.nzbtv;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.text.InputType;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** midnox NZB TV: zeigt die laufenden Downloads von midnox NZB gross auf dem Fernseher. Menue-Taste = Server-Adresse. */
public class MainActivity extends Activity {
    static final String DEF = "http://192.168.178.53:8742";
    WebView wv; SharedPreferences sp; boolean dialogOpen;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        de.midnox.common.MidnoxIntro.show(this);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        sp = getSharedPreferences("nzbtv", 0);
        wv = new WebView(this);
        wv.setBackgroundColor(0xFF0B0A14);
        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setSupportZoom(false); s.setBuiltInZoomControls(false);
        wv.setOverScrollMode(View.OVER_SCROLL_NEVER); wv.setVerticalScrollBarEnabled(false);
        wv.addJavascriptInterface(new Bridge(), "Android");
        wv.setWebChromeClient(new WebChromeClient());
        wv.setWebViewClient(new WebViewClient());
        setContentView(wv);
        wv.loadUrl("file:///android_asset/tv.html");
        hideUi();
    }

    String server() { return sp.getString("url", DEF); }

    void hideUi() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideUi(); }
    @Override protected void onResume() { super.onResume(); hideUi(); if (wv != null) { wv.onResume(); wv.evaluateJavascript("window.wake&&wake()", null); } }
    @Override protected void onPause() { super.onPause(); if (wv != null) wv.onPause(); }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if (!dialogOpen && e.getKeyCode() == KeyEvent.KEYCODE_MENU) {
            if (e.getAction() == KeyEvent.ACTION_UP) askUrl();
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    void askUrl() {
        final EditText et = new EditText(this);
        et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        et.setText(server());
        dialogOpen = true;
        new AlertDialog.Builder(this).setTitle("Adresse von midnox NZB").setMessage("z. B. " + DEF).setView(et)
            .setPositiveButton("Speichern", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                String u = et.getText().toString().trim();
                if (!u.startsWith("http")) u = "http://" + u;
                while (u.endsWith("/")) u = u.substring(0, u.length() - 1);
                sp.edit().putString("url", u).apply();
                wv.evaluateJavascript("wake()", null);
            } })
            .setNeutralButton("Standard", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                sp.edit().remove("url").apply(); wv.evaluateJavascript("wake()", null);
            } })
            .setNegativeButton("Abbrechen", null)
            .setOnDismissListener(new DialogInterface.OnDismissListener() { public void onDismiss(DialogInterface d) { dialogOpen = false; hideUi(); } })
            .show();
    }

    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20 || c == 0x2028 || c == 0x2029) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }

    class Bridge {
        @JavascriptInterface public String server() { return MainActivity.this.server(); }
        @JavascriptInterface public void settings() { runOnUiThread(new Runnable() { public void run() { if (!dialogOpen) askUrl(); } }); }
        /** Holt <server>/api/tv im Hintergrund und ruft danach onData(text) bzw. onFail(msg) im Browser auf. */
        @JavascriptInterface public void poll() {
            final String base = MainActivity.this.server();
            new Thread(new Runnable() { public void run() {
                String js;
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(base + "/api/tv").openConnection();
                    c.setConnectTimeout(4000); c.setReadTimeout(6000);
                    int code = c.getResponseCode();
                    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                    ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
                    while (in != null && (n = in.read(buf)) > 0) o.write(buf, 0, n);
                    c.disconnect();
                    String body = o.toString("UTF-8");
                    js = code < 400 ? "onData(" + quote(body) + ")" : "onFail(" + quote("Server antwortet mit Fehler " + code) + ")";
                } catch (Exception e) {
                    js = "onFail(" + quote("Keine Verbindung zu " + base) + ")";
                }
                final String run = js;
                runOnUiThread(new Runnable() { public void run() { if (wv != null) wv.evaluateJavascript(run, null); } });
            } }).start();
        }
    }
}
