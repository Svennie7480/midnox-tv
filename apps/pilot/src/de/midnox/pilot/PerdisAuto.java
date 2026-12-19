package de.midnox.pilot;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.*;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

final class PerdisAuto {
    static final String SHOW="de.midnox.pilot.SYNC",KEY="midnox.pilot.perdis.aes.v1",CHANNEL="perdis_changes_v1";
    private static final int PERIODIC=6001,NOW=6002,NOTICE=6003;
    private static final String STORE="pilot_perdis_auto";
    static final AtomicBoolean RUNNING=new AtomicBoolean(false);
    private static SharedPreferences p(Context c){return c.getSharedPreferences(STORE,Context.MODE_PRIVATE);}
    private static JobScheduler jobs(Context c){return (JobScheduler)c.getSystemService(Context.JOB_SCHEDULER_SERVICE);}
    private static KeyStore keys()throws Exception{KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);return k;}
    private static SecretKey getKey(boolean create)throws Exception{KeyStore k=keys();if(!k.containsAlias(KEY)){if(!create)throw new SecurityException("Anmeldeschlüssel fehlt.");KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");gen.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).setRandomizedEncryptionRequired(true).build());return gen.generateKey();}return (SecretKey)k.getKey(KEY,null);}
    private static String seal(JSONObject j)throws Exception{Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,getKey(true));byte[] data=j.toString().getBytes(StandardCharsets.UTF_8);try{return Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(c.doFinal(data),Base64.NO_WRAP);}finally{Arrays.fill(data,(byte)0);}}
    private static JSONObject open(String s)throws Exception{String[] a=s.split(":",2);Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,getKey(false),new GCMParameterSpec(128,Base64.decode(a[0],Base64.NO_WRAP)));byte[] data=c.doFinal(Base64.decode(a[1],Base64.NO_WRAP));try{return new JSONObject(new String(data,StandardCharsets.UTF_8));}finally{Arrays.fill(data,(byte)0);}}
    static synchronized JSONObject configure(Context c,String raw)throws Exception{
        JSONObject in=new JSONObject(raw);String url=PerdisSession.validateBase(in.getString("url")).toString(),user=in.getString("username").trim(),pass=in.getString("password");
        int hours=in.getInt("hours");if(!Arrays.asList(1,3,6,12,24).contains(hours)||user.isEmpty()||user.length()>160||pass.isEmpty()||pass.length()>512)throw new IllegalArgumentException("Bitte Zugangsdaten und gültigen Abrufabstand eingeben.");
        boolean sameAccount=false;String old=p(c).getString("vault","");String key=accountKey(url,user);
        if(!old.isEmpty())try{JSONObject prior=open(old);sameAccount=accountKey(prior.getString("url"),prior.getString("username")).equals(key);}catch(Exception ignored){}
        JSONObject creds=new JSONObject().put("url",url).put("username",user).put("password",pass);
        String encrypted=seal(creds);jobs(c).cancel(PERIODIC);jobs(c).cancel(NOW);
        SharedPreferences.Editor ed=p(c).edit().putString("vault",encrypted).putString("generation",UUID.randomUUID().toString()).putInt("hours",hours).putString("message","Eingerichtet. Erster Abgleich wird geplant.").putBoolean("authPaused",false);
        if(!sameAccount)ed.remove("cache").remove("history").remove("last").remove("unread").remove("accountKey");
        if(!ed.commit())throw new IllegalStateException("Zugang konnte nicht gespeichert werden.");
        if(!schedule(c,true)) {p(c).edit().putString("message","Android konnte den Hintergrundjob nicht planen.").apply();}
        now(c);return status(c);
    }
    static synchronized boolean schedule(Context c,boolean replace){try{if(p(c).getString("vault","").isEmpty()||p(c).getBoolean("authPaused",false))return false;
        JobScheduler j=jobs(c);if(!replace){for(JobInfo i:j.getAllPendingJobs())if(i.getId()==PERIODIC)return true;}
        JobInfo info=new JobInfo.Builder(PERIODIC,new ComponentName(c,PerdisJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setPeriodic(p(c).getInt("hours",6)*3600000L).build();
        return j.schedule(info)==JobScheduler.RESULT_SUCCESS;}catch(Exception e){return false;}}
    static synchronized boolean now(Context c){try{if(p(c).getString("vault","").isEmpty())return false;if(RUNNING.get())return true;JobInfo info=new JobInfo.Builder(NOW,new ComponentName(c,PerdisJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setMinimumLatency(0).build();return jobs(c).schedule(info)==JobScheduler.RESULT_SUCCESS;}catch(Exception e){return false;}}
    static synchronized void disable(Context c){jobs(c).cancel(PERIODIC);jobs(c).cancel(NOW);p(c).edit().clear().commit();try{keys().deleteEntry(KEY);}catch(Exception ignored){}NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);n.cancel(NOTICE);}
    static synchronized JSONObject status(Context c){try{SharedPreferences p=p(c);return new JSONObject().put("enabled",!p.getString("vault","").isEmpty()).put("running",RUNNING.get()).put("hours",p.getInt("hours",6)).put("last",p.getLong("last",0)).put("message",p.getString("message","Automatischer Abgleich deaktiviert.")).put("unread",p.getInt("unread",0)).put("notifications",AlarmScheduler.notificationsAllowed(c)).put("authPaused",p.getBoolean("authPaused",false)).put("accountKey",p.getString("accountKey","")).put("cache",new JSONObject(p.getString("cache","{}"))).put("history",new JSONArray(p.getString("history","[]")));}catch(Exception e){return new JSONObject();}}
    static synchronized void read(Context c){p(c).edit().putInt("unread",0).apply();((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NOTICE);}
    private static String accountKey(String url,String user)throws Exception{byte[] hash=MessageDigest.getInstance("SHA-256").digest((url+"\n"+user).getBytes(StandardCharsets.UTF_8));StringBuilder out=new StringBuilder();for(byte b:hash)out.append(String.format(Locale.ROOT,"%02x",b&255));return out.toString();}
    static void run(Context c,AtomicBoolean stopped){
        if(!RUNNING.compareAndSet(false,true))return;
        String generation="",failure=null;boolean auth=false;PerdisSession s=null;
        try{
            JSONObject credentials; synchronized(PerdisAuto.class){SharedPreferences p=p(c);generation=p.getString("generation","");String v=p.getString("vault","");if(v.isEmpty()||stopped.get())return;try{credentials=open(v);}catch(Exception e){throw new SecurityException("Gespeicherter Zugang nicht lesbar. Bitte neu einrichten.");}}
            String url=credentials.getString("url"),user=credentials.getString("username"),key=accountKey(url,user);s=new PerdisSession(url,user,credentials.getString("password"));credentials=null;
            PerdisSession.Page begin=s.begin();if(stopped.get())return;PerdisSnapshot.Login form=PerdisSnapshot.loginFields(begin.html);
            PerdisSession.Page login=s.login(form.hidden,form.user,form.pass,form.button,form.value);if(PerdisSnapshot.isLogin(login.html))throw new SecurityException("Anmeldung fehlgeschlagen. Zugangsdaten prüfen.");
            Map<String,Map<String,PerdisSnapshot.Cell>> fresh=new LinkedHashMap<>();
            Calendar cal=Calendar.getInstance();cal.set(Calendar.DAY_OF_MONTH,1);SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM",Locale.ROOT);
            for(int i=0;i<3;i++){if(stopped.get())return;String month=fmt.format(cal.getTime());fresh.put(month,PerdisSnapshot.month(s.month(month).html,month));cal.add(Calendar.MONTH,1);}
            if(stopped.get())return;save(c,generation,key,fresh);
        }catch(SecurityException e){auth=true;failure="Anmeldung oder HTTPS-Prüfung fehlgeschlagen. Zugang bitte neu prüfen.";}catch(Exception e){failure="Abgleich nicht möglich. Netzwerk und WebComm-Portal prüfen.";}
        finally{if(s!=null)s.close();if(failure!=null&&!stopped.get())synchronized(PerdisAuto.class){if(generation.equals(p(c).getString("generation",""))&&!generation.isEmpty()){p(c).edit().putString("message",failure).putBoolean("authPaused",auth).apply();if(auth)jobs(c).cancel(PERIODIC);}}RUNNING.set(false);}
    }
    private static PerdisSnapshot.Cell from(String d,JSONObject ob){return ob==null?null:new PerdisSnapshot.Cell(d,ob.optString("title"),ob.optString("code"));}
    private static synchronized void save(Context c,String generation,String key,Map<String,Map<String,PerdisSnapshot.Cell>> fresh)throws Exception{
        SharedPreferences p=p(c);if(generation.isEmpty()||!generation.equals(p.getString("generation","")))return;
        JSONObject previous=new JSONObject(p.getString("cache","{}")),cache=new JSONObject();JSONArray changes=new JSONArray(),oldHistory=new JSONArray(p.getString("history","[]"));int count=0,available=0;long stamp=System.currentTimeMillis();
        for(Map.Entry<String,Map<String,PerdisSnapshot.Cell>> m:fresh.entrySet()){
            String month=m.getKey();JSONObject old=previous.optJSONObject(month),current=new JSONObject();
            if(m.getValue().isEmpty()){if(old!=null)cache.put(month,old);continue;}available++;
            // Missing cells never imply deletion. A visible empty cell is a change only when it previously contained a recognized duty.
            for(PerdisSnapshot.Cell cell:m.getValue().values()){
                current.put(cell.date,new JSONObject().put("title",cell.title).put("code",cell.code));
                PerdisSnapshot.Cell before=old==null?null:from(cell.date,old.optJSONObject(cell.date));
                if(PerdisSnapshot.changed(before,cell)){changes.put(new JSONObject().put("date",cell.date).put("old",before.display()).put("new",cell.display()).put("at",stamp));count++;}
            }
            if(old!=null){Iterator<String> it=old.keys();while(it.hasNext()){String d=it.next();if(!current.has(d))current.put(d,old.getJSONObject(d));}}
            cache.put(month,current);
        }
        // An unavailable portal month cannot erase schedules or produce false deletions.
        if(available==0){p.edit().putString("message","Keine lesbaren Kalendermonate geliefert; alter Stand bleibt erhalten.").apply();return;}
        for(int i=0;i<oldHistory.length()&&changes.length()<150;i++)changes.put(oldHistory.getJSONObject(i));
        JSONArray bounded=new JSONArray();for(int i=0;i<Math.min(150,changes.length());i++)bounded.put(changes.getJSONObject(i));
        p.edit().putString("cache",cache.toString()).putString("accountKey",key).putString("history",bounded.toString()).putInt("unread",Math.min(999,p.getInt("unread",0)+count)).putLong("last",stamp).putBoolean("authPaused",false).putString("message",available+" von 3 Monaten gelesen; "+count+" Änderung(en) erkannt.").commit();
        schedule(c,false);if(count>0)notify(c,count);
    }
    private static void notify(Context c,int count){try{if(!AlarmScheduler.notificationsAllowed(c))return;NotificationManager mgr=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        if(Build.VERSION.SDK_INT>=26)mgr.createNotificationChannel(new NotificationChannel(CHANNEL,"Dienstplanänderungen",NotificationManager.IMPORTANCE_DEFAULT));
        Intent i=new Intent(c,MainActivity.class).setAction(SHOW).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi=PendingIntent.getActivity(c,NOTICE,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,CHANNEL):new Notification.Builder(c);
        mgr.notify(NOTICE,b.setSmallIcon(R.drawable.ic_pilot).setContentTitle("Dienstplan geändert").setContentText(count+" Änderung(en) – in SchichtPilot prüfen").setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(pi).setAutoCancel(true).build());
    }catch(Exception ignored){}}
}
