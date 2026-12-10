# VEXORA SECURITY

Private Kamera- und Alarmzentrale mit lokaler Camera-Engine-Adapterarchitektur.

## Zielgerät
Gerätehinweis (Stand 10.12.2026): Auf der Kameraverpackung ist die V380-PRO-App-Umgebung zu erkennen. Das genaue Kameramodell, der Chipsatz und die Firmware sind noch nicht verifiziert. Ältere Produktdaten zu XIAOVV-R1-EU dürfen deshalb nicht als bestätigte Beschreibung der aktuell gelieferten Kamera behandelt werden.

Die Verpackungs-/App-Marke bestätigt weder eine lokale Steuer-API noch RTSP/ONVIF, Ports, Verschlüsselung, Gegensprechen oder ein LAN-Ereignisprotokoll. VEXORA löst daher derzeit keinen Kamera-Piepton aus und ändert nicht die Sprachausgabe der Kamera. Kein herstellerspezifischer Treiber wird ohne Modell- und Protokollnachweis aktiviert.

## Enthalten
- Responsive Security-Dashboard, Kamera-Verwaltung und lokales Ereignisprotokoll
- Vollbild-Alarmansicht mit rotem Warnbildschirm und Bestätigung bei App-Aktivität
- Deutsche Alarmzentrale mit den Modi „Stiller Alarm“ und „Akustischer Alarm“, Überwachungsmodi Zuhause/Abwesend/Nacht/Deaktiviert sowie manueller Alarm
- Bewegungsreaktion konfigurierbar: nur Benachrichtigung oder VEXORA-App-Alarm (nur bei scharfgeschaltetem System und eingehendem, verifiziertem Ereignis)
- 64-stelliger kryptografisch zufälliger Einrichtungs-Code, SHA-256-Prüfwert und Token-Widerruf
- Service-Worker für statische Offline-App-Dateien
- camera-engine.js: Adapter-Vertrag für Livebild, Mikrofon, Gegensprechen, PIR, Kamera-Piepton und Privatsphäre-Modus

## Solar-Standby und lokaler Alarm
Die offizielle XIAOVV-FAQ beschreibt für solarbetriebene Kameras einen Low-Power-Standby: Das Hauptmodul kann abgeschaltet sein, während ein Kommunikationsmodul aktiv bleibt; PIR oder Remote-Wakeup wecken die Kamera zur Ereignisaufnahme, danach kehrt sie in den Standby zurück. Im Battery-Saving-Modus kann PIR-Wakeup deaktiviert sein. Ob genau das Modell R1-EU dieselbe Firmware-Logik nutzt, muss am Gerät geprüft werden.

Ein rein lokaler Alarm auf einem Android-Handy setzt voraus, dass die Kamera ein lokales Ereignis an einen laufenden Empfänger senden kann. Die Produktangaben belegen diesen LAN-Ereigniskanal nicht. Eine Webseite oder ein Service Worker kann keine dauerhaft laufende Kamera-LAN-Verbindung garantieren. Für geschlossene App-Situationen ist eine native Android-Komponente oder ein lokaler Hub nötig; ein Remote-Push-Dienst wäre nicht rein lokal.


## WLAN- und Basisstations-Assistent

Die Kameraseite enthält einen Einrichtungsassistenten für die zwei möglichen XIAOVV-Aufbauarten:

- **Über Basisstation/Gateway:** Station mit Strom versorgen und – sofern das Set diese Anschlüsse hat – per LAN-Kabel mit dem Router verbinden. Danach Station und Kamera ausschließlich über die offizielle XIAOVV-App gemäß Geräteanleitung koppeln.
- **Direktes WLAN:** Die XIAOVV-Hilfe beschreibt 2,4-GHz-WLAN; 5-GHz-, Gast- und kombinierte 2,4/5-GHz-Netze werden für den dort beschriebenen Ablauf als nicht unterstützt genannt. Die Einrichtung erfolgt in der offiziellen Hersteller-App (QR-, AP- oder Bluetooth-Ablauf je nach Kameraansage).

Der Assistent speichert nur lokale Checklisten-Statuswerte. Er fragt niemals nach dem WLAN-Passwort, ändert keine Router-Einstellungen und behauptet nicht, die Kamera sei mit VEXORA verbunden. Der Browser kann WLAN-Frequenzen nicht zuverlässig auslesen oder das Telefon selbst in ein anderes WLAN umschalten.

