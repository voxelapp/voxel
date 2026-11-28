package app.voxel.blocker

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Block rules, stored on the device so the service works while the app is closed. */
data class Rules(
    val packages: Set<String> = emptySet(),
    /** Epoch millis. While now < sessionUntil, the packages are blocked. */
    val sessionUntil: Long = 0,
    /** Strict mode: the session cannot be ended early from the app. */
    val strict: Boolean = false,
    /** Weekly windows: [{days:[1..7], from:minutes, to:minutes}] with 1 = Monday. */
    val schedules: List<Window> = emptyList(),
    /** Per package daily limit in minutes. 0 or missing means no limit. */
    val limits: Map<String, Int> = emptyMap(),
) {
    data class Window(val days: Set<Int>, val from: Int, val to: Int)

    fun toJson(): JSONObject = JSONObject().apply {
        put("packages", JSONArray(packages.toList()))
        put("sessionUntil", sessionUntil)
        put("strict", strict)
        put("schedules", JSONArray().also { a -> schedules.forEach { w -> a.put(JSONObject().put("days", JSONArray(w.days.toList())).put("from", w.from).put("to", w.to)) } })
        put("limits", JSONObject().also { o -> limits.forEach { (k, v) -> o.put(k, v) } })
    }

    companion object {
        private const val PREFS = "voxel_blocker"
        private const val KEY = "rules"

        fun fromJson(o: JSONObject): Rules {
            val pk = o.optJSONArray("packages") ?: JSONArray()
            val sc = o.optJSONArray("schedules") ?: JSONArray()
            val lim = o.optJSONObject("limits") ?: JSONObject()
            return Rules(
                packages = (0 until pk.length()).map { pk.getString(it) }.toSet(),
                sessionUntil = o.optLong("sessionUntil", 0),
                strict = o.optBoolean("strict", false),
                schedules = (0 until sc.length()).map {
                    val w = sc.getJSONObject(it)
                    val d = w.optJSONArray("days") ?: JSONArray()
                    Window((0 until d.length()).map { i -> d.getInt(i) }.toSet(), w.optInt("from"), w.optInt("to"))
                },
                limits = lim.keys().asSequence().associateWith { lim.optInt(it) },
            )
        }

        fun load(c: Context): Rules = try {
            fromJson(JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}") ?: "{}"))
        } catch (_: Exception) { Rules() }

        fun save(c: Context, r: Rules) {
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, r.toJson().toString()).apply()
        }

        fun bumpAttempts(c: Context, pkg: String) {
            val p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val day = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
            val key = "attempts_${day}_$pkg"
            p.edit().putInt(key, p.getInt(key, 0) + 1).apply()
        }

        fun attemptsToday(c: Context): Map<String, Int> {
            val p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val day = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
            val pre = "attempts_${day}_"
            return p.all.filterKeys { it.startsWith(pre) }.mapKeys { it.key.removePrefix(pre) }.mapValues { (it.value as? Int) ?: 0 }
        }
    }
}
