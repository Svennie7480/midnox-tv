package de.midnox.pilot;
import android.app.job.JobParameters;
import android.app.job.JobService;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

public final class PerdisJob extends JobService{
    private final ConcurrentHashMap<JobParameters,AtomicBoolean> tasks=new ConcurrentHashMap<>();
    @Override public boolean onStartJob(JobParameters p){AtomicBoolean stopped=new AtomicBoolean(false);tasks.put(p,stopped);new Thread(new Runnable(){@Override public void run(){try{PerdisAuto.run(getApplicationContext(),stopped);}finally{if(tasks.remove(p,stopped)&&!stopped.get())jobFinished(p,false);}}},"pilot-perdis-auto").start();return true;}
    @Override public boolean onStopJob(JobParameters p){AtomicBoolean stop=tasks.remove(p);if(stop!=null)stop.set(true);return false;}
}
