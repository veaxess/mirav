package studio.mirav.mobile;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int IMPORT = 1, EXPORT = 2;
    private WebView view;
    private ValueCallback<Uri[]> picker;
    private String backup;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        view = new WebView(this);
        view.setBackgroundColor(Color.BLACK);
        // Android 15 enforces edge-to-edge. Inset the container, not the WebView's page.
        FrameLayout root = new FrameLayout(this);
        root.addView(view, FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        // Use a stable secure origin for localStorage and module scripts. Never navigate to remote pages.
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (HOST.equals(uri.getHost()) && "https".equals(uri.getScheme()) && path != null &&
                    path.matches("/(index\\.html|assets/[a-zA-Z0-9_.-]+)")) {
                    String type = path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" :
                        path.endsWith(".png") ? "image/png" : "text/html";
                    try {
                        return new WebResourceResponse(type, type.startsWith("text/") ? "UTF-8" : null, getAssets().open(path.substring(1)));
                    } catch (IOException ignored) { /* Return an empty response below. */ }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        view.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> result, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = result;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain"});
                try { startActivityForResult(intent, IMPORT); }
                catch (android.content.ActivityNotFoundException e) { picker.onReceiveValue(null); picker = null; }
                return true;
            }
        });
        view.addJavascriptInterface(new Phone(), "MiravPhone");
        view.loadUrl("https://" + HOST + "/index.html");
    }

    public final class Phone {
        @JavascriptInterface public void haptic(boolean correct) {
            view.post(() -> view.performHapticFeedback(Build.VERSION.SDK_INT >= 30 ?
                (correct ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.REJECT) :
                (correct ? HapticFeedbackConstants.KEYBOARD_TAP : HapticFeedbackConstants.LONG_PRESS)));
        }
        @JavascriptInterface public void exportRecords(String json) {
            runOnUiThread(() -> {
                if (backup != null) return;
                backup = json;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE, "mirav-phone.json");
                try { startActivityForResult(intent, EXPORT); }
                catch (android.content.ActivityNotFoundException e) { finishExport(false); }
            });
        }
    }

    private void finishExport(boolean saved) {
        backup = null;
        view.evaluateJavascript("window.dispatchEvent(new CustomEvent('mirav-export',{detail:" + saved + "}))", null);
    }

    @Override protected void onActivityResult(int request, int status, Intent data) {
        super.onActivityResult(request, status, data);
        Uri uri = status == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == IMPORT && picker != null) {
            picker.onReceiveValue(uri == null ? null : new Uri[]{uri});
            picker = null;
        } else if (request == EXPORT && backup != null) {
            if (uri == null) { finishExport(false); return; }
            final Uri target = uri;
            final String json = backup;
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                } catch (IOException | SecurityException e) { runOnUiThread(() -> finishExport(false)); return; }
                runOnUiThread(() -> finishExport(true));
            }).start();
        }
    }

    @Override public void onBackPressed() {
        view.evaluateJavascript("window.dispatchEvent(new Event('mirav-back',{cancelable:true}))", result -> {
            if (!"false".equals(result)) moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        view.destroy();
        super.onDestroy();
    }
}
