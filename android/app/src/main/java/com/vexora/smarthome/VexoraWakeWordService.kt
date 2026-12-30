package com.vexora.smarthome

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import java.util.Locale

/**
 * Opt-in wake phrase prototype. Uses Android's on-device SpeechRecognizer where available.
 * This is not a privileged DSP hotword implementation and is not guaranteed to stay alive
 * under every OEM battery policy or while the device is locked.
 */
class VexoraWakeWordService : Service(), TextToSpeech.OnInitListener {
    private val handler = Handler(Looper.getMainLooper())
    private var recognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var waitingForCommand = false
    private var listening = false
    private var restarting = false
    @Volatile private var stopped = false

    override fun onCreate() {
        super.onCreate()
        tts = TextToSpeech(this, this)
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }
        if (!isOfflineSpeechAvailable()) {
            stopSelf()
            return START_NOT_STICKY
        }
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
        beginListening()
        return START_STICKY
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val channel = NotificationChannel(CHANNEL_ID, "VEXORA Sprachaktivierung", NotificationManager.IMPORTANCE_LOW)
            channel.description = "Zeigt an, wenn VEXORA auf das Aktivierungswort wartet."
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val open = PendingIntent.getActivity(this, 1, Intent(this, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 2, Intent(this, VexoraWakeWordService::class.java).setAction(ACTION_STOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return if (Build.VERSION.SDK_INT >= 26) {
            Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle("VEXORA hört auf „Hey VEXORA“")
                .setContentText("Mikrofon aktiv · Tippe auf STOPP, um die Sprachaktivierung zu beenden.")
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(Notification.Action.Builder(android.R.drawable.ic_media_pause, "STOPP", stop).build())
                .build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle("VEXORA hört auf „Hey VEXORA“")
                .setContentText("Mikrofon aktiv")
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(android.R.drawable.ic_media_pause, "STOPP", stop)
                .build()
        }
    }

    private fun isOfflineSpeechAvailable(): Boolean = Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this)

    private fun beginListening() {
        if (listening || stopped) return
        if (!isOfflineSpeechAvailable()) {
            stopSelf()
            return
        }
        recognizer?.destroy()
        recognizer = if (Build.VERSION.SDK_INT >= 31) SpeechRecognizer.createOnDeviceSpeechRecognizer(this) else return
        recognizer?.apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: android.os.Bundle?) { listening = true; restarting = false }
                override fun onResults(results: android.os.Bundle?) {
                    listening = false
                    val phrase = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                    processPhrase(phrase)
                    scheduleRestart(350)
                }
                override fun onError(error: Int) {
                    listening = false
                    scheduleRestart(700)
                }
                override fun onBeginningOfSpeech() {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() { listening = false }
                override fun onEvent(eventType: Int, params: android.os.Bundle?) {}
                override fun onPartialResults(partialResults: android.os.Bundle?) {}
                override fun onRmsChanged(rmsdB: Float) {}
            })
            try {
                startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
                    putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                })
            } catch (_: Exception) {
                listening = false
                scheduleRestart(1500)
            }
        }
    }

    private fun processPhrase(raw: String) {
        val phrase = raw.lowercase(Locale.GERMAN).replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")
        if (!waitingForCommand) {
            val wakePhraseFound = phrase.contains("hey vexora") || phrase.contains("hey vexorra")
            if (!wakePhraseFound) return
            val remainder = raw.substringAfter("vexora", "").trim().trim(',', '.', '!', '?')
            if (remainder.isBlank()) {
                waitingForCommand = true
                speak("Ja? Ich höre zu.")
            } else {
                runUserCommand(remainder)
            }
            return
        }
        waitingForCommand = false
        runUserCommand(raw)
    }

    private fun runUserCommand(raw: String) {
        val phrase = raw.lowercase(Locale.GERMAN)
        if (phrase.contains("stopp") || phrase.contains("abbrechen")) {
            VexoraAccessibilityService.instance?.stopControlMode()
            speak("Okay, abgebrochen.")
            return
        }
        val service = VexoraAccessibilityService.instance
        if (service == null) {
            speak("Bitte aktiviere zuerst die VEXORA Bedienungshilfe.")
            return
        }
        if (phrase.contains("steuer mein handy") || phrase.contains("handy steuern")) {
            service.startControlMode()
            speak("Steuerungsmodus aktiviert.")
            return
        }
        if (!service.isControlModeActive()) service.startControlMode()
        val answer = service.executeCommand(raw)
        speak(answer)
    }

    private fun scheduleRestart(delay: Long) {
        if (restarting || stopped) return
        restarting = true
        handler.postDelayed({
            restarting = false
            beginListening()
        }, delay)
    }

    private fun speak(text: String) {
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "vexora-wake-response")
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) tts?.language = Locale.GERMAN
    }

    override fun onDestroy() {
        stopped = true
        handler.removeCallbacksAndMessages(null)
        recognizer?.destroy()
        recognizer = null
        tts?.shutdown()
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val ACTION_STOP = "com.vexora.smarthome.STOP_WAKE_WORD"
        private const val CHANNEL_ID = "vexora_wake_word"
        private const val NOTIFICATION_ID = 8241
    }
}
