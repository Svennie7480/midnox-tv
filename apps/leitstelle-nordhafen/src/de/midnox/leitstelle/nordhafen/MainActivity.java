package de.midnox.leitstelle.nordhafen;
import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;

/** An offline app with only bundled resources and a narrow native bridge. */
public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net",HOME="https://"+HOST+"/assets/index.html";
    private WebView web;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        FrameLayout root=new FrameLayout(this);root.setBackgroundColor(Color.rgb(8,19,30));
        if(Build.VERSION.SDK_INT>=30){getWindow().setDecorFitsSystemWindows(false);root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){@Override public WindowInsets onApplyWindowInsets(View v, WindowInsets insets){Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;}});}
        web=new WebView(this);web.setBackgroundColor(Color.rgb(8,19,30));web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,String url){return !HOME.equals(url);}
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !HOME.equals(r.getUrl().toString());}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,String url){return serve(Uri.parse(url));}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return serve(r.getUrl());}
        });
        web.setWebChromeClient(new WebChromeClient());web.addJavascriptInterface(new Bridge(),"AndroidLeitstelle");root.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(root);root.requestApplyInsets();web.loadUrl(HOME);
    }
    private WebResourceResponse serve(Uri u){
        String path=u.getPath(),mime=null;
        if(!"https".equals(u.getScheme())||!HOST.equals(u.getHost())||u.getPort()!=-1||u.getQuery()!=null||u.getFragment()!=null)return denied();
        if("/assets/index.html".equals(path))mime="text/html";else if("/assets/style.css".equals(path))mime="text/css";else if("/assets/app.js".equals(path)||"/assets/engine.js".equals(path))mime="application/javascript";
        if(mime==null)return denied();
        try {Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");headers.put("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");return new WebResourceResponse(mime,"UTF-8",200,"OK",headers,getAssets().open(path.substring(8)));}catch(Exception e){return denied();}
    }
    private static WebResourceResponse denied(){return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));}
    public final class Bridge{
        @JavascriptInterface public boolean isTv(){UiModeManager ui=(UiModeManager)getSystemService(Context.UI_MODE_SERVICE);return ui!=null&&ui.getCurrentModeType()==Configuration.UI_MODE_TYPE_TELEVISION||getPackageManager().hasSystemFeature("android.software.leanback");}
        @JavascriptInterface public void exit(){runOnUiThread(new Runnable(){@Override public void run(){finish();}});}
    }
    @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("window.AndroidLeitstelleBack&&window.AndroidLeitstelleBack()",null);else super.onBackPressed();}
    @Override protected void onPause(){if(web!=null){web.evaluateJavascript("window.AndroidLeitstellePause&&window.AndroidLeitstellePause()",null);web.onPause();}super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("AndroidLeitstelle");web.destroy();web=null;}super.onDestroy();}
}
