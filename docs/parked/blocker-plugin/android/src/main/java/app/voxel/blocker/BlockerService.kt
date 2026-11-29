package app.voxel.blocker

import android.accessibilityservice.AccessibilityService
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.view.accessibility.AccessibilityEvent
import java.util.Calendar

/**
 * Watches which app comes to the front. If that app is blocked right now (session, schedule or
 * daily limit), it sends the user home and shows the block screen. It never reads screen content.
 */
class BlockerService : AccessibilityService() {
    private var last = ""
    private var lastAt = 0L

    override fun onAccessibilityEvent(e: AccessibilityEvent?) {
        if (e?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = e.packageName?.toString() ?: return
        if (pkg == packageName || pkg == "com.android.systemui") return
        val rules = Rules.load(this)
        if (!blockedNow(this, rules, pkg)) return
        val now = System.currentTimeMillis()
        if (pkg == last && now - lastAt < 800) return
        last = pkg; lastAt = now
        Rules.bumpAttempts(this, pkg)
        performGlobalAction(GLOBAL_ACTION_HOME)
        startActivity(Intent(this, BlockActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("pkg", pkg))
    }

    override fun onInterrupt() {}

    companion object {
        fun blockedNow(c: Context, r: Rules, pkg: String): Boolean {
            val now = System.currentTimeMillis()
            if (now < r.sessionUntil && pkg in r.packages) return true
            if (pkg in r.packages && inSchedule(r)) return true
            val lim = r.limits[pkg] ?: 0
            if (lim > 0 && usedTodayMinutes(c, pkg) >= lim) return true
            return false
        }

        fun inSchedule(r: Rules): Boolean {
            if (r.schedules.isEmpty()) return false
            val cal = Calendar.getInstance()
            val dow = ((cal.get(Calendar.DAY_OF_WEEK) + 5) % 7) + 1
            val min = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
            return r.schedules.any { w ->
                dow in w.days && (if (w.from <= w.to) min in w.from until w.to else min >= w.from || min < w.to)
            }
        }

        fun usedTodayMinutes(c: Context, pkg: String): Int {
            val usm = c.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return 0
            val cal = Calendar.getInstance().apply { set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
            val s = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, cal.timeInMillis, System.currentTimeMillis())
            return ((s.filter { it.packageName == pkg }.sumOf { it.totalTimeInForeground }) / 60000).toInt()
        }
    }
}
