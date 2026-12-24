package de.midnox.immersion;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import java.util.HashMap;
import java.util.Map;

/** A bounded native mixer. Calls are made on the Activity UI thread. */
final class GameAudio {
 interface Listener { void error(String channel,String file); }
 private final Context context; private final Listener listener;
 private final Map<String,Track> tracks=new HashMap<>();
 private static final class Track { final String file; final MediaPlayer player; float gain; boolean ready; Track(String f, MediaPlayer p,float g){file=f;player=p;gain=g;} }
 GameAudio(Context c,Listener l){context=c;listener=l;}
 static boolean allowed(String channel,String file){if(channel==null||file==null)return false;
  if("music".equals(channel))return file.matches("score_(title|mystery|crisis|escape|resolve|dread)\\.mp3");
  if("ambience".equals(channel))return file.matches("amb_(bridge|corridor|dock|lab|organism|reactor|station|surface)\\.ogg");
  if("cue".equals(channel)||"action".equals(channel))return file.matches("sfx_(ascent|blackout|contact|dock|door|radio|signal|warning)\\.ogg")||file.matches("fx_(confirm|error|tick|impact|pulse|success|reveal|breach)\\.mp3")||file.matches("fx_(groan|rushing|presence|disconnect|creature|glass)\\.ogg");
  return false;
 }
 private float gain(float value){return Float.isNaN(value)?0:Math.max(0,Math.min(1,value));}
 void play(final String ch, final String file, final boolean loop, float volume){
  if(!allowed(ch,file))return;float g=gain(volume);Track old=tracks.get(ch);
  if(old!=null&&old.file.equals(file)&&loop){volume(ch,g);return;}
  stop(ch);final MediaPlayer p=new MediaPlayer();final Track track=new Track(file,p,g);tracks.put(ch,track);
  try(AssetFileDescriptor fd=context.getAssets().openFd("audio/"+file)){
   p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());p.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());p.setLooping(loop);p.setVolume(g,g);
   p.setOnPreparedListener(new MediaPlayer.OnPreparedListener(){public void onPrepared(MediaPlayer mp){if(tracks.get(ch)!=track)return;try{track.ready=true;mp.setVolume(track.gain,track.gain);mp.start();}catch(Exception ex){fail(ch,track);}}});
   p.setOnErrorListener(new MediaPlayer.OnErrorListener(){public boolean onError(MediaPlayer mp,int what,int extra){fail(ch,track);return true;}});p.setOnCompletionListener(new MediaPlayer.OnCompletionListener(){public void onCompletion(MediaPlayer mp){if(!loop&&tracks.get(ch)==track)stop(ch);}});p.prepareAsync();
  }catch(Exception e){fail(ch,track);}
 }
 private void fail(String channel,Track t){if(tracks.get(channel)!=t)return;stop(channel);listener.error(channel,t.file);}
 void volume(String ch,float v){Track t=tracks.get(ch);if(t!=null){t.gain=gain(v);try{t.player.setVolume(t.gain,t.gain);}catch(Exception ignored){}}}
 void stop(String ch){Track t=tracks.remove(ch);if(t!=null){try{t.player.release();}catch(Exception ignored){}}}
 void stopAll(){for(String ch:new String[]{"music","ambience","cue","action"})stop(ch);}
}
