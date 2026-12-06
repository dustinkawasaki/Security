# VEXORA SECURITY

Private Kamera- und Alarmzentrale mit lokaler Camera-Engine-Adapterarchitektur.

## Enthalten
- Responsive Security-Dashboard, Kamera-Verwaltung und lokales Ereignisprotokoll
- Vollbild-Alarmansicht mit rotem Warnbildschirm und Bestätigung bei App-Aktivität
- Testalarm (klar als Demo gekennzeichnet; kein echter PIR-Trigger)
- 64-stelliger kryptografisch zufälliger Einrichtungs-Code, SHA-256-Prüfwert und Token-Widerruf
- Service-Worker für statische Offline-App-Dateien
- camera-engine.js: Adapter-Vertrag für Livebild, Mikrofon, Gegensprechen, PIR, Kamera-Piepton und Privatsphäre-Modus

## Echte Kamera-Funktionen
Die Engine erfindet keine Geräteprotokolle. Ein Treiber muss die konkrete lokale API des Kameramodells implementieren und darf nur bestätigte Fähigkeiten freigeben. Bis dahin sind die Hardware-Steuerungen in der Oberfläche absichtlich gesperrt.

Das XIAOVV-Produkt ist anhand des Produktnamens im Screenshot nicht eindeutig einem Modell zuzuordnen. XIAOVV-Modelle nutzen teils App-basierte Verbindungen; ein offizieller RTSP-Pfad wird nicht allgemein dokumentiert. Deshalb sind Livebild, lokale PIR-Ereignisse und Zwei-Wege-Audio nicht pauschal über eine generische Browser-App steuerbar. Sie müssen am exakten Modell geprüft werden.

## Alarm im Hintergrund
Eine Webseite kann einen Alarmbildschirm und Ton nur anzeigen, solange sie aktiv ausgeführt wird. Ein Service Worker ist kein dauerhaft laufender Prozess und kann keine beliebige Kamera-LAN-Verbindung offen halten, um bei geschlossener App zuverlässig aufzuwachen. Für einen Alarm bei vollständig geschlossener App braucht es eine native Android-Komponente (z. B. einen geeigneten Foreground Service mit Nutzerfreigabe) oder einen lokalen Hub, der Ereignisse empfängt und das Handy über einen unterstützten Zustellweg alarmiert. Eine Remote-Push-Infrastruktur wäre nicht rein lokal.

## Datenschutz-Grenzen
- Kein Cloud-Kamera-Endpunkt und keine Analyse-/Tracking-Skripte eingebaut.
- Die Website-Dateien selbst werden beim Aufruf von GitHub Pages vom GitHub-Host geladen. Für vollständig lokale Bereitstellung müssen die statischen Dateien im Heimnetz gehostet werden.
- LocalStorage ist nicht gleichbedeutend mit sicherem Gerätespeicher.
- Für sichere Kamera-Verbindungen sind TLS/DTLS bzw. SRTP, Geräteauthentifizierung, Schlüsselrotation und sichere Schlüsselablage erforderlich; der aktuelle 64-Zeichen-Code ist noch kein Kamera-Kopplungsprotokoll.

## Dateien
- index.html: App-Oberfläche und Alarmansicht
- camera-engine.js: lokaler Kamera-Adapter-Vertrag
- manifest.webmanifest: PWA-Metadaten
- sw.js: Offline-Cache
