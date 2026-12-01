package de.midnox.emby;

import android.net.Uri;
import androidx.media3.datasource.DataSource;
import androidx.media3.datasource.DataSpec;
import androidx.media3.datasource.TransferListener;
import java.io.IOException;
import java.util.List;
import java.util.Map;

/** Waehlt je nach Adresse: rtp:// geht an den Multicast-Empfaenger, alles andere ans normale Netz. */
@androidx.media3.common.util.UnstableApi
final class SwitchDataSource implements DataSource {
    final DataSource net, rtp; final DataSource file = new androidx.media3.datasource.FileDataSource(); DataSource cur;
    SwitchDataSource(DataSource net, DataSource rtp) { this.net = net; this.rtp = rtp; }
    @Override public void addTransferListener(TransferListener l) { net.addTransferListener(l); rtp.addTransferListener(l); file.addTransferListener(l); }
    @Override public long open(DataSpec s) throws IOException {
        String sc = s.uri.getScheme();
        cur = "rtp".equals(sc) ? rtp : "file".equals(sc) ? file : net;   // file: Aufnahmen
        return cur.open(s);
    }
    @Override public int read(byte[] b, int o, int l) throws IOException { return cur.read(b, o, l); }
    @Override public Uri getUri() { return cur == null ? null : cur.getUri(); }
    @Override public Map<String, List<String>> getResponseHeaders() { return cur == null ? java.util.Collections.<String, List<String>>emptyMap() : cur.getResponseHeaders(); }
    @Override public void close() throws IOException { DataSource c = cur; cur = null; if (c != null) c.close(); }
}
