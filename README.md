# VEXORA SECURITY

Private Kamera- und Alarmzentrale mit lokaler Camera-Engine-Adapterarchitektur.

## Zielgerät
Vom Nutzer bestätigtes Amazon-Produktdatenblatt:
- Marke: XIAOVV
- Modellname: XIAOVV-R1-EU
- WLAN: 802.11 b/g/n
- Auflösung: 2K; Bildsensor laut Produkttext 1/2,7 Zoll
- Solarpanel und integrierter 9000-mAh-Akku
- PIR-Bewegungserkennung, beworbene Reichweite bis zu 10 m
- Zwei-Wege-Audio, Nachtsicht, wetterfestes Gehäuse

Das Datenblatt bestätigt die beworbenen Funktionen, aber nicht die lokale Steuer-API, RTSP/ONVIF-Unterstützung, Ports, Verschlüsselung oder ein LAN-Ereignisprotokoll. Kein herstellerspezifischer Treiber wird ohne diese Angaben behauptet.

## Enthalten
- Responsive Security-Dashboard, Kamera-Verwaltung und lokales Ereignisprotokoll
- Vollbild-Alarmansicht mit rotem Warnbildschirm und Bestätigung bei App-Aktivität
- Testalarm (klar als Demo gekennzeichnet; kein echter PIR-Trigger)
- 64-stelliger kryptografisch zufälliger Einrichtungs-Code, SHA-256-Prüfwert und Token-Widerruf
- Service-Worker für statische Offline-App-Dateien
- camera-engine.js: Adapter-Vertrag für Livebild, Mikrofon, Gegensprechen, PIR, Kamera-Piepton und Privatsphäre-Modus

## Solar-Standby und lokaler Alarm
Die offizielle XIAOVV-FAQ beschreibt für solarbetriebene Kameras einen Low-Power-Standby: Das Hauptmodul kann abgeschaltet sein, während ein Kommunikationsmodul aktiv bleibt; PIR oder Remote-Wakeup wecken die Kamera zur Ereignisaufnahme, danach kehrt sie in den Standby zurück. Im Battery-Saving-Modus kann PIR-Wakeup deaktiviert sein. Ob genau das Modell R1-EU dieselbe Firmware-Logik nutzt, muss am Gerät geprüft werden.

Ein rein lokaler Alarm auf einem Android-Handy setzt voraus, dass die Kamera ein lokales Ereignis an einen laufenden Empfänger senden kann. Die Produktangaben belegen diesen LAN-Ereigniskanal nicht. Eine Webseite oder ein Service Worker kann keine dauerhaft laufende Kamera-LAN-Verbindung garantieren. Für geschlossene App-Situationen ist eine native Android-Komponente oder ein lokaler Hub nötig; ein Remote-Push-Dienst wäre nicht rein lokal.

## Echte Kamera-Funktionen
Ein Treiber muss die konkrete lokale API des Modells implementieren und darf nur bestätigte Fähigkeiten freigeben. Bis dahin sind Hardware-Steuerungen in der Oberfläche absichtlich gesperrt.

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

## VEXORA Bot – einseitige Discord-Meldungen
Discord-Ereignismeldungen sind in der Web-App vorübergehend deaktiviert. Der aktuelle Worker verlangt noch einen gemeinsamen HMAC-Schlüssel. Dieser wird aus Sicherheitsgründen nicht mehr im Browser gespeichert oder gesendet. Die Funktion darf erst nach einer serverseitigen Supabase-JWT-Prüfung im Worker wieder aktiviert werden. Erlaubte Ereignisse: `motion`, `camera_offline`, `camera_online`, `battery_low`, `security_update`, `test_alarm`. Es gibt keine API für Bilder, Audio, Livebild oder Kamerasteuerung.

1. In VEXORA Security unter Einstellungen die Worker-URL `https://vexora-discord.dustinleon11.workers.dev/api/security/event` eintragen.
2. Einmaligen 64-stelligen Schlüssel erzeugen und sicher kopieren.
3. Den Schlüssel als Cloudflare Worker-Secret `VEXORA_SECURITY_EVENT_SECRET` setzen.
4. Im Worker die feste Empfänger-ID `VEXORA_SECURITY_ALERT_USER_ID` setzen und sicherstellen, dass `DISCORD_BOT_TOKEN` eingerichtet ist.
5. In der App den Test senden.

