# VEXORA iOS Security Lab

Neuer Projektzweck: kontrollierte, autorisierte Tests rund um Bildschirmzeit und iOS-Schutzmechanismen. Die frühere Kamera-/Alarm-App wurde durch eine eigenständige Sandbox ersetzt.

## Aktueller Stand
- Responsive Web-App/PWA mit Übersicht, Simulator, Sicherheitscheckliste und JSON-Prüfbericht.
- Simulierte Bildschirmzeit-Szenarien: normales Nutzungsverhalten, Tageslimit, Auszeit, Freigabeanforderung und abgelehnte nicht autorisierte Änderung.
- Testprotokoll bleibt lokal in der aktuellen Sitzung.
- Keine Kamera-, Mikrofon-, Discord-, Supabase- oder Tracking-Integration.
- Keine echte iPhone-Sperre wird verändert oder umgangen.

## Wichtige iOS-Grenze
Eine PWA kann Apples Bildschirmzeit nicht direkt steuern. Für eine echte, autorisierte iOS-Integration ist eine native iOS-App erforderlich. Apples Frameworks:
- FamilyControls: Autorisierung und Auswahl von Apps/Kategorien.
- ManagedSettings: autorisierte Einschränkungen verwalten.
- DeviceActivity: Nutzungsaktivitäten und Schwellenwerte überwachen.

Die Verfügbarkeit und nötigen Entitlements müssen in Apples Developer-Umgebung geprüft werden. Die App darf keine Schutzmechanismen heimlich umgehen oder ohne Zustimmung verändern.

## Projektstruktur
- index.html – Oberfläche
- style.css – Design und responsive Layout
- app.js – lokale Simulator- und Prüfbericht-Logik
- manifest.webmanifest / sw.js – PWA-Metadaten und Offline-Cache
- ios/VexoraLab/ContentView.swift – Startgerüst für eine native iOS-Oberfläche

## Starten
Die Web-App kann über GitHub Pages veröffentlicht werden. Lokal genügt ein statischer Webserver. Für native iOS-Entwicklung werden Xcode und ein Mac benötigt.