**Wichtige Grenze:** Die XIAOVV-Netzwerkeinrichtung und die Integration in VEXORA sind zwei getrennte Schritte. Für das Modell XIAOVV R1-EU ist weiterhin kein verifiziertes lokales RTSP-/ONVIF- oder Ereignisprotokoll nachgewiesen. Daher werden Livebild, Mikrofon, Gegensprechen und echte PIR-Ereignisse nicht als verfügbar angezeigt, bis ein passender lokaler Treiber nachgewiesen und getestet ist.

Herstellerhinweise:
- https://www.xiaovv.net/en/support-faq/network-settings/network-configuration-issue
- https://faq.xiaovv.com/guidepro/xiaovv/faq.html?l=en&q=faq_b04

## Alarmmodi und deutsche Sprachausgabe

Die VEXORA-App bietet „Stiller Alarm“ (Alarmansicht/Benachrichtigung ohne lokalen Sirenenton) und „Akustischer Alarm“ (Warnton und optionale deutsche Sprachausgabe über den Lautsprecher des Handys/Computers). Die Überwachungsmodi sind standardmäßig deaktiviert und können auf Zuhause, Abwesend oder Nacht gestellt werden. Bewegung kann als reine Meldung oder als VEXORA-App-Alarm behandelt werden, sobald ein verifizierter Kamera-Adapter ein Ereignis liefert. Ein manueller Alarm ist ebenfalls vorhanden.

VEXORA verständigt keine Polizei oder Rettungsleitstelle. Es gibt keine automatische Leitstellenaufschaltung. Die Sprache der Kamera selbst und deren Sirene können erst über eine bestätigte Hersteller-Schnittstelle geändert bzw. gesteuert werden. Die App-Sprachausgabe ist nicht die Kamera-Sprachausgabe.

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

## VEXORA Bot bleibt getrennt

VEXORA Security kommuniziert nicht mit VEXORA Bot, Discord oder dem Bot-Worker. Es gibt keine Bot-Webhook-URL, keinen gemeinsamen HMAC-Schlüssel und keine Kamera- oder Alarmweiterleitung an Discord. Sicherheitsereignisse bleiben innerhalb der Security-App und ihres eigenen Supabase-Projekts.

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


## VEXORA Security Center – Sicherheitsmeldungen und KI-Platzhalter

- Die Navigation enthält einen eigenen **KI**-Bereich. `ai-engine.js` enthält jetzt Entwicklungsstufe 2: eine lokale, transparente Regel-Engine mit grundlegender deutscher Befehls- und Frageerkennung (Hilfe, Sicherheitsstatus, Warnungen, Meldungsanzahl, letzte Meldung, Gateway-/Kamerastatus und Funktionsübersicht). Unbekannte Befehle erhalten eine verständliche Rückmeldung mit Entwicklungshinweis. Sie ist kein trainiertes Sprachmodell und sendet keine Ereignisdaten an einen externen KI-Dienst.
- Der Security-Center-Bereich zeigt zehn geplante Schutzbereiche, einen lokalen Ereignisfeed und eine Möglichkeit, Browser-Benachrichtigungen für den Inhaber freizugeben.
- Das Modul stellt eine Ereignisschnittstelle `window.VexoraSecurityCenter.reportAuthenticationFailure(...)` bzw. `reportGatewayEvent(...)` für einen späteren authentifizierten Gateway-Empfänger bereit.
- Bei gemeldeten Authentifizierungsfehlern erscheint eine Sicherheitsmeldung. Bei erteilter Browser-Berechtigung wird zusätzlich eine lokale Browser-Benachrichtigung ausgelöst.
- Der Inhaber kann einen Kamera-Bezeichner lokal auf eine VEXORA-Sperrliste setzen. Das widerruft in dieser Version **noch keinen echten Kamera-Hardwareschlüssel** und trennt keine bestehende Netzwerkverbindung. Ein tatsächlicher Schlüsselwechsel und eine Netzwerksperre benötigen das lokale Gateway und ein bestätigtes Kamera-Protokoll.
- Die zehn angezeigten Schutzbereiche sind ein Architekturplan, keine zehn bereits aktiven Firewalls. Es gibt noch keine echte Netzwerk-Intrusion-Detection im Browser.
- Ein separater Gateway-Computer ist für dieses Projekt die empfohlene Architektur, weil er die Kamera-Verbindung lokal kontrollieren und Firewall-Regeln erzwingen kann. Die V380-PRO-Kamera muss dafür zuerst auf ein dokumentiertes, kompatibles lokales Protokoll geprüft werden.

**Status:** UI, lokaler Ereignis-/Sperrvermerk und KI-Regel-Engine (Stufe 1) sind eingebaut. Der Gateway-Firewall-Entwurf und ein interaktiver Setup-Helfer liegen im Ordner `gateway/`; sie sind noch nicht auf echter Gateway-Hardware installiert oder aktiviert. Kein laufender Gateway-Dienst, kein echter Hardware-Schlüsselwiderruf und keine verifizierte Kamera-Angriffserkennung sind derzeit vorhanden.


