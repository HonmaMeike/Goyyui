package io.github.honmameike.lasttrain;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.ArrayList;

/** Only the verified cache entry is shareable, via a temporary read grant to the installer. */
public final class UpdateProvider extends ContentProvider {
    static final String APK = "application/vnd.android.package-archive";
    private static final String NAME = "Last-Train.apk";

    static File file(Context context) {
        return new File(context.getCacheDir(), NAME);
    }

    static Uri uri(Context context) {
        return new Uri.Builder().scheme("content")
            .authority(context.getPackageName() + ".updates").appendPath(NAME).build();
    }

    @Override public boolean onCreate() { return true; }

    @Override public String getType(Uri request) {
        return uri(getContext()).equals(request) ? APK : null;
    }

    @Override public Cursor query(Uri request, String[] columns, String selection,
            String[] args, String order) {
        if (getType(request) == null) return null;
        File apk = file(getContext());
        if (columns == null) columns = new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE };
        ArrayList<String> names = new ArrayList<>();
        ArrayList<Object> row = new ArrayList<>();
        for (String column : columns) {
            if (OpenableColumns.DISPLAY_NAME.equals(column)) {
                names.add(column);
                row.add(NAME);
            } else if (OpenableColumns.SIZE.equals(column)) {
                names.add(column);
                row.add(apk.length());
            }
        }
        MatrixCursor cursor = new MatrixCursor(names.toArray(new String[0]), 1);
        if (apk.isFile()) cursor.addRow(row);
        return cursor;
    }

    @Override public ParcelFileDescriptor openFile(Uri request, String mode) throws FileNotFoundException {
        if (!"r".equals(mode) || getType(request) == null) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) {
        throw new UnsupportedOperationException();
    }
}
