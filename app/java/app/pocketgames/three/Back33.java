package app.pocketgames.three;

import android.app.Activity;
import android.os.Build;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/** The back gesture on Android 13 and later: taken only while the game has something to go back from. Loaded only there. */
final class Back33 implements OnBackInvokedCallback {
    private final Main main;
    private final OnBackInvokedCallback call;
    private boolean on;
    Back33(Main main) { this.main = main; call = Build.VERSION.SDK_INT >= 34 ? new Back34(main) : this; }
    @Override public void onBackInvoked() { main.js("PG.back()"); }
    void set(boolean want) {
        if (want == on) return;
        on = want;
        OnBackInvokedDispatcher d = ((Activity) main).getOnBackInvokedDispatcher();
        if (want) d.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, call); else d.unregisterOnBackInvokedCallback(call);
    }
}
