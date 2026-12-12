package de.midnox.tinycity;

import android.app.Activity;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.net.Uri;

/** Offline asset-only shell: shares one UI and simulation across Fire TV and tablets. */
public final class GameActivity extends Activity {
    private WebView game;
    private boolean loaded;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        immersive();
        game = new WebView(this);
        game.setBackgroundColor(0xff172d29);
        game.setFocusable(true);
        game.setFocusableInTouchMode(true);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setBlockNetworkLoads(true);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith("file:///android_asset/"); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                return !u.toString().startsWith("file:///android_asset/");
            }
            @Override public void onPageFinished(WebView v, String url) { loaded=true; }
        });
        setContentView(game);
        game.requestFocus();
        game.loadUrl("file:///android_asset/index.html");
    }
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if(focus) immersive(); }
    private void call(String js) { if (game != null && loaded) game.evaluateJavascript(js, null); }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        String k = null;
        switch(e.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_UP:k="ArrowUp";break;
            case KeyEvent.KEYCODE_DPAD_DOWN:k="ArrowDown";break;
            case KeyEvent.KEYCODE_DPAD_LEFT:k="ArrowLeft";break;
            case KeyEvent.KEYCODE_DPAD_RIGHT:k="ArrowRight";break;
            case KeyEvent.KEYCODE_DPAD_CENTER:case KeyEvent.KEYCODE_ENTER:case KeyEvent.KEYCODE_BUTTON_A:k="Enter";break;
            case KeyEvent.KEYCODE_BACK:case KeyEvent.KEYCODE_BUTTON_B:case KeyEvent.KEYCODE_ESCAPE:k="Back";break;
            case KeyEvent.KEYCODE_MENU:case KeyEvent.KEYCODE_BUTTON_START:k="Menu";break;
        }
        if(k!=null && loaded) {
            if(e.getAction()==KeyEvent.ACTION_DOWN && (k.startsWith("Arrow")||e.getRepeatCount()==0))
                call("window.midnoxKey && window.midnoxKey('" + k + "')");
            return true;
        }
        return super.dispatchKeyEvent(e);
    }
    @Override public void onBackPressed() { if(loaded) call("window.midnoxKey && window.midnoxKey('Back')"); else super.onBackPressed(); }
    @Override protected void onPause() { call("window.midnoxPause && window.midnoxPause()"); if(game!=null)game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if(game!=null)game.onResume(); call("window.midnoxResume && window.midnoxResume()"); immersive(); }
    @Override protected void onDestroy() { if(game!=null){game.destroy(); game=null;} super.onDestroy(); }
}
