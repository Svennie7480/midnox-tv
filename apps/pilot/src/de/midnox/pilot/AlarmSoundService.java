package de.midnox.pilot;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.net.Uri;
import java.text.DateFormat;
import java.util.Date;

/** Audible, user-stoppable wake-up alarm. No microphone, background network, or full-screen takeover. */
public final class AlarmSoundService extends Service {
    static final String CHANNEL="pilot_shift_alarm_v1",STOP="de.midnox.pilot.ALARM_STOP";
    static volatile boolean ringing=false;
    private final Handler timer=new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    static void createChannel(Context c){if(Build.VERSION.SDK_INT>=26){NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);if(nm!=null){NotificationChannel ch=new NotificationChannel(CHANNEL,"Schichtwecker",NotificationManager.IMPORTANCE_HIGH);ch.setDescription("Geplanter Dienstwecker mit Stopp-Aktion");ch.setSound(null,null);ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);nm.createNotificationChannel(ch);}}}
    static void start(Context c,String label,long start,boolean test){Intent i=new Intent(c,AlarmSoundService.class).putExtra("label",label).putExtra("start",start).putExtra("test",test);if(Build.VERSION.SDK_INT>=26)c.startForegroundService(i);else c.startService(i);}
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public int onStartCommand(Intent intent,int flags,int startId){if(intent==null||STOP.equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}createChannel(this);
        String label=intent.getStringExtra("label");long start=intent.getLongExtra("start",0);boolean test=intent.getBooleanExtra("test",false);String desc=test?"Testalarm – Ton und Lautstärke prüfen.":(label==null?"Dienst":label)+(start>0?" beginnt um "+DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(start)):"");
        Intent stop=new Intent(this,AlarmSoundService.class).setAction(STOP);PendingIntent stopAction=PendingIntent.getService(this,412,stop,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(test?"Schichtwecker – Test":"Schichtwecker").setContentText(desc).setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(AlarmScheduler.showIntent(this)).setOngoing(true).setPriority(Notification.PRIORITY_HIGH).addAction(android.R.drawable.ic_media_pause,"Stopp",stopAction);
        try{startForeground(410,b.build());}catch(Exception e){stopSelf();return START_NOT_STICKY;}
        releasePlayer();timer.removeCallbacksAndMessages(null);try{Uri tone=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);if(tone==null)tone=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);if(tone==null)throw new IllegalStateException();player=new MediaPlayer();player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());player.setDataSource(this,tone);player.setLooping(true);player.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);player.setOnPreparedListener(new MediaPlayer.OnPreparedListener(){@Override public void onPrepared(MediaPlayer mp){try{mp.start();ringing=true;}catch(Exception e){stopSelf();}}});player.setOnErrorListener(new MediaPlayer.OnErrorListener(){@Override public boolean onError(MediaPlayer mp,int what,int extra){stopSelf();return true;}});player.prepareAsync();}catch(Exception e){stopSelf();return START_NOT_STICKY;}
        timer.postDelayed(new Runnable(){@Override public void run(){stopSelf();}},test?15000:300000);return START_NOT_STICKY;
    }
    private void releasePlayer(){ringing=false;if(player!=null){try{player.release();}catch(Exception ignored){}player=null;}}
    @Override public void onDestroy(){timer.removeCallbacksAndMessages(null);releasePlayer();stopForeground(true);super.onDestroy();}
}
