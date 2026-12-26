package de.midnox.emby;

import android.content.*;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Stellt die heruntergeladene APK dem Fire-OS-Installer bereit. */
public class UpdateProvider extends ContentProvider {
    public static final String AUTH = "de.midnox.emby.apk";
    static File apk(Context c) { return new File(new File(c.getCacheDir(), "update"), "midnox-emby.apk"); }

    @Override public boolean onCreate() { return true; }
    /** Szenen-Videos zum Teilen (content://…/clip/NAME.mp4) */
    static File clipDir(Context c) { File d = new File(c.getCacheDir(), "clips"); d.mkdirs(); return d; }
    static File file(Context c, Uri uri) {
        String n = uri.getLastPathSegment();
        if (n != null && n.matches("[A-Za-z0-9_-]+\\.mp4")) return new File(clipDir(c), n);
        return apk(c);
    }
    @Override public String getType(Uri uri) { return file(getContext(), uri).getName().endsWith(".mp4") ? "video/mp4" : "application/vnd.android.package-archive"; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(file(getContext(), uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) {
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        File f = file(getContext(), uri); c.addRow(new Object[]{f.getName().endsWith(".mp4") ? "midnox-Szene.mp4" : uri.getLastPathSegment(), f.length()});
        return c;
    }
    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { return 0; }
}
