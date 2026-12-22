package de.midnox.immersion;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;
/** PIN-authenticated LAN room. No external service. No personal data and no remote device controls. */
public final class LocalSession implements Closeable {
 public interface Assets { byte[] read(String file) throws IOException; }
 private final Assets assets;private volatile ServerSocket server;private Thread thread;private ThreadPoolExecutor workers;
 private final SecureRandom rng=new SecureRandom();private final Map<String,Member> members=new HashMap<>();private final ArrayList<String> votes=new ArrayList<>();
 private long failedWindow=0;private int failedPins=0;private String pin="",url="",state="{\"turn\":-1,\"waiting\":true}";private volatile boolean running=false;
 private static final Set<String> ROLES=new HashSet<>(Arrays.asList("captain","tech","science"));
 private static final class Member {String client,role;long seen;Member(String c,String r){client=c;role=r;seen=System.currentTimeMillis();}}
 public LocalSession(Assets a){assets=a;}
 public synchronized void start(String host)throws IOException{
  if(running)return;if(host==null||host.isEmpty())throw new IOException("Keine lokale IPv4-Adresse gefunden.");
  server=new ServerSocket();server.setReuseAddress(true);server.bind(new InetSocketAddress(0),16);pin=String.format(Locale.US,"%06d",rng.nextInt(1000000));url="http://"+host+":"+server.getLocalPort();members.clear();votes.clear();failedWindow=0;failedPins=0;state="{\"turn\":-1,\"waiting\":true}";running=true;
  workers=new ThreadPoolExecutor(4,4,0,TimeUnit.MILLISECONDS,new ArrayBlockingQueue<Runnable>(16));
  final ServerSocket opened=server;final ThreadPoolExecutor pool=workers;thread=new Thread(new Runnable(){public void run(){while(running&&server==opened){Socket s=null;try{s=opened.accept();final Socket conn=s;pool.execute(new Runnable(){public void run(){serve(conn);}});}catch(Exception e){if(s!=null)try{s.close();}catch(IOException ignored){}if(!running||server!=opened)break;}}}},"abyss-lan");thread.setDaemon(true);thread.start();
 }
 public synchronized String info(){expire();return "{\"running\":"+running+",\"url\":"+quote(url)+",\"pin\":"+quote(pin)+",\"count\":"+members.size()+"}";}
 public synchronized void publish(String json){if(running&&json!=null&&json.length()<=30000&&json.startsWith("{")&&json.endsWith("}"))state=json;}
 public synchronized String takeVotes(){StringBuilder b=new StringBuilder("[");for(String v:votes){if(b.length()>1)b.append(",");b.append(v);}b.append("]");votes.clear();return b.toString();}
 public synchronized void close(){running=false;if(server!=null)try{server.close();}catch(IOException ignored){}if(workers!=null)workers.shutdownNow();members.clear();votes.clear();pin="";url="";state="{\"turn\":-1,\"waiting\":true}";}
 private void expire(){long now=System.currentTimeMillis();Iterator<Member> it=members.values().iterator();while(it.hasNext())if(now-it.next().seen>60000)it.remove();}
 private static String quote(String s){return "\""+s.replace("\\","\\\\").replace("\"","\\\"").replace("\n","\\n").replace("\r","\\r")+"\"";}
 private static String readLine(InputStream in,int max)throws IOException{ByteArrayOutputStream b=new ByteArrayOutputStream();for(int n=0;n<max;n++){int c=in.read();if(c<0){if(b.size()==0)return null;break;}if(c==10)break;if(c!=13)b.write(c);if(n==max-1)throw new IOException("Header zu lang");}return new String(b.toByteArray(),StandardCharsets.UTF_8);}
 private static Map<String,String> params(String raw)throws IOException{Map<String,String> m=new HashMap<>();if(raw.isEmpty())return m;for(String p:raw.split("&")){String[] a=p.split("=",2);if(a.length==2)m.put(URLDecoder.decode(a[0],"UTF-8"),URLDecoder.decode(a[1],"UTF-8"));}return m;}
 private synchronized String route(String path,Map<String,String> p)throws IOException{
  expire();String client=p.get("client"),role=p.get("role");long now=System.currentTimeMillis();if(now-failedWindow>60000){failedWindow=now;failedPins=0;}if(failedPins>=30)throw new SecurityException("Zu viele Fehlversuche. Bitte eine Minute warten oder Raum neu öffnen.");if(!running||!pin.equals(p.get("pin"))){failedPins++;throw new SecurityException("Falsche Raum-PIN.");}
  if(client==null||!client.matches("[a-f0-9]{32}")||!ROLES.contains(role))throw new SecurityException("Ungültige Rolle oder Sitzung.");
  Member old=members.get(role);
  if(path.equals("/api/join")){if(old!=null&&!old.client.equals(client))throw new IllegalStateException("Rolle ist bereits vergeben.");Iterator<Member> it=members.values().iterator();while(it.hasNext())if(it.next().client.equals(client))it.remove();members.put(role,new Member(client,role));return "{\"ok\":true}";}
  if(old==null||!client.equals(old.client))throw new SecurityException("Bitte erneut beitreten.");old.seen=System.currentTimeMillis();
  if(path.equals("/api/state"))return state;
  if(path.equals("/api/leave")){members.remove(role);return "{\"ok\":true}";}
  if(path.equals("/api/vote")){String choice=p.get("choice"),turn=p.get("turn");if(choice==null||!choice.matches("[a-z_]{1,24}")||turn==null||!turn.matches("[0-9]{1,6}"))throw new IllegalArgumentException("Ungültige Stimme.");if(votes.size()>=60)votes.remove(0);votes.add("{\"role\":"+quote(role)+",\"choice\":"+quote(choice)+",\"turn\":"+Integer.parseInt(turn)+"}");return "{\"ok\":true}";}
  throw new IllegalArgumentException("Unbekannte Aktion.");
 }
 private void serve(Socket s){try{try(Socket socket=s){socket.setSoTimeout(3500);InputStream in=new BufferedInputStream(socket.getInputStream());OutputStream out=socket.getOutputStream();String request=readLine(in,2048);if(request==null)return;String[] parts=request.split(" ");if(parts.length!=3){response(out,400,"text/plain","Ungültige Anfrage".getBytes(StandardCharsets.UTF_8));return;}String method=parts[0],target=parts[1];String[] pt=target.split("\\?",2);String path=pt[0],query=pt.length>1?pt[1]:"";int len=0;boolean done=false;
  for(int n=0;n<50;n++){String l=readLine(in,2048);if(l==null)return;if(l.isEmpty()){done=true;break;}if(l.toLowerCase(Locale.US).startsWith("content-length:"))len=Integer.parseInt(l.substring(15).trim());if(l.toLowerCase(Locale.US).startsWith("transfer-encoding:"))throw new IOException("Nicht unterstützt");}
  if(!done||len<0||len>4096){response(out,400,"text/plain","Anfrage zu groß".getBytes(StandardCharsets.UTF_8));return;}
  if(path.equals("/")||path.equals("/controller.css")||path.equals("/controller.js")){if(!method.equals("GET")){response(out,405,"text/plain",new byte[0]);return;}String name=path.equals("/")?"controller.html":path.substring(1);response(out,200,name.endsWith(".html")?"text/html":name.endsWith(".css")?"text/css":"application/javascript",assets.read(name));return;}
  if(!path.startsWith("/api/")){response(out,404,"text/plain",new byte[0]);return;}
  if(path.equals("/api/state")&&!method.equals("GET")||!path.equals("/api/state")&&!method.equals("POST")){response(out,405,"text/plain",new byte[0]);return;}
  if(method.equals("POST")){byte[] b=new byte[len];new DataInputStream(in).readFully(b);query=new String(b,StandardCharsets.UTF_8);}
  try{response(out,200,"application/json",route(path,params(query)).getBytes(StandardCharsets.UTF_8));}catch(SecurityException ex){response(out,403,"text/plain",ex.getMessage().getBytes(StandardCharsets.UTF_8));}catch(IllegalStateException ex){response(out,409,"text/plain",ex.getMessage().getBytes(StandardCharsets.UTF_8));}catch(Exception ex){response(out,400,"text/plain","Ungültige Aktion.".getBytes(StandardCharsets.UTF_8));}
 }}catch(Exception ignored){try{s.close();}catch(Exception x){}}}
 private static void response(OutputStream o,int code,String mime,byte[] content)throws IOException{String reason=code==200?"OK":code==403?"Forbidden":code==409?"Conflict":"Error";String headers="HTTP/1.1 "+code+" "+reason+"\r\nContent-Type: "+mime+"; charset=utf-8\r\nContent-Length: "+content.length+"\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'\r\n\r\n";o.write(headers.getBytes(StandardCharsets.UTF_8));o.write(content);o.flush();}
}
