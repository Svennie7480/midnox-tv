package de.midnox.emby;

import android.content.Context;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.audio.AudioProcessor;
import androidx.media3.common.audio.BaseAudioProcessor;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.audio.AudioSink;
import androidx.media3.exoplayer.audio.DefaultAudioSink;
import androidx.media3.exoplayer.audio.ForwardingAudioSink;
import androidx.media3.exoplayer.mediacodec.MediaCodecUtil;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * Nachtmodus: Dynamikkompressor + Dialoganhebung im Tonweg.
 * Leise Stellen werden lauter, Explosionen und Musik leiser, Stimmen (Center-Kanal) deutlicher.
 * Ist der Nachtmodus an, wird Dolby/DTS nicht mehr an den Fernseher/AV-Receiver durchgereicht,
 * sondern im Gerät entpackt – sonst könnte der Ton nicht bearbeitet werden.
 */
public final class Night {
    public static volatile boolean on = false;

    /** Renderer-Fabrik mit Nachtmodus-Tonweg */
    public static DefaultRenderersFactory factory(Context ctx) {
        return new DefaultRenderersFactory(ctx) {
            @Override protected AudioSink buildAudioSink(Context c, boolean floatOut, boolean trackParams) {
                AudioSink base = new DefaultAudioSink.Builder(c)
                    .setEnableFloatOutput(false)
                    .setEnableAudioTrackPlaybackParams(trackParams)
                    .setAudioProcessors(new AudioProcessor[] { new Proc() })
                    .build();
                return new ForwardingAudioSink(base) {
                    @Override public boolean supportsFormat(Format f) { return block(f) ? false : super.supportsFormat(f); }
                    @Override public int getFormatSupport(Format f) { return block(f) ? AudioSink.SINK_FORMAT_UNSUPPORTED : super.getFormatSupport(f); }
                };
            }
        };
    }

    /** Durchreichen (Passthrough) verhindern, wenn das Gerät den Ton selbst entpacken kann */
    static boolean block(Format f) {
        if (!on || f == null || f.sampleMimeType == null || MimeTypes.AUDIO_RAW.equals(f.sampleMimeType)) return false;
        return canDecode(f.sampleMimeType);
    }

    static boolean canDecode(String mime) {
        try { return !MediaCodecUtil.getDecoderInfos(mime, false, false).isEmpty(); } catch (Throwable t) { return false; }
    }

    /** Läuft gerade durchgereichter Raumklang, der neu gewählt werden muss? */
    static boolean isEncoded(Format f) {
        return f != null && f.sampleMimeType != null && !MimeTypes.AUDIO_RAW.equals(f.sampleMimeType) && !MimeTypes.AUDIO_AAC.equals(f.sampleMimeType)
            && !MimeTypes.AUDIO_MPEG.equals(f.sampleMimeType) && !MimeTypes.AUDIO_OPUS.equals(f.sampleMimeType) && !MimeTypes.AUDIO_VORBIS.equals(f.sampleMimeType)
            && !MimeTypes.AUDIO_FLAC.equals(f.sampleMimeType);
    }

    /** Kompressor mit Hüllkurve, Aufholverstärkung und weichem Begrenzer (16-Bit-PCM) */
    static final class Proc extends BaseAudioProcessor {
        int ch = 2, rate = 48000;
        float env = 0f, gain = 1f, mix = 0f;   // mix: sanftes Ein-/Ausblenden beim Umschalten
        float att, rel, gAtt, gRel;

        @Override protected AudioFormat onConfigure(AudioFormat in) throws UnhandledAudioFormatException {
            if (in.encoding != C.ENCODING_PCM_16BIT) return AudioFormat.NOT_SET;
            ch = Math.max(1, in.channelCount); rate = Math.max(8000, in.sampleRate);
            att = coef(0.004f); rel = coef(0.25f); gAtt = coef(0.008f); gRel = coef(0.35f);
            return in;
        }
        float coef(float sec) { return (float) Math.exp(-1.0 / (sec * rate)); }
        @Override protected void onFlush() { env = 0f; }

        @Override public void queueInput(ByteBuffer in) {
            int n = in.remaining(); if (n == 0) return;
            ByteBuffer out = replaceOutputBuffer(n);
            in.order(ByteOrder.nativeOrder()); out.order(ByteOrder.nativeOrder());
            final float target = on ? 1f : 0f, mStep = 1f / (rate * 0.3f);
            final int frames = n / (2 * ch);
            final float thr = 0.063f;          // −24 dBFS
            final float ratio = 4f, makeup = 2.6f;   // ≈ +8,3 dB
            final float center = ch >= 6 ? 1.6f : 1f, others = ch >= 6 ? 0.85f : 1f;   // 5.1: Stimme (C) +4 dB, Rest −1,4 dB
            float[] s = new float[ch];
            for (int i = 0; i < frames; i++) {
                float peak = 0f;
                for (int c = 0; c < ch; c++) {
                    float v = in.getShort() / 32768f;
                    if (ch >= 6) v *= (c == 2 ? center : (c == 3 ? 1f : others)) * mix + (1f - mix);
                    s[c] = v; float a = Math.abs(v); if (a > peak) peak = a;
                }
                env = peak > env ? att * env + (1 - att) * peak : rel * env + (1 - rel) * peak;
                float want = 1f;
                if (env > thr) want = (float) Math.pow(env / thr, 1f / ratio - 1f);
                want *= makeup;
                if (env * want > 0.9f) want = 0.9f / Math.max(env, 1e-6f);   // Pegel nie über −1 dBFS treiben
                gain = want < gain ? gAtt * gain + (1 - gAtt) * want : gRel * gain + (1 - gRel) * want;
                if (mix < target) mix = Math.min(target, mix + mStep); else if (mix > target) mix = Math.max(target, mix - mStep);
                float g = 1f + (gain - 1f) * mix;
                for (int c = 0; c < ch; c++) {
                    float v = s[c] * g;
                    if (v > 0.95f || v < -0.95f) v = (float) Math.tanh(v);   // weicher Begrenzer
                    int q = Math.round(v * 32767f);
                    out.putShort((short) Math.max(-32768, Math.min(32767, q)));
                }
            }
            in.position(in.limit());
            out.flip();
        }
    }
}
