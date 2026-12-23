package app.pocketgames.three;

import android.window.BackEvent;
import android.window.OnBackAnimationCallback;

/** The back gesture with its progress, on Android 14 and later. Loaded only there. */
final class Back34 implements OnBackAnimationCallback {
    private final Main main;
    Back34(Main main) { this.main = main; }
    @Override public void onBackStarted(BackEvent e) { main.peek(0f); }
    @Override public void onBackProgressed(BackEvent e) { main.peek(e.getProgress()); }
    @Override public void onBackCancelled() { main.js("PG.peekEnd(false)"); }
    @Override public void onBackInvoked() { main.js("PG.peekEnd(false);PG.back()"); }
}