Es wird kein gemeinsamer HMAC-Schlüssel und kein Supabase-Bearer-Token aus dem Browser gesendet. Der Worker muss vor Reaktivierung ein Supabase-Bearer-Token serverseitig prüfen, den Besitzer begrenzen, Ereignistypen allowlisten, Eingaben begrenzen und Wiederholungen anhand der Ereignis-ID ablehnen. Die Meldung enthält nur Ereignistyp, Kameraname und kurzen Text. Keine URLs, Bilder, Audio-Daten, Kamera-Zugangsdaten oder Steuerbefehle. Die Discord-Verbindung ist ein zusätzlicher externer Meldungskanal; die Kamera-Steuerung bleibt davon getrennt.


## Supabase Security-Projekt (aktueller Ausbau)

Das separate Supabase-Projekt `VEXORA-Security` liegt in der EU-Region Frankfurt. Die Web-App nutzt ausschließlich die öffentliche Publishable-Key-Schnittstelle für Supabase Auth und die kontogeschützte Geräteverwaltung. Ein Supabase-Secret-/Service-Role-Key wird nicht in die Website eingebaut.

- E-Mail-Konto erstellen/anmelden/abmelden über Supabase Auth.
- Sitzung wird nur im `sessionStorage` des aktuellen Browser-Tabs gehalten; Passwörter werden nicht in VEXORA gespeichert.
- Geräteidentitäten werden lokal mit dem bestehenden Web-Crypto-Modul erzeugt. An Supabase geht nur das öffentliche Identitätspaket samt Fingerprint.
- Neue Geräte werden zunächst `pending`; der Kontoinhaber kann sie bewusst freigeben oder widerrufen.
- Datenbanktabellen sind mit RLS geschützt. Die Geräteaktionen verwenden SECURITY INVOKER statt breit ausführbarer SECURITY DEFINER-Funktionen.
- Verschlüsselte Medien-Chunks sind als Datenbankschema vorbereitet, werden von der App aber noch nicht übertragen oder entschlüsselt.

**Statusgrenze:** Die Supabase-Anmeldung und das öffentliche Geräteverzeichnis sind integriert. Das ist noch keine vollständige Geräte-zu-Geräte-Kopplung und keine Ende-zu-Ende-verschlüsselte Kameraübertragung. Dafür fehlen insbesondere die bestätigte Kamera-/Gateway-Schnittstelle, ein vollständiger Pairing-Ablauf, Richtungs-Schlüssel, Replay-Schutz und Hardwaretests.


## Geräte- und Protokolladapter (Vorbereitung)

Die Geräteliste kennt jetzt folgende mögliche Transportfamilien: ONVIF, RTSP/RTP, WebRTC, lokale HTTPS-APIs, MQTT über TLS, Zigbee, Z-Wave, Matter, Bluetooth, Hersteller-Gateways und vorhandene Meldekontakte. Diese Einträge sind zunächst ein Kompatibilitätskatalog und keine aktivierten Treiber.

- ONVIF ist ein standardisiertes Geräte-/Dienstmodell für kompatible IP-Sicherheitsgeräte; die konkreten Profile und Funktionen müssen am Modell geprüft werden.
- RTSP/RTP ist ein möglicher Medien-Zulieferweg. Browser können RTSP nicht nativ zuverlässig wiedergeben; dafür ist ein lokaler Gateway nötig, der den Stream nur nach erfolgreicher Authentifizierung in einen unterstützten, verschlüsselten Transport überführt.
- WebRTC ist als Zieltransport für Livebild und Audio vorgesehen. TLS allein ist keine Ende-zu-Ende-Verschlüsselung; die Schlüssel müssen zwischen den autorisierten Endpunkten ausgehandelt und geschützt werden.
- MQTT über TLS ist für Status- und Ereignisnachrichten vorgesehen, nicht als Ersatz für die eigenständige Alarmfunktion eines Rauchmelders.
- Zigbee, Z-Wave und Matter benötigen jeweils kompatible Funkhardware bzw. einen passenden Controller/Gateway.

Es gibt weiterhin keinen generischen Treiber, der beliebige Kameras oder Alarmanlagen automatisch verbinden kann. Unbekannte oder nicht authentifizierte Protokolle bleiben deaktiviert. Für das XIAOVV-R1-EU-Modell sind ONVIF, RTSP, lokale Ereignisse und eine lokale Steuer-API weiterhin unbestätigt; erst das konkrete Gerät und seine Firmware können das klären.

**Sicherheitsregel:** Ein Rauchmelder muss eigenständig und unabhängig von VEXORA alarmieren können. VEXORA darf Ereignisse ergänzen und anzeigen, aber keinen zertifizierten Melder ersetzen oder dessen Alarmfunktion abschalten.
