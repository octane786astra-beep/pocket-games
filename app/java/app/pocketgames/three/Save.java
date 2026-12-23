package app.pocketgames.three;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.Charset;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * The saved games: the newest file and the one before it. A write goes to a third file, is forced to the disk, and only
 * then takes the first one's name, so a phone that dies in the middle of a write still has a whole save.
 */
final class Save {
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final int MOST = 2 * 1024 * 1024;
    private final File dir, now, last, part;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Object lock = new Object();
    private String next;
    private boolean queued;

    Save(File root) {
        dir = new File(root, "save");
        now = new File(dir, "games.txt");
        last = new File(dir, "games.old.txt");
        part = new File(dir, "games.new.txt");
    }

    String load(int which) {
        finish(2000);
        String s = read(which == 0 ? now : last);
        /* The names are swapped in two steps. If the phone stopped between them, the newest save still has its first name. */
        return which == 0 && s.isEmpty() ? read(part) : s;
    }

    /** Keeps only the newest text while a write is under way, so quick play never queues up work. */
    void save(String text) {
        if (text == null || text.isEmpty() || text.length() > MOST) return;
        synchronized (lock) {
            next = text;
            if (queued) return;
            queued = true;
        }
        io.execute(new Runnable() { @Override public void run() { drain(); } });
    }

    private void drain() {
        while (true) {
            String text;
            synchronized (lock) {
                text = next;
                next = null;
                if (text == null) { queued = false; return; }
            }
            try { write(text); } catch (IOException e) { android.util.Log.w("PocketGames", "save failed", e); }
        }
    }

    private void write(String text) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("no folder");
        FileOutputStream out = new FileOutputStream(part);
        try {
            out.write(text.getBytes(UTF8));
            out.flush();
            out.getFD().sync();
        } finally {
            out.close();
        }
        if (now.exists()) { last.delete(); if (!now.renameTo(last)) throw new IOException("keep"); }
        if (!part.renameTo(now)) throw new IOException("name");
    }

    /** Waits until everything that was handed over is on the disk. */
    boolean finish(long ms) {
        final CountDownLatch done = new CountDownLatch(1);
        try {
            io.execute(new Runnable() { @Override public void run() { done.countDown(); } });
            return done.await(ms, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (RuntimeException e) {
            return false;
        }
    }

    private static String read(File f) {
        if (!f.isFile() || f.length() > MOST * 4L) return "";
        try {
            FileInputStream in = new FileInputStream(f);
            try {
                ByteArrayOutputStream all = new ByteArrayOutputStream();
                byte[] b = new byte[16384];
                for (int n; (n = in.read(b)) > 0; ) all.write(b, 0, n);
                return new String(all.toByteArray(), UTF8);
            } finally {
                in.close();
            }
        } catch (IOException e) {
            return "";
        }
    }
}
