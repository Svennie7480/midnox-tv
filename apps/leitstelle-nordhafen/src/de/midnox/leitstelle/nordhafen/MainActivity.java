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
import android.media.MediaPlayer;
import android.media.audiofx.Equalizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.speech.tts.UtteranceProgressListener;
import java.io.File;
import java.util.Locale;
import java.util.Set;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;

/** An offline app with only bundled resources and a narrow native bridge. */
public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net",HOME="https://"+HOST+"/assets/index.html";
    private WebView web;
    private TextToSpeech tts; private volatile boolean germanReady=false;
    private MediaPlayer radioPlayer; private Equalizer radioEQ;
    private File radioFile; private int radioId=-1;
    private void initSpeech(){
        try{tts=new TextToSpeech(this,new TextToSpeech.OnInitListener(){@Override public void onInit(int status){
            if(status!=TextToSpeech.SUCCESS||tts==null)return;
            try{
                Set<Voice> voices=tts.getVoices();Voice best=null;
                if(voices!=null)for(Voice v:voices)if("de".equals(v.getLocale().getLanguage())&&!v.isNetworkConnectionRequired()&&(best==null||v.getQuality()>best.getQuality()))best=v;
                if(best==null||tts.setVoice(best)!=TextToSpeech.SUCCESS)return;
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                    @Override public void onStart(String id){}
                    @Override public void onDone(String id){runOnUiThread(new Runnable(){@Override public void run(){playRadio(id);}});}
                    @Override public void onError(String id){runOnUiThread(new Runnable(){@Override public void run(){if(id.equals(String.valueOf(radioId)))radioFinish("fallback");}});}
                    @Override public void onError(String id,int code){onError(id);}
                });
                germanReady=true;
            }catch(Exception e){germanReady=false;}
        }});}catch(Exception e){germanReady=false;}
    }
    private void stopRadio(){
        radioId=-1;
        if(tts!=null)try{tts.stop();}catch(Exception ignored){}
        if(radioEQ!=null){try{radioEQ.release();}catch(Exception ignored){}radioEQ=null;}
        if(radioPlayer!=null){try{radioPlayer.release();}catch(Exception ignored){}radioPlayer=null;}
        if(radioFile!=null){radioFile.delete();radioFile=null;}
    }
    private void radioFinish(String result){int id=radioId;stopRadio();if(web!=null&&id>=0)web.evaluateJavascript("window.NordhafenSpeechResult&&window.NordhafenSpeechResult("+id+",'"+result+"')",null);}
    private void playRadio(String id){
        if(!id.equals(String.valueOf(radioId))||radioFile==null)return;
        try{
            radioPlayer=new MediaPlayer();radioPlayer.setDataSource(radioFile.getAbsolutePath());radioPlayer.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_GAME).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build());
            radioPlayer.setOnCompletionListener(new MediaPlayer.OnCompletionListener(){@Override public void onCompletion(MediaPlayer mp){radioFinish("done");}});radioPlayer.setOnErrorListener(new MediaPlayer.OnErrorListener(){@Override public boolean onError(MediaPlayer mp,int what,int extra){radioFinish("fallback");return true;}});
            radioPlayer.prepare();
            try{radioEQ=new Equalizer(0,radioPlayer.getAudioSessionId());short[] range=radioEQ.getBandLevelRange();for(short i=0;i<radioEQ.getNumberOfBands();i++){int hz=radioEQ.getCenterFreq(i)/1000;int gain=hz<350||hz>3400?-1500:hz>800&&hz<2500?300:-100;radioEQ.setBandLevel(i,(short)Math.min(range[1],Math.max(range[0],gain)));}radioEQ.setEnabled(true);}catch(Exception ignored){}
            radioPlayer.setVolume(.92f,.92f);radioPlayer.start();
        }catch(Exception e){radioFinish("fallback");}
    }
    private void synthesizeRadio(int id,String speaker,String text){
        stopRadio();radioId=id;
        if(!germanReady||tts==null){radioFinish("fallback");return;}
        try{
            radioFile=File.createTempFile("funk-", ".wav",getCacheDir());
            tts.setPitch(speaker.equals("Verkehrsmeister")?.86f:speaker.equals("Leitstelle")?1.12f:1.0f);
            tts.setSpeechRate(speaker.equals("Verkehrsmeister")?.94f:1.04f);
            if(tts.synthesizeToFile(text,new Bundle(),radioFile,String.valueOf(id))!=TextToSpeech.SUCCESS)radioFinish("fallback");
        }catch(Exception e){radioFinish("fallback");}
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);initSpeech();
        FrameLayout root=new FrameLayout(this);root.setBackgroundColor(Color.rgb(8,19,30));
        if(Build.VERSION.SDK_INT>=30){getWindow().setDecorFitsSystemWindows(false);root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){@Override public WindowInsets onApplyWindowInsets(View v, WindowInsets insets){Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;}});}
        web=new WebView(this);web.setBackgroundColor(Color.rgb(8,19,30));web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,String url){return !HOME.equals(url);}
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !HOME.equals(r.getUrl().toString());}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,String url){return serve(Uri.parse(url),null);}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return serve(r.getUrl(),r.getRequestHeaders().get("Range"));}
        });
        web.setWebChromeClient(new WebChromeClient());web.addJavascriptInterface(new Bridge(),"AndroidLeitstelle");root.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(root);root.requestApplyInsets();web.loadUrl(HOME);
    }
    private WebResourceResponse serve(Uri u,String range){
        String path=u.getPath(),mime=null;
        if(!"https".equals(u.getScheme())||!HOST.equals(u.getHost())||u.getPort()!=-1||u.getQuery()!=null||u.getFragment()!=null)return denied();
        if("/assets/index.html".equals(path))mime="text/html";else if("/assets/style.css".equals(path))mime="text/css";else if("/assets/app.js".equals(path)||"/assets/engine.js".equals(path)||"/assets/radio.js".equals(path))mime="application/javascript";else if(path!=null&&path.matches("/assets/audio/[a-z_]+\\.ogg"))mime="audio/ogg";
        if(mime==null)return denied();
        try {Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");headers.put("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");if(mime.equals("audio/ogg")){
            java.io.InputStream in=getAssets().open(path.substring(8));java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[8192];int count;while((count=in.read(buffer))!=-1)bytes.write(buffer,0,count);in.close();byte[] data=bytes.toByteArray();int start=0,end=data.length-1,code=200;
            if(range!=null&&range.matches("bytes=[0-9]+-[0-9]*")){String[] parts=range.substring(6).split("-",-1);start=Integer.parseInt(parts[0]);if(!parts[1].isEmpty())end=Math.min(end,Integer.parseInt(parts[1]));if(start<0||start>end)return denied();code=206;headers.put("Content-Range","bytes "+start+"-"+end+"/"+data.length);}
            headers.put("Accept-Ranges","bytes");headers.put("Content-Length",String.valueOf(end-start+1));return new WebResourceResponse(mime,null,code,code==206?"Partial Content":"OK",headers,new ByteArrayInputStream(data,start,end-start+1));
        }
        return new WebResourceResponse(mime,"UTF-8",200,"OK",headers,getAssets().open(path.substring(8)));}catch(Exception e){return denied();}
    }
    private static WebResourceResponse denied(){return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));}
    public final class Bridge{
        @JavascriptInterface public boolean speak(int id,String speaker,String text){if(!germanReady||id<0||speaker==null||text==null||text.length()>350)return false;runOnUiThread(new Runnable(){@Override public void run(){synthesizeRadio(id,speaker,text);}});return true;}
        @JavascriptInterface public void stopSpeech(){runOnUiThread(new Runnable(){@Override public void run(){stopRadio();}});}
        @JavascriptInterface public boolean isTv(){UiModeManager ui=(UiModeManager)getSystemService(Context.UI_MODE_SERVICE);return ui!=null&&ui.getCurrentModeType()==Configuration.UI_MODE_TYPE_TELEVISION||getPackageManager().hasSystemFeature("android.software.leanback");}
        @JavascriptInterface public void exit(){runOnUiThread(new Runnable(){@Override public void run(){finish();}});}
    }
    @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("window.AndroidLeitstelleBack&&window.AndroidLeitstelleBack()",null);else super.onBackPressed();}
    @Override protected void onPause(){stopRadio();if(web!=null){web.evaluateJavascript("window.AndroidLeitstellePause&&window.AndroidLeitstellePause()",null);web.onPause();}super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){stopRadio();if(tts!=null){tts.shutdown();tts=null;}if(web!=null){web.removeJavascriptInterface("AndroidLeitstelle");web.destroy();web=null;}super.onDestroy();}
}
