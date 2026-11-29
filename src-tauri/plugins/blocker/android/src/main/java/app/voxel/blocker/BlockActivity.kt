package app.voxel.blocker

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/** Full-screen "not now" page shown when a blocked app is opened. */
class BlockActivity : AppCompatActivity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val rules = Rules.load(this)
        val left = ((rules.sessionUntil - System.currentTimeMillis()) / 60000).toInt()
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(64, 64, 64, 64); setBackgroundColor(Color.parseColor("#0D0E10"))
        }
        fun text(t: String, sp: Float, c: String, bold: Boolean = false) = TextView(this).apply {
            this.text = t; textSize = sp; setTextColor(Color.parseColor(c)); gravity = Gravity.CENTER
            if (bold) setTypeface(typeface, Typeface.BOLD)
            setPadding(0, 12, 0, 12)
        }
        col.addView(text("Not now", 30f, "#F2F2F3", true))
        col.addView(text(if (left > 0) "Focus session, $left min left." else "This app is blocked right now.", 16f, "#9A9AA0"))
        col.addView(Button(this).apply {
            text = "Back to Voxel"
            setOnClickListener {
                packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                finish()
            }
        })
        setContentView(col)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        finish()
    }
}
