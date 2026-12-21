package de.midnox.pilot;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.net.ssl.HttpsURLConnection;

/** Read-only WebComm session, adapted from the owner's perdis-ha-integration.
 * TLS validation is left to Android. Cookies and credentials never leave this session.
 * Only one user-selected HTTPS origin, login POST and roster GETs are permitted. */
public final class PerdisSession {
    private static final int MAX_BYTES = 2 * 1024 * 1024;
    private final URI base;
    private final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ORIGINAL_SERVER);
    private String username, password;
    private URI loginUrl;
    private boolean loggedIn;
    /** Controlled messages: never includes credentials, response body or redirect URL. */
    public static final class AccessFailure extends SecurityException {
        public AccessFailure(String message){super(message);}
    }
    public static final class Page {
        public final URI uri;
        public final String html;
        Page(URI uri, String html) { this.uri=uri; this.html=html; }
    }
    public PerdisSession(String address, String user, String pass) throws Exception {
        base=validateBase(address);
        if(user==null||user.trim().isEmpty()||user.length()>160||pass==null||pass.isEmpty()||pass.length()>512)
            throw new IllegalArgumentException("Bitte eigene Mitarbeiternummer und Passwort eingeben.");
        username=user.trim(); password=pass;
    }
    public static URI validateBase(String address) throws Exception {
        URI u=new URI(address==null?"":address.trim());
        if(!"https".equalsIgnoreCase(u.getScheme())||u.getHost()==null||u.getUserInfo()!=null||u.getRawQuery()!=null||u.getRawFragment()!=null||u.getPort()==0||u.getPort()>65535)
            throw new IllegalArgumentException("Bitte eine vollständige HTTPS-Adresse des eigenen WebComm-Portals eingeben.");
        String p=u.getRawPath(); if(p==null||p.isEmpty()||p.equals("/"))p="/WebComm";
        p=p.replaceAll("/+$","");
        if(!p.matches("(/[A-Za-z0-9_-]+)+"))throw new IllegalArgumentException("Bitte die WebComm-Basisadresse ohne Dateiname oder Parameter eingeben.");
        return new URI("https",null,u.getHost(),u.getPort(),p,null,null);
    }
    private static int port(URI u){return u.getPort()==-1?443:u.getPort();}
    public static boolean sameOrigin(URI base,URI candidate){return candidate!=null&&"https".equalsIgnoreCase(candidate.getScheme())&&candidate.getHost()!=null&&candidate.getUserInfo()==null&&candidate.getHost().equalsIgnoreCase(base.getHost())&&port(candidate)==port(base);}
    private boolean isRoster(URI uri){return uri.getPath()!=null&&uri.getPath().toLowerCase(java.util.Locale.ROOT).endsWith("/roster.aspx");}
    private URI roster(){return URI.create(base.toString()+"/roster.aspx");}
    public Page begin() throws Exception {Page p=request(roster(),null,null);loginUrl=p.uri;return p;}
    public Page login(Map<String,String> hidden,String userField,String passField,String buttonField,String buttonValue) throws Exception {
        if(loginUrl==null||username==null||password==null||loggedIn)throw new IllegalStateException("Bitte neue Anmeldung starten.");
        if(!validField(userField)||!validField(passField)||!validField(buttonField)||userField.equals(passField)||buttonField.equals(userField)||buttonField.equals(passField))throw new IllegalArgumentException("Anmeldeformular nicht erkannt.");
        Map<String,String> data=new LinkedHashMap<>();
        for(Map.Entry<String,String> f:hidden.entrySet())if(validField(f.getKey()))data.put(f.getKey(),f.getValue());
        data.put(userField,username);data.put(passField,password);data.put(buttonField,buttonValue==null?"Anmelden":buttonValue);
        byte[] payload=null;try{payload=form(data);Page p=request(loginUrl,payload,loginUrl);
            // Same activation step as the owner's Home Assistant integration.
            if(!isRoster(p.uri)&&!PerdisSnapshot.isLogin(p.html)){p=request(roster(),null,p.uri);}
            loggedIn=true;return p;}finally{if(payload!=null)java.util.Arrays.fill(payload,(byte)0);username=null;password=null;data.clear();}
    }
    private static boolean validField(String s){return s!=null&&s.length()<=300&&s.matches("[A-Za-z0-9_$:.\\-]+") ;}
    static byte[] form(Map<String,String> map) throws Exception {
        StringBuilder out=new StringBuilder();
        for(Map.Entry<String,String> f:map.entrySet()){if(out.length()>0)out.append('&');out.append(URLEncoder.encode(f.getKey(),"UTF-8")).append('=').append(URLEncoder.encode(f.getValue()==null?"":f.getValue(),"UTF-8"));}
        byte[] result=out.toString().getBytes(StandardCharsets.UTF_8);if(result.length>MAX_BYTES)throw new IllegalArgumentException("Anmeldeformular ist zu groß.");return result;
    }
    public Page month(String month) throws Exception {
        if(!loggedIn)throw new IllegalStateException("Bitte zuerst anmelden.");
        if(month==null||!month.matches("(19[0-9]{2}|20[0-9]{2}|21[0-9]{2}|2200)-(0[1-9]|1[0-2])"))throw new IllegalArgumentException("Ungültiger Planmonat.");
        return request(URI.create(roster().toString()+"?"+month+"-01"),null,roster());
    }
    public void close(){username=null;password=null;loginUrl=null;loggedIn=false;cookies.getCookieStore().removeAll();}
    private Page request(URI url,byte[] body,URI referer) throws Exception {
        long deadline=System.nanoTime()+java.util.concurrent.TimeUnit.SECONDS.toNanos(45);
        for(int hops=0;hops<8;hops++){
            long left=java.util.concurrent.TimeUnit.NANOSECONDS.toMillis(deadline-System.nanoTime());if(left<=0)throw new java.net.SocketTimeoutException("Zeitüberschreitung beim Portal.");
            if(!sameOrigin(base,url))throw new AccessFailure("WebComm leitet auf einen anderen Server oder unsicheres HTTP um. Weiterleitung blockiert.");
            HttpsURLConnection c=(HttpsURLConnection)url.toURL().openConnection();
            try{
                c.setInstanceFollowRedirects(false);c.setConnectTimeout((int)Math.min(12000,left));c.setReadTimeout((int)Math.min(18000,left));
                c.setUseCaches(false);c.setRequestProperty("Cache-Control","no-cache, no-store, max-age=0");c.setRequestProperty("Pragma","no-cache");c.setRequestProperty("User-Agent","Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
                c.setRequestProperty("Accept","text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");c.setRequestProperty("Accept-Language","de-DE,de;q=0.9");
                if(referer!=null&&sameOrigin(base,referer))c.setRequestProperty("Referer",referer.toString());
                for(Map.Entry<String,List<String>> h:cookies.get(url,Collections.<String,List<String>>emptyMap()).entrySet()){
                    StringBuilder header=new StringBuilder();for(String val:h.getValue()){if(header.length()>0)header.append("; ");header.append(val);}if(header.length()>0)c.setRequestProperty(h.getKey(),header.toString());
                }
                if(body!=null){c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/x-www-form-urlencoded; charset=UTF-8");c.setFixedLengthStreamingMode(body.length);try(OutputStream out=c.getOutputStream()){out.write(body);}}
                int status=c.getResponseCode();cookies.put(url,c.getHeaderFields());
                if(status==301||status==302||status==303||status==307||status==308){String next=c.getHeaderField("Location");if(next==null||next.length()>4096)throw new IllegalStateException("Ungültige Weiterleitung des Portals.");URI target=url.resolve(next);if(!sameOrigin(base,target))throw new AccessFailure("WebComm leitet auf einen anderen Server oder unsicheres HTTP um. Weiterleitung blockiert.");referer=url;url=target;if(status==301||status==302||status==303)body=null;continue;}
                if(status==401)throw new AccessFailure("WebComm verweigert den Zugang (HTTP 401). Mitarbeiterkennung und Passwort prüfen.");
                if(status==403)throw new AccessFailure("WebComm blockiert die Anfrage (HTTP 403). Portalzugang bzw. Netz prüfen.");
                if(status!=200)throw new IllegalStateException("Das Portal meldet HTTP "+status+".");
                String type=c.getContentType();if(type!=null&&!type.toLowerCase(java.util.Locale.ROOT).contains("html"))throw new IllegalStateException("Das Portal hat keine HTML-Dienstplanseite geliefert.");
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){byte[] chunk=new byte[8192];int count;while((count=in.read(chunk))!=-1){if(System.nanoTime()>deadline)throw new java.net.SocketTimeoutException("Zeitüberschreitung beim Portal.");if(bytes.size()+count>MAX_BYTES)throw new IllegalStateException("Portalseite ist zu groß.");bytes.write(chunk,0,count);}}
                Charset charset=StandardCharsets.UTF_8;if(type!=null){java.util.regex.Matcher m=java.util.regex.Pattern.compile("charset\\s*=\\s*[\"']?([A-Za-z0-9_-]+)",java.util.regex.Pattern.CASE_INSENSITIVE).matcher(type);if(m.find())try{charset=Charset.forName(m.group(1));}catch(Exception ignored){}}
                return new Page(url,new String(bytes.toByteArray(),charset));
            } finally { c.disconnect(); }
        }
        throw new IllegalStateException("Zu viele Weiterleitungen. Bitte deine WebComm-Adresse prüfen.");
    }
}
