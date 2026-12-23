package app.pocketgames.three;

import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.Locale;

/** The window around the games: it draws edge to edge, keeps the saves, and passes on the back gesture, theme and text size. */
public class Main extends Activity {
    static final String PAGE = "file:///android_asset/index.html";
    private FrameLayout root;
    private WebView web;
    private Save save;
    private Back33 back33;
    private boolean ready, canBack, haptic = true;
    private int top, right, bottom, left, falls;
    private float asked = -1f;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        save = new Save(getFilesDir());
        if (Build.VERSION.SDK_INT >= 33) back33 = new Back33(this);
        root = new FrameLayout(this);
        root.setBackgroundColor(night() ? Color.BLACK : 0xFFF2F2F7);
        setContentView(root);
        edges();
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { insets(in); return in; }
        });
        build();
    }

    private void edges() {
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
    }

    private void insets(WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            top = i.top; right = i.right; bottom = i.bottom; left = i.left;
        } else {
            top = in.getSystemWindowInsetTop(); right = in.getSystemWindowInsetRight(); bottom = in.getSystemWindowInsetBottom(); left = in.getSystemWindowInsetLeft();
        }
        js("PG.env(" + env() + ")");
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void build() {
        ready = false;
        root.removeAllViews();
        try {
            web = new WebView(this);
        } catch (RuntimeException e) {
            Log.w("PocketGames", "no web view", e);
            web = null;
            missing();
            return;
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false); else if (Build.VERSION.SDK_INT >= 29) s.setForceDark(WebSettings.FORCE_DARK_OFF);
        web.setBackgroundColor(night() ? Color.BLACK : 0xFFF2F2F7);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } });
        web.setHapticFeedbackEnabled(true);
        web.addJavascriptInterface(new Phone(), "Phone");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            /* Android took the drawing process away, usually for memory. The saves are on the disk, so start the page again. */
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                if (v != web) return true;
                root.removeView(v);
                v.destroy();
                web = null;
                ready = false;
                if (++falls > 5) missing(); else root.post(new Runnable() { @Override public void run() { if (web == null && !isDestroyed()) build(); } });
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(PAGE);
        web.requestFocus();
        root.requestApplyInsets();
    }

    private void missing() {
        root.removeAllViews();
        int d = Math.round(getResources().getDisplayMetrics().density * 24);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(d, d, d, d);
        TextView t = new TextView(this);
        t.setText(R.string.noweb);
        t.setTextSize(17);
        t.setGravity(Gravity.CENTER);
        t.setTextColor(night() ? Color.WHITE : Color.BLACK);
        Button b = new Button(this);
        b.setText(R.string.again);
        b.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { falls = 0; build(); } });
        box.addView(t);
        box.addView(b, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(box, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    boolean night() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }

    private boolean still() {
        if (Build.VERSION.SDK_INT >= 26) return !ValueAnimator.areAnimatorsEnabled();
        return Settings.Global.getFloat(getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
    }

    String env() {
        float d = getResources().getDisplayMetrics().density;
        return String.format(Locale.US, "{\"dark\":%b,\"font\":%.3f,\"t\":%.2f,\"r\":%.2f,\"b\":%.2f,\"l\":%.2f,\"still\":%b}", night(), getResources().getConfiguration().fontScale, top / d, right / d, bottom / d, left / d, still());
    }

    /** Runs a line of the page's own code, once the page is there. */
    void js(String code) { if (ready && web != null) web.evaluateJavascript(code, null); }

    void peek(float p) { if (Math.abs(p - asked) < 0.004f && p != 0f) return; asked = p; js(String.format(Locale.US, "PG.peek(%.3f)", p)); }

    private void bars(boolean dark) {
        int c = dark ? Color.BLACK : 0xFFF2F2F7;
        root.setBackgroundColor(c);
        if (web != null) web.setBackgroundColor(c);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController k = getWindow().getInsetsController();
            int both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (k != null) k.setSystemBarsAppearance(dark ? 0 : both, both);
            return;
        }
        int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
        if (!dark) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
        getWindow().getDecorView().setSystemUiVisibility(f);
        /* Android 7 cannot draw dark buttons in its bar, so there the bar keeps a dark ground. */
        if (Build.VERSION.SDK_INT < 26) getWindow().setNavigationBarColor(dark ? Color.TRANSPARENT : 0x66000000);
    }

    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); root.requestApplyInsets(); js("PG.env(" + env() + ")"); }

    @Override protected void onPause() { super.onPause(); js("PG.leave()"); if (web != null) web.onPause(); }

    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); js("PG.env(" + env() + ")"); }

    @Override protected void onStop() { super.onStop(); save.finish(1000); }

    @Override protected void onDestroy() {
        WebView w = web;
        web = null;
        ready = false;
        if (w != null) { root.removeView(w); w.destroy(); }
        save.finish(1000);
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { if (back33 == null && canBack && ready) js("PG.back()"); else super.onBackPressed(); }

    /** What the page may ask of the phone. Only the app's own page is ever loaded here. Calls arrive off the main thread. */
    final class Phone {
        @JavascriptInterface public String load(int which) { return save.load(which); }
        @JavascriptInterface public void save(String text) { save.save(text); }
        @JavascriptInterface public String env() { return Main.this.env(); }
        @JavascriptInterface public void haptic(boolean on) { haptic = on; }
        @JavascriptInterface public void ready() { ui(new Runnable() { @Override public void run() { ready = true; js("PG.env(" + env() + ")"); } }); }
        @JavascriptInterface public void bars(final boolean dark) { ui(new Runnable() { @Override public void run() { Main.this.bars(dark); } }); }
        @JavascriptInterface public void back(final boolean on) { ui(new Runnable() { @Override public void run() { canBack = on; if (back33 != null) back33.set(on); } }); }
        @JavascriptInterface public void buzz(final int kind) {
            if (!haptic) return;
            ui(new Runnable() { @Override public void run() {
                if (web == null) return;
                boolean r = Build.VERSION.SDK_INT >= 30;
                int k = kind == 0 ? HapticFeedbackConstants.CLOCK_TICK : kind == 1 ? HapticFeedbackConstants.VIRTUAL_KEY : kind == 2 ? (r ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS) : kind == 3 ? (r ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS) : HapticFeedbackConstants.KEYBOARD_TAP;
                web.performHapticFeedback(k);
            } });
        }
        private void ui(Runnable r) { runOnUiThread(new Guard(r)); }
    }

    private final class Guard implements Runnable {
        private final Runnable r;
        Guard(Runnable r) { this.r = r; }
        @Override public void run() { if (!isDestroyed()) r.run(); }
    }
}
