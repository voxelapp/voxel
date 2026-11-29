package app.voxel.blocker

import android.app.Activity
import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Process
import android.provider.Settings
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import org.json.JSONObject
import java.util.Calendar

@InvokeArg
class SettingsArgs { var kind: String = "" }

@InvokeArg
class RulesArgs { var rules: String? = null }

@TauriPlugin
class BlockerPlugin(private val activity: Activity) : Plugin(activity) {
    private fun accessibilityOn(): Boolean {
        val want = "${activity.packageName}/${BlockerService::class.java.name}"
        val s = Settings.Secure.getString(activity.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        return s.split(':').any { it.equals(want, true) }
    }

    private fun usageOn(): Boolean {
        val ops = activity.getSystemService(Activity.APP_OPS_SERVICE) as AppOpsManager
        @Suppress("DEPRECATION")
        val m = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), activity.packageName)
        return m == AppOpsManager.MODE_ALLOWED
    }

    /** Which permissions the blocker has. Used by the checklist screen. */
    @Command
    fun status(invoke: Invoke) {
        val r = JSObject()
        r.put("accessibility", accessibilityOn())
        r.put("usage", usageOn())
        r.put("overlay", Settings.canDrawOverlays(activity))
        invoke.resolve(r)
    }

    /** Open the system screen where the user grants a permission: accessibility, usage or overlay. */
    @Command
    fun settings(invoke: Invoke) {
        val a = invoke.parseArgs(SettingsArgs::class.java)
        val i = when (a.kind) {
            "accessibility" -> Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
            "usage" -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            "overlay" -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${activity.packageName}"))
            "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
            else -> { invoke.reject("unknown settings kind"); return }
        }
        activity.startActivity(i)
        invoke.resolve()
    }

    /** Launchable apps on the phone: [{pkg, label}]. */
    @Command
    fun apps(invoke: Invoke) {
        val pm = activity.packageManager
        val q = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val list = pm.queryIntentActivities(q, PackageManager.MATCH_ALL)
            .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
            .filter { it.first != activity.packageName }
            .distinctBy { it.first }
            .sortedBy { it.second.lowercase() }
        val arr = JSArray()
        list.forEach { arr.put(JSObject().apply { put("pkg", it.first); put("label", it.second) }) }
        invoke.resolve(JSObject().apply { put("apps", arr) })
    }

    /** Read or write the rules. Pass `rules` as a JSON string to save, omit it to read. */
    @Command
    fun rules(invoke: Invoke) {
        val a = invoke.parseArgs(RulesArgs::class.java)
        val cur = Rules.load(activity)
        if (a.rules != null) {
            val next = Rules.fromJson(JSONObject(a.rules!!))
            // Strict sessions cannot be shortened or removed until they end.
            if (cur.strict && System.currentTimeMillis() < cur.sessionUntil) {
                val kept = next.copy(
                    packages = next.packages + cur.packages,
                    sessionUntil = maxOf(cur.sessionUntil, next.sessionUntil),
                    strict = true,
                )
                Rules.save(activity, kept)
            } else Rules.save(activity, next)
        }
        invoke.resolve(JSObject().apply { put("rules", Rules.load(activity).toJson().toString()) })
    }

    /** Today's foreground minutes per app and how many times a block fired: [{pkg, minutes, blocked}]. */
    @Command
    fun usage(invoke: Invoke) {
        val usm = activity.getSystemService(Activity.USAGE_STATS_SERVICE) as UsageStatsManager
        val cal = Calendar.getInstance().apply { set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
        val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, cal.timeInMillis, System.currentTimeMillis())
        val per = HashMap<String, Long>()
        stats.forEach { per[it.packageName] = (per[it.packageName] ?: 0L) + it.totalTimeInForeground }
        val tries = Rules.attemptsToday(activity)
        val arr = JSArray()
        (per.keys + tries.keys).distinct().forEach { p ->
            val m = ((per[p] ?: 0L) / 60000).toInt()
            if (m > 0 || (tries[p] ?: 0) > 0) arr.put(JSObject().apply { put("pkg", p); put("minutes", m); put("blocked", tries[p] ?: 0) })
        }
        invoke.resolve(JSObject().apply { put("usage", arr) })
    }
}
