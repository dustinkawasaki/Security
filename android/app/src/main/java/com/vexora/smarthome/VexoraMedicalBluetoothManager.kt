package com.vexora.smarthome

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothProfile
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.content.Context
import android.os.Build
import java.util.UUID

/**
 * Reads the Bluetooth SIG Pulse Oximeter Service (0x1822) and its
 * Pulse Oximeter Measurement characteristic (0x2A5F), when a device exposes them.
 * Vendor-specific watches and oximeters may require their own SDK/app integration.
 */
class VexoraMedicalBluetoothManager(
    context: Context,
    private val listener: Listener
) {
    interface Listener {
        fun onDeviceFound(device: BluetoothDevice, name: String)
        fun onStatus(message: String)
        fun onMeasurement(oxygenPercent: Double?, pulseBpm: Double?)
    }

    private val appContext = context.applicationContext
    private val bluetoothManager = appContext.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager
    private var gatt: BluetoothGatt? = null
    private val seen = LinkedHashMap<String, BluetoothDevice>()

    private val scanCallback = object : ScanCallback() {
        override fun onScanResult(callbackType: Int, result: ScanResult) {
            val device = result.device ?: return
            val key = device.address ?: return
            if (seen.containsKey(key)) return
            seen[key] = device
            val name = try { device.name ?: result.scanRecord?.deviceName ?: "Bluetooth-Messgerät" }
                catch (_: SecurityException) { "Bluetooth-Messgerät" }
            listener.onDeviceFound(device, name)
        }

        override fun onScanFailed(errorCode: Int) {
            listener.onStatus("Bluetooth-Suche fehlgeschlagen (Code $errorCode).")
        }
    }

    @SuppressLint("MissingPermission")
    fun startScan() {
        val adapter = bluetoothManager.adapter
        if (adapter == null || !adapter.isEnabled) {
            listener.onStatus("Bluetooth ist ausgeschaltet.")
            return
        }
        seen.clear()
        val scanner = adapter.bluetoothLeScanner
        if (scanner == null) {
            listener.onStatus("Bluetooth LE ist auf diesem Gerät nicht verfügbar.")
            return
        }
        try {
            scanner.startScan(scanCallback)
            listener.onStatus("Suche nach Bluetooth-Messgeräten …")
        } catch (_: SecurityException) {
            listener.onStatus("Bluetooth-Berechtigung fehlt.")
        } catch (e: Exception) {
            listener.onStatus("Bluetooth-Suche konnte nicht starten: ${e.message ?: "unbekannter Fehler"}")
        }
    }

    @SuppressLint("MissingPermission")
    fun stopScan() {
        try { bluetoothManager.adapter?.bluetoothLeScanner?.stopScan(scanCallback) } catch (_: Exception) {}
    }

    @SuppressLint("MissingPermission")
    fun connect(device: BluetoothDevice) {
        stopScan()
        try {
            listener.onStatus("Verbinde mit Messgerät …")
            gatt?.close()
            gatt = if (Build.VERSION.SDK_INT >= 23) {
                device.connectGatt(appContext, false, gattCallback, BluetoothDevice.TRANSPORT_LE)
            } else {
                device.connectGatt(appContext, false, gattCallback)
            }
        } catch (_: SecurityException) {
            listener.onStatus("Bluetooth-Verbindungsberechtigung fehlt.")
        } catch (e: Exception) {
            listener.onStatus("Verbindung fehlgeschlagen: ${e.message ?: "unbekannter Fehler"}")
        }
    }

    private val gattCallback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
            if (status != BluetoothGatt.GATT_SUCCESS) {
                listener.onStatus("Bluetooth-Verbindung fehlgeschlagen (Code $status).")
                g.close()
                return
            }
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                listener.onStatus("Verbunden. Suche nach dem standardisierten Pulsoximeter-Dienst …")
                g.discoverServices()
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                listener.onStatus("Messgerät getrennt.")
                g.close()
            }
        }

        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            if (status != BluetoothGatt.GATT_SUCCESS) {
                listener.onStatus("Geräte-Dienste konnten nicht gelesen werden.")
                return
            }
            val service = g.getService(POX_SERVICE)
            val characteristic = service?.getCharacteristic(POX_MEASUREMENT)
            if (characteristic == null) {
                listener.onStatus("Verbunden, aber kein standardisierter Pulsoximeter-Messkanal gefunden. Hersteller-Schnittstelle nötig.")
                return
            }
            try {
                g.setCharacteristicNotification(characteristic, true)
                val descriptor = characteristic.getDescriptor(CCCD)
                if (descriptor == null) {
                    listener.onStatus("Messkanal gefunden, aber Benachrichtigungen werden nicht unterstützt.")
                    return
                }
                if (Build.VERSION.SDK_INT >= 33) {
                    g.writeDescriptor(descriptor, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)
                } else {
                    @Suppress("DEPRECATION")
                    descriptor.value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                    @Suppress("DEPRECATION")
                    g.writeDescriptor(descriptor)
                }
                listener.onStatus("Messgerät verbunden. Warte auf Messdaten …")
            } catch (_: SecurityException) {
                listener.onStatus("Bluetooth-Berechtigung zum Lesen fehlt.")
            }
        }

        override fun onCharacteristicChanged(
            g: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray
        ) {
            if (characteristic.uuid == POX_MEASUREMENT) parseMeasurement(value)
        }

        @Suppress("DEPRECATION")
        override fun onCharacteristicChanged(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
            if (Build.VERSION.SDK_INT < 33 && characteristic.uuid == POX_MEASUREMENT) {
                parseMeasurement(characteristic.value ?: return)
            }
        }
    }

    private fun parseMeasurement(data: ByteArray) {
        if (data.size < 5) {
            listener.onStatus("Ungültiges Messdatenpaket vom Gerät erhalten.")
            return
        }
        val flags = data[0].toInt() and 0xFF
        val oxygen = decodeSfloat(data, 1)
        val pulse = decodeSfloat(data, 3)
        val validOxygen = oxygen?.takeIf { it in 0.0..100.0 }
        val validPulse = pulse?.takeIf { it in 20.0..250.0 }
        listener.onMeasurement(validOxygen, validPulse)
        if (validOxygen == null && validPulse == null) {
            listener.onStatus("Das Gerät hat keine gültigen SpO₂-/Pulswerte geliefert (Flags $flags).")
        }
    }

    private fun decodeSfloat(data: ByteArray, offset: Int): Double? {
        if (data.size < offset + 2) return null
        val raw = (data[offset].toInt() and 0xFF) or ((data[offset + 1].toInt() and 0xFF) shl 8)
        val mantissaRaw = raw and 0x0FFF
        val mantissa = if ((mantissaRaw and 0x0800) != 0) mantissaRaw - 0x1000 else mantissaRaw
        val exponentRaw = (raw shr 12) and 0x0F
        val exponent = if ((exponentRaw and 0x08) != 0) exponentRaw - 0x10 else exponentRaw
        if (mantissaRaw == 0x07FE || mantissaRaw == 0x07FF || mantissaRaw == 0x0800 ||
            mantissaRaw == 0x0801 || mantissaRaw == 0x0802) return null
        return mantissa * Math.pow(10.0, exponent.toDouble())
    }

    @SuppressLint("MissingPermission")
    fun disconnect() {
        stopScan()
        try { gatt?.disconnect(); gatt?.close() } catch (_: Exception) {}
        gatt = null
    }

    companion object {
        private val POX_SERVICE = UUID.fromString("00001822-0000-1000-8000-00805f9b34fb")
        private val POX_MEASUREMENT = UUID.fromString("00002a5f-0000-1000-8000-00805f9b34fb")
        private val CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
    }
}
