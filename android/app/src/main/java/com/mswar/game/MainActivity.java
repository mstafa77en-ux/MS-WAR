package com.mswar.game;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.JavascriptInterface;
import android.content.SharedPreferences;
import android.util.Log;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private SharedPreferences prefs;

    /* التحديث التلقائي: ملف اللعبة الجديد يُنزَّل من سيرفرنا فقط ويُتحقق من بصمته */
    private static final String SERVER = "https://ms-war.mstafa77en.workers.dev";
    private static final String BASE = "file:///android_asset/index.html";

    public class Bridge {
        @JavascriptInterface public void booted() { prefs.edit().putInt("tries", 0).apply(); }
        @JavascriptInterface public void save(String k, String v) { prefs.edit().putString("k_" + k, v).apply(); }
        @JavascriptInterface public String load(String k) { return prefs.getString("k_" + k, ""); }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try (InputStream i = in; ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > 20_000_000) throw new IOException("too big"); }
            return o.toByteArray();
        }
    }
    private static byte[] get(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return readAll(c.getInputStream());
    }
    private File updateFile() { return new File(getFilesDir(), "update.html"); }
    private int bundledVersion() {
        try { return new JSONObject(new String(readAll(getAssets().open("version.json")), "UTF-8")).getInt("v"); }
        catch (Exception e) { return 0; }
    }
    private int currentVersion() {
        int b = bundledVersion(), d = prefs.getInt("ver", 0);
        return updateFile().exists() && d > b ? d : b;
    }
    private void loadGame() {
        // نسخة منزَّلة لم تشتغل مرتين: نحذفها ونرجع للمدمجة
        if (prefs.getInt("tries", 0) >= 2) { updateFile().delete(); prefs.edit().remove("ver").putInt("tries", 0).apply(); }
        if (updateFile().exists() && prefs.getInt("ver", 0) > bundledVersion()) {
            try {
                String html = new String(readAll(new FileInputStream(updateFile())), "UTF-8");
                prefs.edit().putInt("tries", prefs.getInt("tries", 0) + 1).commit();
                web.loadDataWithBaseURL(BASE, html, "text/html", "UTF-8", null);
                return;
            } catch (IOException e) { updateFile().delete(); }
        }
        web.loadUrl(BASE);
    }
    private void checkUpdate() {
        new Thread(() -> {
            try {
                JSONObject info = new JSONObject(new String(get(SERVER + "/version.json"), "UTF-8"));
                int v = info.getInt("v");
                int apk = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                Log.i("MSWAR", "update check: server=" + v + " have=" + currentVersion());
                if (v <= currentVersion() || info.getInt("apk") > apk) return;
                byte[] page = get(SERVER + "/");
                StringBuilder hex = new StringBuilder();
                for (byte x : MessageDigest.getInstance("SHA-256").digest(page)) hex.append(String.format("%02x", x & 255));
                if (!hex.toString().equals(info.getString("sha256"))) { Log.w("MSWAR", "update hash mismatch"); return; }
                File tmp = new File(getFilesDir(), "update.tmp");
                try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(page); }
                if (!tmp.renameTo(updateFile())) return;
                prefs.edit().putInt("ver", v).putInt("tries", 0).commit();
                Log.i("MSWAR", "update saved v" + v);
                runOnUiThread(() -> web.evaluateJavascript("typeof UI!=='undefined' && UI.screen==='loading'", loading -> {
                    if ("true".equals(loading)) loadGame();
                    else Toast.makeText(this, "نزل تحديث جديد، سدّ اللعبة وافتحها", Toast.LENGTH_LONG).show();
                }));
            } catch (Exception e) { Log.i("MSWAR", "update check failed: " + e); }
        }).start();
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        highRefresh();
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // حفظ الإعدادات والتقدم
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        // اختيار ملفات صوت الأسلحة من داخل الإعدادات
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*");
                startActivityForResult(i, 1);
                return true;
            }
        });
        setContentView(web);
        prefs = getSharedPreferences("mswar", MODE_PRIVATE);
        web.addJavascriptInterface(new Bridge(), "Native");
        loadGame();
        checkUpdate();
    }

    // نطلب من الشاشة أعلى معدل تحديث بنفس دقتها (120 هرتز إن وجد)
    @SuppressWarnings("deprecation")
    private void highRefresh() {
        android.view.Display d = getWindowManager().getDefaultDisplay();
        android.view.Display.Mode best = d.getMode();
        for (android.view.Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == best.getPhysicalWidth() && m.getPhysicalHeight() == best.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate()) best = m;
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(p);
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code != 1 || picker == null) return;
        picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        picker = null;
    }

    // زر الرجوع يوقف المباراة مؤقتاً بدل إغلاق اللعبة
    @Override public void onBackPressed() {
        web.evaluateJavascript("(UI.screen!=='menu' && UI.screen!=='loading') ? (UI.goBack(), true) : false",
                paused -> { if (!"true".equals(paused)) finish(); });
    }
}
