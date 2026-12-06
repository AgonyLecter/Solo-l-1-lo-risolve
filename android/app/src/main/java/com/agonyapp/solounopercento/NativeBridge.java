package com.agonyapp.solounopercento;

import android.app.AlarmManager;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.DisplayCutout;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

public class NativeBridge {

    private final MainActivity act;
    private final WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean torchOn = false;

    NativeBridge(MainActivity act, WebView web) {
        this.act = act;
        this.web = web;
    }

    void js(final String code) {
        ui.post(() -> web.evaluateJavascript(code, null));
    }

    // ---------- haptics ----------
    @JavascriptInterface
    public void vibrate(String csv) {
        try {
            String[] parts = csv.split(",");
            long[] p = new long[parts.length];
            for (int i = 0; i < parts.length; i++) p[i] = Long.parseLong(parts[i].trim());
            Vibrator v = (Vibrator) act.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1));
            else v.vibrate(p, -1);
        } catch (Exception ignored) {
        }
    }

    // ---------- flashlight ----------
    @JavascriptInterface
    public void torch(boolean on) {
        if (on == torchOn) return;
        try {
            CameraManager cm = (CameraManager) act.getSystemService(Context.CAMERA_SERVICE);
            if (cm == null) return;
            for (String id : cm.getCameraIdList()) {
                Boolean has = cm.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (has != null && has) {
                    cm.setTorchMode(id, on);
                    torchOn = on;
                    return;
                }
            }
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public void torchFlash(final int times) {
        final boolean was = torchOn;
        for (int i = 0; i < times * 2; i++) {
            final boolean state = i % 2 == 0;
            ui.postDelayed(() -> torch(state), i * 90L);
        }
        ui.postDelayed(() -> torch(was), times * 180L + 40);
    }

    // ---------- screen ----------
    @JavascriptInterface
    public void brightness(final float value) {
        ui.post(() -> {
            WindowManager.LayoutParams lp = act.getWindow().getAttributes();
            lp.screenBrightness = value < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : Math.max(0.02f, Math.min(1f, value));
            act.getWindow().setAttributes(lp);
        });
    }

    @JavascriptInterface
    public int safeTop() {
        return inset(true);
    }

    @JavascriptInterface
    public int safeBottom() {
        return inset(false);
    }

    private int inset(boolean top) {
        try {
            if (Build.VERSION.SDK_INT >= 28) {
                WindowInsets wi = act.getWindow().getDecorView().getRootWindowInsets();
                if (wi != null) {
                    DisplayCutout dc = wi.getDisplayCutout();
                    if (dc != null) {
                        float d = act.getResources().getDisplayMetrics().density;
                        return Math.round((top ? dc.getSafeInsetTop() : dc.getSafeInsetBottom()) / d);
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return 0;
    }

    // ---------- personal data used by the horror ----------
    @JavascriptInterface
    public int battery() {
        try {
            BatteryManager bm = (BatteryManager) act.getSystemService(Context.BATTERY_SERVICE);
            return bm != null ? bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) : -1;
        } catch (Exception e) {
            return -1;
        }
    }

    @JavascriptInterface
    public String deviceName() {
        String m = Build.MANUFACTURER == null ? "" : Build.MANUFACTURER;
        String model = Build.MODEL == null ? "" : Build.MODEL;
        if (model.toLowerCase().startsWith(m.toLowerCase())) return cap(model);
        return cap(m) + " " + model;
    }

    private static String cap(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    // ---------- native dialog ----------
    @JavascriptInterface
    public void dialog(final String title, final String msg, final String b1, final String b2) {
        ui.post(() -> {
            try {
                new AlertDialog.Builder(act, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                        .setTitle(title)
                        .setMessage(msg)
                        .setCancelable(false)
                        .setPositiveButton(b1, (d, w) -> js("window.__dlg&&window.__dlg(0)"))
                        .setNegativeButton(b2, (d, w) -> js("window.__dlg&&window.__dlg(1)"))
                        .show();
            } catch (Exception e) {
                js("window.__dlg&&window.__dlg(1)");
            }
        });
    }

    @JavascriptInterface
    public void toast(final String msg) {
        ui.post(() -> Toast.makeText(act, msg, Toast.LENGTH_LONG).show());
    }

    // ---------- notifications from the dead ----------
    @JavascriptInterface
    public void requestNotif() {
        ui.post(() -> {
            if (Build.VERSION.SDK_INT >= 33) {
                if (act.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED) {
                    js("window.__notifResult&&window.__notifResult(true)");
                } else {
                    act.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, MainActivity.REQ_NOTIF);
                }
            } else {
                js("window.__notifResult&&window.__notifResult(true)");
            }
        });
    }

    @JavascriptInterface
    public void scheduleNote(int code, int delaySeconds, String title, String text) {
        try {
            NotifyReceiver.ensureChannel(act);
            Intent i = new Intent(act, NotifyReceiver.class);
            i.putExtra("code", code);
            i.putExtra("title", title);
            i.putExtra("text", text);
            PendingIntent pi = PendingIntent.getBroadcast(act, 100 + code, i,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager am = (AlarmManager) act.getSystemService(Context.ALARM_SERVICE);
            if (am != null) am.set(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + delaySeconds * 1000L, pi);
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public void cancelNotes() {
        try {
            AlarmManager am = (AlarmManager) act.getSystemService(Context.ALARM_SERVICE);
            for (int code = 1; code <= 8; code++) {
                Intent i = new Intent(act, NotifyReceiver.class);
                PendingIntent pi = PendingIntent.getBroadcast(act, 100 + code, i,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                if (am != null) am.cancel(pi);
            }
        } catch (Exception ignored) {
        }
    }

    // ---------- the launcher icon changes after the ending ----------
    @JavascriptInterface
    public void setIcon(String variant) {
        try {
            SharedPreferences sp = act.getSharedPreferences("icon", Context.MODE_PRIVATE);
            if (variant.equals(sp.getString("v", "default"))) return;
            String pkg = act.getPackageName();
            String[] names = {"AliasDefault", "AliasCostruttore", "AliasLibero"};
            String want = variant.equals("costruttore") ? "AliasCostruttore" : variant.equals("libero") ? "AliasLibero" : "AliasDefault";
            PackageManager pm = act.getPackageManager();
            pm.setComponentEnabledSetting(new ComponentName(pkg, pkg + "." + want),
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String n : names) {
                if (n.equals(want)) continue;
                pm.setComponentEnabledSetting(new ComponentName(pkg, pkg + "." + n),
                        PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            }
            sp.edit().putString("v", variant).apply();
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public boolean isNative() {
        return true;
    }
}
