package com.vexora.smarthome

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Path
import android.graphics.PixelFormat
import android.view.Gravity
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.util.Locale

class VexoraAccessibilityService : AccessibilityService() {
    private var controlMode = false
    private var overlay: LinearLayout? = null
    private var windowManager: WindowManager? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) = Unit
    override fun onInterrupt() = stopControlMode()

    fun isControlModeActive(): Boolean = controlMode

    fun startControlMode() {
        controlMode = true
        showOverlay()
    }

    fun stopControlMode() {
        controlMode = false
        overlay?.let { view ->
            try { windowManager?.removeView(view) } catch (_: Exception) {}
        }
        overlay = null
    }

    private fun showOverlay() {
        if (overlay != null) return
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(18, 8, 12, 8)
            setBackgroundColor(0xEE241A3A.toInt())
        }
        val label = TextView(this).apply {
            text = "● VEXORA steuert dein Handy"
            textSize = 13f
            setTextColor(0xFFFFFFFF.toInt())
            setPadding(0, 0, 16, 0)
        }
        val stop = Button(this).apply {
            text = "STOPP"
            isAllCaps = false
            setOnClickListener { stopControlMode() }
        }
        bar.addView(label)
        bar.addView(stop)
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        }
        try {
            windowManager?.addView(bar, params)
            overlay = bar
        } catch (_: Exception) {
            overlay = null
        }
    }

    fun executeCommand(command: String): String {
        if (!controlMode) return "Der Steuerungsmodus ist ausgeschaltet."
        val text = command.lowercase(Locale.GERMAN)

        if (text.contains("scrolle") || text.contains("weiter")) {
            return if (scrollUp()) "Ich scrolle weiter." else "Scrollen ist gerade nicht verfügbar."
        }
        if (text.contains("zurück")) {
            performGlobalAction(GLOBAL_ACTION_BACK)
            return "Zurück."
        }
        if (text.contains("lies") || text.contains("bildschirm") || text.contains("follower")) {
            val screen = readVisibleText()
            if (screen.isBlank()) return "Ich kann den sichtbaren Text dieser App gerade nicht auslesen."
            return if (text.contains("follower")) {
                val followerLine = screen.lines().firstOrNull { it.contains("follower", true) }
                followerLine ?: "Ich kann die Follower-Zahl im aktuell sichtbaren Bildschirmtext nicht eindeutig erkennen. Öffne bitte dein TikTok-Profil."
            } else {
                screen.take(1200)
            }
        }

        val packageName = when {
            text.contains("whatsapp") -> "com.whatsapp"
            text.contains("tiktok") -> "com.zhiliaoapp.musically"
            text.contains("snapchat") -> "com.snapchat.android"
            text.contains("einstellungen") -> "com.android.settings"
            text.contains("youtube") -> "com.google.android.youtube"
            text.contains("browser") || text.contains("chrome") -> "com.android.chrome"
            else -> null
        }
        if (packageName != null) {
            val launch = packageManager.getLaunchIntentForPackage(packageName)
                ?: return "Die App ist nicht installiert oder Android erlaubt das Öffnen gerade nicht."
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(launch)
            return "Ich öffne die App."
        }
        return "Diesen Befehl kann ich in dieser ersten Testversion noch nicht ausführen."
    }

    private fun scrollUp(): Boolean {
        val path = Path().apply {
            moveTo(resources.displayMetrics.widthPixels * 0.5f, resources.displayMetrics.heightPixels * 0.78f)
            lineTo(resources.displayMetrics.widthPixels * 0.5f, resources.displayMetrics.heightPixels * 0.30f)
        }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0, 450))
            .build()
        return dispatchGesture(gesture, null, null)
    }

    private fun readVisibleText(): String {
        val root = rootInActiveWindow ?: return ""
        val output = LinkedHashSet<String>()
        collectText(root, output)
        return output.joinToString("\n").take(4000)
    }

    private fun collectText(node: AccessibilityNodeInfo?, output: MutableSet<String>) {
        if (node == null || output.size > 120) return
        node.text?.toString()?.trim()?.takeIf { it.isNotEmpty() }?.let(output::add)
        node.contentDescription?.toString()?.trim()?.takeIf { it.isNotEmpty() }?.let(output::add)
        for (i in 0 until node.childCount) collectText(node.getChild(i), output)
    }

    override fun onDestroy() {
        stopControlMode()
        instance = null
        super.onDestroy()
    }

    companion object {
        @Volatile
        var instance: VexoraAccessibilityService? = null
            private set
    }
}
