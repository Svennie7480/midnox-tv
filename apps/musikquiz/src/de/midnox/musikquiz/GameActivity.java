package de.midnox.musikquiz;

import android.app.Activity;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;

/** midnox Musik-Quiz – Hülle um das HTML5-Spiel (assets/index.html), Fernbedienung wird an JS weitergereicht. */
public class GameActivity extends Activity {
    WebView web;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        de.midnox.common.MidnoxIntro.show(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(true);
        web.setBackgroundColor(0xFF05060F);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        hideBars();
        web.loadUrl("file:///android_asset/index.html");
    }

    void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override protected void onPause() { super.onPause(); push("window.APP_PAUSE&&APP_PAUSE()"); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); web.resumeTimers(); } push("window.APP_RESUME&&APP_RESUME()"); }
    @Override protected void onStop() { super.onStop(); push("window.APP_PAUSE&&APP_PAUSE()"); if (web != null) web.pauseTimers(); }

    void push(final String js) { if (web != null) web.post(new Runnable() { public void run() { if (web != null) web.evaluateJavascript(js, null); } }); }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int kc = e.getKeyCode();
        if (e.getAction() != KeyEvent.ACTION_DOWN) {
            if (kc == KeyEvent.KEYCODE_BACK && e.getAction() == KeyEvent.ACTION_UP) { push("TV.key('back')"); return true; }
            if (e.getAction() == KeyEvent.ACTION_UP) {   // Loslassen melden (für gehaltene Tasten in Actionspielen)
                String u = null;
                switch (kc) {
                    case KeyEvent.KEYCODE_DPAD_UP: u = "up"; break; case KeyEvent.KEYCODE_DPAD_DOWN: u = "down"; break;
                    case KeyEvent.KEYCODE_DPAD_LEFT: u = "left"; break; case KeyEvent.KEYCODE_DPAD_RIGHT: u = "right"; break;
                    case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_NUMPAD_ENTER: case KeyEvent.KEYCODE_BUTTON_A: u = "ok"; break;
                }
                if (u != null) { push("TV.up('" + u + "')"); return true; }
            }
            return super.dispatchKeyEvent(e);
        }
        String k = null;
        switch (kc) {
            case KeyEvent.KEYCODE_DPAD_UP: k = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: k = "down"; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: k = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: k = "right"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: k = "ok"; break;
            case KeyEvent.KEYCODE_BACK: case KeyEvent.KEYCODE_BUTTON_B: return true;
            case KeyEvent.KEYCODE_MENU: case KeyEvent.KEYCODE_BUTTON_START: k = "menu"; break;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case KeyEvent.KEYCODE_MEDIA_PLAY: case KeyEvent.KEYCODE_MEDIA_PAUSE: k = "playpause"; break;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: case KeyEvent.KEYCODE_BUTTON_R1: k = "ff"; break;
            case KeyEvent.KEYCODE_MEDIA_REWIND: case KeyEvent.KEYCODE_BUTTON_L1: k = "rew"; break;
        }
        if (k != null) { push("TV.key('" + k + "'," + (e.getRepeatCount() > 0) + ")"); return true; }
        return super.dispatchKeyEvent(e);
    }

    // Sprachausgabe für den Funk
    android.speech.tts.TextToSpeech tts; boolean ttsOk;
    void say(final String text) {
        runOnUiThread(new Runnable() { public void run() {
            if (tts == null) {
                tts = new android.speech.tts.TextToSpeech(GameActivity.this, new android.speech.tts.TextToSpeech.OnInitListener() { public void onInit(int st) {
                    ttsOk = st == android.speech.tts.TextToSpeech.SUCCESS;
                    if (ttsOk) { tts.setLanguage(java.util.Locale.GERMANY); tts.setSpeechRate(1.08f); tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "f"); }
                } });
                return;
            }
            if (ttsOk) tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "f");
        } });
    }
    @Override protected void onDestroy() {
        if (tts != null) try { tts.shutdown(); } catch (Exception ignored) {}
        if (web != null) try { web.loadUrl("about:blank"); web.destroy(); web = null; } catch (Exception ignored) {}
        super.onDestroy();
    }

    final class Bridge {
        @JavascriptInterface public void exit() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }
        @JavascriptInterface public void say(String t) { GameActivity.this.say(t); }
    }
}
