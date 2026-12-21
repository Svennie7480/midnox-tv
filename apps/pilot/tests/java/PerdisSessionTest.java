package de.midnox.pilot;
import com.sun.net.httpserver.HttpsServer;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpExchange;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.*;
import javax.net.ssl.*;

/** Test-only TLS server: tests login cookies and month requests without accessing a real portal. */
public class PerdisSessionTest {
 static void require(boolean condition,String message){if(!condition)throw new AssertionError(message);}
 static void send(HttpExchange e,int status,String html)throws IOException{byte[] b=html.getBytes(StandardCharsets.UTF_8);e.getResponseHeaders().set("Content-Type","text/html; charset=UTF-8");e.sendResponseHeaders(status,b.length);e.getResponseBody().write(b);e.close();}
 static void redirect(HttpExchange e,String dest)throws IOException{e.getResponseHeaders().set("Location",dest);e.sendResponseHeaders(302,-1);e.close();}
 public static void main(String[] args)throws Exception{
  char[] secret="test-only-password".toCharArray();KeyStore store=KeyStore.getInstance("PKCS12");try(InputStream in=new FileInputStream(args[0])){store.load(in,secret);}KeyManagerFactory km=KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());km.init(store,secret);TrustManagerFactory tm=TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());tm.init(store);SSLContext ssl=SSLContext.getInstance("TLS");ssl.init(km.getKeyManagers(),tm.getTrustManagers(),null);
  HttpsURLConnection.setDefaultSSLSocketFactory(ssl.getSocketFactory());HttpsServer server=HttpsServer.create(new InetSocketAddress("127.0.0.1",0),0);server.setHttpsConfigurator(new HttpsConfigurator(ssl));
  server.createContext("/WebComm/roster.aspx",e->{String cookie=String.join("; ", e.getRequestHeaders().getOrDefault("Cookie",Collections.emptyList()));if(cookie==null||!cookie.contains("authed=1")){redirect(e,"/WebComm/login.aspx");return;}if(!e.getRequestHeaders().getFirst("User-Agent").contains("Chrome/120")){send(e,403,"invalid browser");return;}send(e,200,"<html>month:"+e.getRequestURI().getQuery()+"</html>");});
  server.createContext("/WebComm/login.aspx",e->{if(e.getRequestMethod().equals("GET")){e.getResponseHeaders().add("Set-Cookie","challenge=1; Path=/WebComm; Secure; HttpOnly");send(e,200,"<form>login</form>");return;}String form=new String(e.getRequestBody().readAllBytes(),StandardCharsets.UTF_8);String cookie=e.getRequestHeaders().getFirst("Cookie");if(cookie==null||!cookie.contains("challenge=1")||!form.contains("__VIEWSTATE=x%26y")||!form.contains("u=test-person")||!form.contains("p=p%26%2B%C3%A4")||!form.contains("button=Anmelden")){send(e,403,"invalid");return;}e.getResponseHeaders().add("Set-Cookie","authed=1; Path=/WebComm; Secure; HttpOnly");redirect(e,"/WebComm/default.aspx");});
  server.createContext("/WebComm/default.aspx",e->send(e,200,"<html>logged in</html>"));
  server.createContext("/Blocked/roster.aspx",e->send(e,403,"blocked"));
  server.createContext("/Other/roster.aspx",e->redirect(e,"https://example.invalid/forbidden"));server.start();String base="https://localhost:"+server.getAddress().getPort();
  try{PerdisSession s=new PerdisSession(base+"/WebComm/","test-person","p&+ä");require(s.begin().html.contains("login"),"redirect to login");Map<String,String> hidden=new HashMap<>();hidden.put("__VIEWSTATE","x&y");require(s.login(hidden,"u","p","button","Anmelden").html.contains("month:"),"login cookie");require(s.month("2025-01").html.contains("2025-01-01"),"historic month query");s.close();PerdisSession other=new PerdisSession(base+"/WebComm","other-user","other-password");require(other.begin().html.contains("login"),"new user does not reuse cookies");other.close();try{new PerdisSession(base+"/Other","user","pass").begin();throw new AssertionError("cross-origin redirect followed");}catch(SecurityException expected){}try{PerdisSession.validateBase("http://localhost/WebComm");throw new AssertionError("non-HTTPS accepted");}catch(IllegalArgumentException expected){}try{PerdisSession.validateBase("https://user:password@localhost/WebComm");throw new AssertionError("userinfo accepted");}catch(IllegalArgumentException expected){}try{new PerdisSession(base+"/Blocked","user","pass").begin();throw new AssertionError("403 not reported");}catch(PerdisSession.AccessFailure expected){require(expected.getMessage().contains("403"),"403 diagnostics");}require(!PerdisSession.sameOrigin(new URI(base),new URI("https://localhost:5555")),"different port blocked");System.out.println("PERDIS TLS PASS: HTTPS login, form encoding, cookies, historical query, independent sessions, redirect protection");}finally{server.stop(0);}
 }
}
