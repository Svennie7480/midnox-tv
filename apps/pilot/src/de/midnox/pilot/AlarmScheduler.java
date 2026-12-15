package de.midnox.pilot;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;
import java.util.TimeZone;

/** Persists only the opted-in device alarm settings and planned shift start times. */
public final class AlarmScheduler {
    static final String FIRE="de.midnox.pilot.ALARM_FIRE",SHOW="de.midnox.pilot.SHOW_ALARM";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("pilot-alarm-v1",Context.MODE_PRIVATE);}
    private static AlarmManager manager(Context c){return (AlarmManager)c.getSystemService(Context.ALARM_SERVICE);}
    static boolean exactAllowed(Context c){AlarmManager m=manager(c);return m!=null&&(Build.VERSION.SDK_INT<31||m.canScheduleExactAlarms());}
    static boolean notificationsAllowed(Context c){if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false;NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);if(n==null||(Build.VERSION.SDK_INT>=24&&!n.areNotificationsEnabled()))return false;if(Build.VERSION.SDK_INT>=26){AlarmSoundService.createChannel(c);android.app.NotificationChannel channel=n.getNotificationChannel(AlarmSoundService.CHANNEL);if(channel==null||channel.getImportance()==NotificationManager.IMPORTANCE_NONE)return false;}return true;}
    private static PendingIntent fireIntent(Context c,long when){Intent i=new Intent(c,AlarmReceiver.class).setAction(FIRE).putExtra("when",when);return PendingIntent.getBroadcast(c,410,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static PendingIntent showIntent(Context c){Intent i=new Intent(c,MainActivity.class).setAction(SHOW).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);return PendingIntent.getActivity(c,411,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static synchronized void sync(Context c,boolean enabled,int lead,String shiftsJson)throws Exception{
        if(lead<0||lead>2880||shiftsJson==null||shiftsJson.length()>500000)throw new IllegalArgumentException("Ungültige Weckereinstellungen.");JSONArray array=new JSONArray(shiftsJson);if(array.length()>2000)throw new IllegalArgumentException("Zu viele Diensttermine.");
        JSONArray safe=new JSONArray();if(enabled)for(int i=0;i<array.length();i++){JSONObject item=array.optJSONObject(i);if(item==null)continue;String date=item.optString("date"),start=item.optString("start"),label=item.optString("label","Dienst");if(!date.matches("\\d{4}-\\d{2}-\\d{2}")||!start.matches("(?:[01]\\d|2[0-3]):[0-5]\\d"))continue;safe.put(new JSONObject().put("date",date).put("start",start).put("label",label.substring(0,Math.min(label.length(),80))));}
        if(!prefs(c).edit().putBoolean("enabled",enabled).putInt("lead",lead).putString("shifts",safe.toString()).commit())throw new IllegalStateException("Weckereinstellungen konnten nicht gespeichert werden.");
        reschedule(c);
    }
    static synchronized void reschedule(Context c){SharedPreferences p=prefs(c);AlarmManager m=manager(c);if(m==null)return;
        m.cancel(fireIntent(c,0));p.edit().remove("at").remove("shiftStart").remove("label").remove("error").commit();
        if(!p.getBoolean("enabled",false)||!exactAllowed(c)||!notificationsAllowed(c))return;
        try{JSONArray array=new JSONArray(p.getString("shifts","[]"));List<AlarmPlan.Shift> list=new ArrayList<>();for(int i=0;i<array.length();i++){JSONObject j=array.getJSONObject(i);list.add(new AlarmPlan.Shift(j.getString("date"),j.getString("start"),j.optString("label","Dienst")));}
            long now=Math.max(System.currentTimeMillis(),p.getLong("lastFired",0));AlarmPlan.Next next=AlarmPlan.next(list,p.getInt("lead",60),now,TimeZone.getDefault());if(next==null)return;
            if(!p.edit().putLong("at",next.at).putLong("shiftStart",next.shiftStart).putString("label",next.label).commit())throw new IllegalStateException();
            m.setAlarmClock(new AlarmManager.AlarmClockInfo(next.at,showIntent(c)),fireIntent(c,next.at));
        }catch(Exception e){m.cancel(fireIntent(c,0));p.edit().remove("at").remove("shiftStart").remove("label").putString("error","Wecker konnte nicht geplant werden.").commit();}
    }
    static synchronized void fire(Context c,long when){SharedPreferences p=prefs(c);long scheduled=p.getLong("at",0);if(when<=0||when!=scheduled||!p.getBoolean("enabled",false))return;
        long now=System.currentTimeMillis();String label=p.getString("label","Dienst");long start=p.getLong("shiftStart",0);p.edit().putLong("lastFired",when).commit();
        if(now>=when-5000&&now<=when+10*60*1000L&&notificationsAllowed(c))try{AlarmSoundService.start(c,label,start,false);}catch(Exception ignored){}
        reschedule(c);
    }
    static synchronized JSONObject status(Context c){SharedPreferences p=prefs(c);try{return new JSONObject().put("enabled",p.getBoolean("enabled",false)).put("lead",p.getInt("lead",60)).put("exact",exactAllowed(c)).put("notifications",notificationsAllowed(c)).put("at",p.getLong("at",0)).put("shiftStart",p.getLong("shiftStart",0)).put("label",p.getString("label","")).put("error",p.getString("error","")).put("ringing",AlarmSoundService.ringing);}catch(Exception e){return new JSONObject();}}
}