## Wiederherstellung des Einrichtungs-Tokens

- Wenn noch kein Token erstellt wurde, kann der erste Einrichtungsprozess ohne Eingabe eines alten 64-stelligen Tokens gestartet werden.
- Ein verwaister lokaler Prüfwert ohne Erstellungsmarkierung wird als unvollständige Einrichtung behandelt und nicht als bereits bestätigter Token.
- Wenn ein zuvor erstellter Token verloren wurde, verlangt die Wiederherstellung eine erneute Passwortprüfung für dasselbe bereits angemeldete Supabase-Eigentümerkonto. Die Prüfung speichert keine neue Sitzung. Erst nach erfolgreicher Prüfung wird der alte lokale Prüfwert verworfen.
- Der Token bleibt ein lokaler Einrichtungs-/Kopplungsplatzhalter und ist noch kein vollständiges Kamera-Pairing-Protokoll.


## AI-Integrator und Transaction Security

- Jede Texteingabe an die lokale KI läuft jetzt über die Reihenfolge **Benutzeranfrage → Transaction Security → AI-Integrator → AI Engine → Antwort**.
- Transaction Security prüft Anfragen vor der KI-Regel-Engine. Versuche, Schutzregeln zu umgehen oder private Schlüssel/Passwörter offenzulegen, werden blockiert.
- Geräteaktionen (z. B. Kamera, Sirene, Gateway oder Firewall schalten) werden blockiert, solange keine bestätigte und authentifizierte Gateway-Steuerverbindung vorhanden ist.
- Freigegebene Anfragen sind aktuell ausschließlich lesende Status-/Informationsanfragen. Der Integrator führt keine Hardwareaktionen aus.
- Das Audit speichert nur Zeitpunkt, Kategorie und Entscheidung im Arbeitsspeicher, nicht den vollständigen Prompt. Es ist kein manipulationssicheres oder dauerhaftes Sicherheitsprotokoll.
- Die Module sind lokale Schutzlogik im Browser und ersetzen keine serverseitige Autorisierung, echte Netzwerk-Firewall oder Geräteauthentifizierung.

**Status:** AI-Integrator und Transaction-Security-Prüfung sind in die Script-Reihenfolge eingebunden. Die Laufzeitfunktion muss noch im Browser getestet werden; echte Hardwaresteuerung bleibt deaktiviert.



## VEXORA AI – eigene Engine und Hosting-Architektur

**Grundsatz:** Das Sprachmodell soll auf dem eigenen PC des Betreibers laufen. Es soll weder auf Cloudflare noch auf einem gemieteten KI-Server ausgeführt werden. Cloudflare ist – falls später für den sicheren Fernzugriff benötigt – ausschließlich als Schutzschicht (DNS/Proxy, TLS, WAF und DDoS-Schutz) vorgesehen. Supabase bleibt vorerst für Authentifizierung und benutzerbezogene private Notizen zuständig; die lokale KI-Engine benötigt Supabase nicht für ihre Antwortlogik.

### Aktueller Stand
- Der zuvor bereitgestellte Cloudflare-Workers-AI-Worker `vexora-ai-engine` wurde entfernt.
- Die Security-Weboberfläche ruft diesen Worker nicht mehr auf.
- Die lokale, regelbasierte KI bleibt als Chat-Fallback aktiv.
- Die Supabase-Tabelle `vexora_ai_memory` und ihre benutzerbezogenen RLS-Regeln bleiben erhalten.
- Ein eigener Modellserver ist noch nicht eingerichtet. Die KI gibt deshalb derzeit keine freien generativen Antworten wie ChatGPT.
- Noch kein öffentlicher KI-Endpunkt, keine GPU-Instanz und kein Cloudflare-Proxy zum Modellserver sind konfiguriert.

### Zielarchitektur
Browser/App → Cloudflare Proxy/WAF → eigener VEXORA-API-Server → selbst gehostetes Sprachmodell.
Supabase wird separat für Anmeldung und private Erinnerungen verwendet. Service-Role-Schlüssel und Modell-Geheimnisse dürfen nie im Browsercode liegen.

### Noch notwendige Entscheidung
Festgelegt ist: Das Modell soll auf dem eigenen PC laufen. Als Nächstes müssen Betriebssystem, verfügbare Hardware (insbesondere RAM und GPU-Speicher) und das passende lokale Modell geprüft werden. Erst danach können Modellruntime und lokale API eingerichtet werden. Es werden keine Mietserver- oder Hosting-Kosten ausgelöst.
