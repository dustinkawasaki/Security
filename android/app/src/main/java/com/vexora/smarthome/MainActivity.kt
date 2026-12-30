package com.vexora.smarthome

import android.Manifest
import android.bluetooth.BluetoothDevice
import android.app.Activity
import android.app.AlertDialog
import android.widget.ScrollView
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.util.Locale

class MainActivity : Activity(), TextToSpeech.OnInitListener, VexoraMedicalBluetoothManager.Listener {
    private var recognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private lateinit var statusView: TextView
    private lateinit var resultView: TextView
    private lateinit var medicalBluetooth: VexoraMedicalBluetoothManager
    private val medicalDevices = LinkedHashMap<String, BluetoothDevice>()
    private val medicalScanHandler = Handler(Looper.getMainLooper())
    private var medicalPickerShown = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        tts = TextToSpeech(this, this)
        medicalBluetooth = VexoraMedicalBluetoothManager(this, this)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(32, 48, 32, 32)
            setBackgroundColor(0xFF090B14.toInt())
        }
        val title = TextView(this).apply {
            text = "VEXORA"
            textSize = 30f
            setTextColor(0xFFB99AFF.toInt())
            gravity = Gravity.CENTER
        }
        val subtitle = TextView(this).apply {
            text = "AI VOICE ASSISTANT · DEVICE CONTROL"
            textSize = 12f
            setTextColor(0xFFB8B8C8.toInt())
            gravity = Gravity.CENTER
        }
        statusView = TextView(this).apply {
            text = "Steuerung ist ausgeschaltet."
            textSize = 16f
            setTextColor(0xFFFFFFFF.toInt())
            setPadding(0, 36, 0, 20)
        }
        resultView = TextView(this).apply {
            text = "VEXORA ist bereit. Sprich mit ihr oder aktiviere „Hey VEXORA“."
            textSize = 15f
            setTextColor(0xFFD8D8E2.toInt())
            setPadding(0, 12, 0, 28)
        }

        root.addView(title)
        root.addView(subtitle)
        root.addView(statusView)
        root.addView(resultView)
        root.addView(makeButton("Bedienungshilfe einrichten") {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        })
        root.addView(makeButton("Steuerungsmodus aktivieren / stoppen") {
            val service = VexoraAccessibilityService.instance
            if (service == null) {
                resultView.text = "Aktiviere zuerst „VEXORA Handy-Steuerung“ in den Android-Bedienungshilfen."
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            } else {
                if (service.isControlModeActive()) {
                    service.stopControlMode()
                    statusView.text = "Steuerung ist ausgeschaltet."
                } else {
                    service.startControlMode()
                    statusView.text = "VEXORA steuert dein Handy."
                }
            }
        })
        root.addView(makeButton("Hey VEXORA im Hintergrund aktivieren") { enableWakeWord() })
        root.addView(makeButton("Hey VEXORA deaktivieren") { disableWakeWord() })
        root.addView(makeButton("Sprachbefehl sprechen") { listenOnce() })
        root.addView(makeButton("VEXORA Medical · Status ansehen") { showMedicalStatus() })
        root.addView(makeButton("Bluetooth-Messgerät suchen / verbinden") { requestMedicalBluetoothPermissions() })
        root.addView(makeButton("Messgerät trennen") {
            medicalBluetooth.disconnect()
            resultView.text = "Bluetooth-Messgerät getrennt."
        })
        root.addView(makeButton("Demo-Alarm testen") { testDemoAlarm() })
        root.addView(makeButton("Smart Home · Xbox · PC · TV") { showConnectionStatus() })
        root.addView(makeButton("Stopp") {
            VexoraAccessibilityService.instance?.stopControlMode()
            statusView.text = "Steuerung ist ausgeschaltet."
            resultView.text = "Steuerungsmodus beendet."
        })
        val scroll = ScrollView(this).apply { isFillViewport = true; addView(root) }
        setContentView(scroll)
        refreshStatus()
    }

    private fun makeButton(label: String, action: () -> Unit): Button =
        Button(this).apply {
            text = label
            isAllCaps = false
            setOnClickListener { action() }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = 12 }
        }




    private fun requestMedicalBluetoothPermissions() {
        val needed = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= 31) {
            if (checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.BLUETOOTH_SCAN)
            }
            if (checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.BLUETOOTH_CONNECT)
            }
        } else if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        if (needed.isNotEmpty()) {
            requestPermissions(needed.toTypedArray(), 43)
            return
        }
        beginMedicalScan()
    }

    private fun beginMedicalScan() {
        medicalDevices.clear()
        medicalPickerShown = false
        medicalBluetooth.startScan()
        resultView.text = "Suche nach kompatiblen Bluetooth-Pulsoximetern …"
    }

    private fun showMedicalDevices() {
        val devices = medicalDevices.values.toList()
        if (devices.isEmpty()) return
        val labels = devices.map { device ->
            val name = try { device.name ?: "Bluetooth-Messgerät" } catch (_: SecurityException) { "Bluetooth-Messgerät" }
            "$name · ${device.address}"
        }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle("Gefundene Bluetooth-Geräte")
            .setItems(labels) { _, which ->
                medicalBluetooth.connect(devices[which])
            }
            .setNegativeButton("Weiter suchen", null)
            .setNeutralButton("Suche stoppen") { _, _ -> medicalBluetooth.stopScan() }
            .show()
    }

    override fun onDeviceFound(device: BluetoothDevice, name: String) {
        runOnUiThread {
            medicalDevices[device.address] = device
            resultView.text = "Bluetooth-Gerät gefunden: $name. Sammle weitere Geräte …"
            if (!medicalPickerShown && !isFinishing) {
                medicalPickerShown = true
                medicalScanHandler.postDelayed({ if (!isFinishing && medicalDevices.isNotEmpty()) showMedicalDevices() }, 2500)
            }
        }
    }

    override fun onStatus(message: String) {
        runOnUiThread { resultView.text = message }
    }

    override fun onMeasurement(oxygenPercent: Double?, pulseBpm: Double?) {
        runOnUiThread {
            val oxygenText = oxygenPercent?.let { String.format(Locale.GERMANY, "%.1f %%", it) } ?: "nicht geliefert"
            val pulseText = pulseBpm?.let { String.format(Locale.GERMANY, "%.0f bpm", it) } ?: "nicht geliefert"
            resultView.text = "LIVE-DATEN VOM BLUETOOTH-MESSGERÄT\nSpO₂: $oxygenText\nPuls: $pulseText\n\nMesswerte des Geräts – keine medizinische Diagnose."
        }
    }

    private fun showMedicalStatus() {
        AlertDialog.Builder(this)
            .setTitle("VEXORA Medical · Vorschau")
            .setMessage(
                "STATUS: NOCH KEIN MESSGERÄT VERBUNDEN\n\n" +
                "Puls: keine Live-Daten\n" +
                "Sauerstoffsättigung: keine Live-Daten\n" +
                "Blutdruck: keine Live-Daten\n" +
                "Blutzucker: keine Live-Daten\n\n" +
                "Für echte Werte braucht VEXORA kompatible Messgeräte und eine geprüfte Schnittstelle. " +
                "Diese Vorschau ist keine medizinische Überwachung und kann keinen Notfall erkennen."
            )
            .setPositiveButton("Verstanden", null)
            .show()
    }

    private fun testDemoAlarm() {
        AlertDialog.Builder(this)
            .setTitle("VEXORA · DEMO-ALARM")
            .setMessage("Das ist nur ein Funktionstest. Es wurden keine Vitaldaten gemessen und kein echter medizinischer Alarm ausgelöst.")
            .setPositiveButton("Alarm vorlesen") { _, _ ->
                speak("Achtung. Dies ist ein VEXORA Demo Alarm. Es liegen keine echten Messdaten vor.")
                resultView.text = "Demo-Alarm wurde ausgelöst. Keine echte Messung."
            }
            .setNegativeButton("Abbrechen", null)
            .show()
    }

    private fun showConnectionStatus() {
        AlertDialog.Builder(this)
            .setTitle("VEXORA · Verbindungen")
            .setMessage(
                "ANDROID: Sprachsteuerung als Prototyp\n" +
                "SMART HOME: Noch kein Hub verbunden\n" +
                "XBOX: Noch nicht verbunden\n" +
                "PC: Companion-App erforderlich\n" +
                "FERNSEHER: Kompatible Geräte-Schnittstelle erforderlich\n\n" +
                "Nicht verbundene Geräte werden nicht als online angezeigt."
            )
            .setPositiveButton("OK", null)
            .show()
    }

    private fun enableWakeWord() {
        if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(this)) {
            resultView.text = "Dieses Android-Gerät bietet aktuell keine Offline-Spracherkennung. Der lokale Hey-VEXORA-Test kann deshalb nicht gestartet werden."
            return
        }
        val needed = mutableListOf(Manifest.permission.RECORD_AUDIO)
        if (needed.any { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }) {
            requestPermissions(needed.toTypedArray(), 42)
            return
        }
        val intent = Intent(this, VexoraWakeWordService::class.java)
        try {
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent) else startService(intent)
            resultView.text = "VEXORA-Sprachaktivierung wurde gestartet. In der Statusleiste bleibt eine Mikrofon-Benachrichtigung sichtbar."
        } catch (_: Exception) {
            resultView.text = "Android hat den Mikrofon-Dienst nicht gestartet. Öffne VEXORA und versuche es erneut."
        }
    }

    private fun disableWakeWord() {
        stopService(Intent(this, VexoraWakeWordService::class.java))
        resultView.text = "Die Hey-VEXORA-Sprachaktivierung wurde beendet."
    }

    private fun listenOnce() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 41)
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            resultView.text = "Die Android-Spracherkennung ist auf diesem Gerät nicht verfügbar."
            return
        }
        recognizer?.destroy()
        recognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    resultView.text = "Ich höre zu …"
                }
                override fun onResults(results: Bundle?) {
                    val command = results
                        ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull().orEmpty()
                    if (command.isBlank()) {
                        resultView.text = "Ich habe keinen Befehl erkannt."
                    } else {
                        resultView.text = "Du: $command"
                        handleCommand(command)
                    }
                }
                override fun onError(error: Int) {
                    resultView.text = "Spracherkennung beendet (Fehler $error). Versuche es erneut."
                }
                override fun onBeginningOfSpeech() {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onRmsChanged(rmsdB: Float) {}
            })
            startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
            })
        }
    }

    private fun handleCommand(command: String) {
        val service = VexoraAccessibilityService.instance
        val normalized = command.lowercase(Locale.GERMAN)
        if (normalized.contains("steuer mein handy") || normalized.contains("steuerung starten")) {
            if (service == null) {
                resultView.text = "Bitte aktiviere zuerst die VEXORA-Bedienungshilfe."
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            } else {
                service.startControlMode()
                statusView.text = "VEXORA steuert dein Handy."
                speak("Steuerungsmodus aktiviert.")
            }
            return
        }
        if (normalized == "stopp" || normalized.contains("steuerung stoppen")) {
            service?.stopControlMode()
            statusView.text = "Steuerung ist ausgeschaltet."
            speak("Steuerung beendet.")
            return
        }
        if (service == null || !service.isControlModeActive()) {
            resultView.text = "Aktiviere zuerst den Steuerungsmodus."
            return
        }
        val answer = service.executeCommand(command)
        resultView.text = answer
        speak(answer)
    }

    private fun speak(text: String) {
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "vexora-response")
    }

    private fun refreshStatus() {
        statusView.text = if (VexoraAccessibilityService.instance?.isControlModeActive() == true) {
            "VEXORA steuert dein Handy."
        } else {
            "Steuerung ist ausgeschaltet."
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) tts?.language = Locale.GERMAN
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 41 && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
            listenOnce()
        }
        if (requestCode == 43) {
            val granted = permissions.indices.all { grantResults.getOrNull(it) == PackageManager.PERMISSION_GRANTED }
            if (granted) beginMedicalScan()
            else resultView.text = "Ohne Bluetooth-Berechtigung kann VEXORA keine Messgeräte suchen."
        }
        if (requestCode == 42) {
            val micGranted = permissions.indices.any {
                permissions[it] == Manifest.permission.RECORD_AUDIO &&
                    grantResults.getOrNull(it) == PackageManager.PERMISSION_GRANTED
            }
            if (micGranted) enableWakeWord()
            else resultView.text = "Ohne Mikrofonfreigabe kann VEXORA nicht auf das Aktivierungswort hören."
        }
    }

    override fun onDestroy() {
        recognizer?.destroy()
        medicalScanHandler.removeCallbacksAndMessages(null)
        medicalBluetooth.disconnect()
        tts?.shutdown()
        super.onDestroy()
    }
}
