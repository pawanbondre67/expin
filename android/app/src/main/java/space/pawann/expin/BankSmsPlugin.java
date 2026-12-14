package space.pawann.expin;

import android.Manifest;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "BankSms",
    permissions = {
        @Permission(alias = "sms", strings = { Manifest.permission.RECEIVE_SMS }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class BankSmsPlugin extends Plugin {
    private static final String PERMISSION_PREFERENCES = "bank_sms_permission_state";
    private static final String LAUNCH_PERMISSION_ASKED = "launch_permission_asked";

    @PluginMethod
    public void requestAccess(PluginCall call) {
        Boolean firstLaunch = call.getBoolean("firstLaunch", false);
        if (Boolean.TRUE.equals(firstLaunch)) {
            getContext()
                .getSharedPreferences(PERMISSION_PREFERENCES, 0)
                .edit()
                .putBoolean(LAUNCH_PERMISSION_ASKED, true)
                .apply();
        }
        requestAllPermissions(call, "permissionsResult");
    }

    @PermissionCallback
    private void permissionsResult(PluginCall call) {
        JSObject result = permissionStatus();
        call.resolve(result);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(permissionStatus());
    }

    @PluginMethod
    public void setEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("The enabled value is required.");
            return;
        }
        if (enabled && getPermissionState("sms") != PermissionState.GRANTED) {
            call.reject("SMS permission is required before enabling bank alert import.");
            return;
        }
        BankSmsStore.setEnabled(getContext(), enabled);
        call.resolve(permissionStatus());
    }

    @PluginMethod
    public void getInbox(PluginCall call) {
        JSObject result = new JSObject();
        result.put("transactions", BankSmsStore.getItems(getContext(), "auto"));
        result.put("reviews", BankSmsStore.getItems(getContext(), "review"));
        call.resolve(result);
    }

    @PluginMethod
    public void acknowledgeItems(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null) {
            call.reject("Transaction ids are required.");
            return;
        }
        BankSmsStore.remove(getContext(), ids);
        call.resolve();
    }

    @PluginMethod
    public void clearInbox(PluginCall call) {
        BankSmsStore.clearItems(getContext());
        call.resolve();
    }

    private JSObject permissionStatus() {
        JSObject result = new JSObject();
        result.put("smsGranted", getPermissionState("sms") == PermissionState.GRANTED);
        result.put(
            "notificationsGranted",
            Build.VERSION.SDK_INT < 33
                || getPermissionState("notifications") == PermissionState.GRANTED
        );
        result.put("enabled", BankSmsStore.isEnabled(getContext()));
        result.put(
            "launchPermissionAsked",
            getContext()
                .getSharedPreferences(PERMISSION_PREFERENCES, 0)
                .getBoolean(LAUNCH_PERMISSION_ASKED, false)
        );
        return result;
    }
}
