package de.midnox.werwolf;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.util.Locale;

/** midnox Werwolf: Der Fernseher ist Spielleiter, die Handys zeigen geheime Rollen und Abstimmungen. */
public class WerwolfActivity extends Activity {
    WebView web;
    TextToSpeech tts;
    volatile boolean ttsReady;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        de.midnox.common.MidnoxIntro.show(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        Web.start(this);
        startTts();

        web = new WebView(this);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setBackgroundColor(0xFF06070F);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        // Amazon-Ausgabe: Vollversion per In-App-Kauf (Klasse fehlt in der midnox-Store-Ausgabe -> alles frei)
        try { Class.forName("de.midnox.shop.Shop").getMethod("attach", android.app.Activity.class, WebView.class).invoke(null, this, web); } catch (Throwable ignored) {}
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        hideBars();
        web.loadUrl("http://127.0.0.1:" + Web.port + "/tv");
    }

    /** Erzählerstimme: deutsche Sprachausgabe des Geräts, etwas tiefer und ruhiger als normal. */
    void startTts() {
        try {
            tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() { public void onInit(int st) {
                if (st != TextToSpeech.SUCCESS || tts == null) return;
                int r = tts.setLanguage(Locale.GERMAN);
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) return;
                tts.setPitch(0.82f);
                tts.setSpeechRate(0.9f);
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) { push("TV.spoken&&TV.spoken('" + id + "')"); }
                    @Override public void onError(String id) { push("TV.spoken&&TV.spoken('" + id + "')"); }
                });
                ttsReady = true;
            }});
        } catch (Throwable ignored) {}
    }

    void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override protected void onDestroy() { try { if (tts != null) tts.shutdown(); } catch (Throwable ignored) {} super.onDestroy(); }
    @Override protected void onPause() { super.onPause(); push("TV.pause&&TV.pause()"); }
    @Override protected void onResume() { super.onResume(); push("TV.resume&&TV.resume()"); }

    void push(final String js) { if (web != null) web.post(new Runnable() { public void run() { web.evaluateJavascript(js, null); } }); }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int kc = e.getKeyCode();
        if (e.getAction() != KeyEvent.ACTION_DOWN) {
            if (kc == KeyEvent.KEYCODE_BACK && e.getAction() == KeyEvent.ACTION_UP) { push("TV.key('back')"); return true; }
            return super.dispatchKeyEvent(e);
        }
        String k = null;
        switch (kc) {
            case KeyEvent.KEYCODE_DPAD_UP: k = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: k = "down"; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: k = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: k = "right"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: k = "ok"; break;
            case KeyEvent.KEYCODE_BACK: return true;
            case KeyEvent.KEYCODE_MENU: k = "menu"; break;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case KeyEvent.KEYCODE_MEDIA_PLAY: case KeyEvent.KEYCODE_MEDIA_PAUSE: k = "play"; break;
        }
        if (k != null) { push("TV.key('" + k + "')"); return true; }
        return super.dispatchKeyEvent(e);
    }

    final class Bridge {
        @JavascriptInterface public void log(String m) { android.util.Log.i("werwolf", m); }
        @JavascriptInterface public String ip() { return U.ownIp(); }
        @JavascriptInterface public int port() { return Web.port; }
        @JavascriptInterface public void exit() { finish(); }
        @JavascriptInterface public boolean canSpeak() { return ttsReady; }
        @JavascriptInterface public void say(String text, String id) {
            if (!ttsReady) return;
            try { tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id); } catch (Throwable ignored) {}
        }
        @JavascriptInterface public void hush() { try { if (tts != null) tts.stop(); } catch (Throwable ignored) {} }
        @JavascriptInterface public String store(String k) { return U.prefs(WerwolfActivity.this).getString(k, ""); }
        @JavascriptInterface public void save(String k, String v) { U.prefs(WerwolfActivity.this).edit().putString(k, v).apply(); }
    }
}
