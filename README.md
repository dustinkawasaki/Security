# VEXORA Security – PWA

Die Root-Anwendung ist eine neu aufgebaute, mobile-first Progressive Web App.

## Funktionen in dieser Version
- Neue responsive VEXORA-Security-Oberfläche und neues App-Symbol.
- Navigation zwischen Übersicht, Geräte, Bluetooth, Sicherheitszentrale und Einstellungen.
- Lokale Geräteeinträge mit Speicherung im Browser.
- Web Bluetooth: Verbindung zu Geräten, die den standardisierten Bluetooth SIG Pulse Oximeter Service (0x1822) und die Measurement Characteristic (0x2A5F) bereitstellen.
- PWA-Manifest und Offline-Caching.

## Grenzen
- Ein lokal eingetragenes Gerät ist nicht automatisch verbunden.
- Web Bluetooth benötigt HTTPS und einen kompatiblen Browser. Unterstützung ist je nach Plattform unterschiedlich.
- Viele Smartwatches und Pulsoximeter verwenden Herstellerprotokolle. Diese benötigen separate Adapter und sind nicht automatisch kompatibel.
- Kamera, Smart Home, Xbox, PC, TV und VEXORA AI sind noch nicht angebunden. Sie werden ausdrücklich als nicht verbunden bzw. nicht aktiv angezeigt.
- Diese App ist kein Medizinprodukt und darf nicht als medizinische Überwachung oder Notfallalarm verwendet werden.

## Veröffentlichung
GitHub Pages kann die PWA aus dem Repository-Root bereitstellen. Nach einem Update ggf. die alte PWA schließen und Website-Daten/Cache neu laden, damit der neue Service Worker aktiv wird.
