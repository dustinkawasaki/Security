# VEXORA SECURITY

Private Kamera- und Alarmzentrale als lokale Web-App.

## Aktueller Stand

Diese Version ersetzt den bisherigen Vexora-City-Spielprototyp vollständig. Sie enthält eine responsive Oberfläche für:
- Kamera-Liste und Geräteverwaltung
- Ereignisprotokoll
- lokale Test-Bewegungsmeldung mit Testton
- Browser-Benachrichtigungsberechtigung
- einmaligen 64-stelligen Sicherheitstoken (32 kryptografisch zufällige Bytes)
- SHA-256-Prüfwert statt Speicherung des Token-Klartexts
- Token-Widerruf mit Eingabe des bisherigen Tokens
- lokale Datenspeicherung und JSON-Export

## Wichtige technische Grenze

Die App-Oberfläche ist noch **nicht** mit einer realen Kamera verbunden. Kameraeinträge sind zunächst Platzhalter. Livebild, Zwei-Wege-Audio, echte PIR-Bewegungsmeldungen und Alarmzustellung benötigen eine unterstützte lokale Schnittstelle der Kamera (z. B. dokumentierte lokale API, ONVIF/RTSP oder einen kompatiblen lokalen Gateway-Dienst). WLAN allein reicht nicht aus. Das konkrete XIAOVV-Modell muss darauf geprüft werden.

Es werden keine Kamera- oder Ereignisdaten an einen Vexora-Cloud-Dienst gesendet, weil ein solcher Dienst in dieser Version nicht vorhanden ist. Die Website-Dateien selbst werden beim Aufruf von GitHub Pages geladen. Für vollständig lokale Bereitstellung müssen die Dateien im eigenen LAN bzw. auf dem eigenen Gerät gehostet werden.

Push-Benachrichtigungen bei geschlossener App benötigen normalerweise einen Push-Dienst. Das ist nicht Bestandteil dieser strikt lokal gedachten ersten Version. Browser-Benachrichtigungen funktionieren nur, solange der Browser die App ausführen kann und eine Berechtigung erteilt wurde.

## Sicherheitshinweise

- Der Token wird einmalig erzeugt und nicht im Klartext gespeichert.
- Der Hash ist ein lokaler Browser-Prüfwert, noch kein echter Kamera-Authentifizierungsmechanismus.
- Token-Reset verlangt den bisherigen Token. Bei Verlust ist in dieser Vorschau keine sichere Wiederherstellung möglich.
- LocalStorage ist nicht gegen ein kompromittiertes Gerät oder ein bösartiges Browserprofil geschützt.
- Keine Passwörter, öffentlichen Kamera-Links oder Zugangsdaten in die Kamera-Notizfelder eintragen.

## Start

GitHub Pages kann die statische Oberfläche veröffentlichen. Alternativ die Dateien über einen lokalen Webserver mit HTTPS im Heimnetz bereitstellen. Für den Zugriff auf lokale Kameras muss der Browser die Verbindung erlauben; Mixed-Content- und CORS-Regeln können lokale HTTP-Kamera-APIs blockieren.

## Dateien

- `index.html` – App-Oberfläche und lokale Logik
- `manifest.webmanifest` – PWA-Metadaten
- `sw.js` – Offline-Cache der statischen App

Keine externen JavaScript-Bibliotheken, Schriftarten, Tracking-Skripte oder Analyse-Dienste.
