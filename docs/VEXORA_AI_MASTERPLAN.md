# VEXORA Smart Home – AI Control Center

## Productziel

VEXORA soll ein zentraler, sprachgesteuerter Assistent für das Android-Handy, kompatible Smart-Home-Geräte und unterstützte Unterhaltungselektronik werden. Die Bedienung soll sich wie ein Jarvis-artiger Agent anfühlen: Der Nutzer beschreibt ein Ziel in normaler Sprache; VEXORA versteht den Auftrag, plant erlaubte Schritte, führt sie über passende Integrationen aus und meldet ehrlich das Ergebnis.

Das Produkt besteht aus:
1. einer nativen Android-App als Sprach-, Berechtigungs- und Handy-Steuerzentrale;
2. einer KI-Orchestrierung als Denk- und Planungsinstanz;
3. einem Geräte-Hub für Zuhause, Xbox, PC und Fernseher;
4. einem optionalen Web/PWA-Dashboard für Übersicht und Einrichtung.

## Verbindliche Nutzeranforderungen

### A. Sprachsteuerung und KI
- Aktivierungsphrase: **„Hey VEXORA“**.
- Sprachauftrag unter anderem: **„Hey VEXORA, steuer mein Handy“**.
- Deutsche Spracheingabe und Sprachausgabe.
- Natürliche Sprache statt ausschließlich fest codierter Kommandos.
- Zentrale VEXORA-KI soll Absichten erkennen, Aufgaben in Schritte zerlegen, den passenden Connector wählen und nach der Ausführung den tatsächlichen Status prüfen.
- Bei unklarem Auftrag nachfragen; bei nicht unterstützten Aktionen klar sagen, warum.
- Die KI darf keine erfolgreiche Aktion behaupten, wenn sie nicht verifiziert wurde.

### B. Android-Handy
- Apps öffnen und zwischen Apps wechseln.
- In unterstützten Apps sichtbare Oberflächen verstehen, zugängliche Texte lesen und vorlesen.
- Scrollen, Zurück-Navigation und Bedienung zugänglicher Steuerelemente.
- TikTok öffnen, durch den Feed scrollen und öffentlich bzw. im sichtbaren Profilbereich angezeigte Profilinformationen wie Followerzahlen auslesen, soweit die App diese Informationen für Android Accessibility zugänglich macht.
- WhatsApp und Snapchat als App-Ziele unterstützen.
- Nachrichten in einem ausdrücklich ausgewählten Chat vorbereiten. Vor dem tatsächlichen Senden ist eine eindeutige Bestätigung erforderlich.
- Steuerungsmodus sichtbar halten: **„VEXORA steuert dein Handy“** plus jederzeit erreichbarer **STOPP**-Schalter.
- Die Android-Berechtigungen müssen vom Nutzer selbst in den Systemeinstellungen freigegeben werden. Keine Umgehung von Berechtigungsdialogen oder App-Schutzmechanismen.

### C. Smart Home und Sicherheit
- Räume, Geräte, Sensoren, Kameras, Steckdosen, Licht und Heizung zentral verwalten.
- Szenen und Automationen in natürlicher Sprache erstellen und ausführen.
- Status, Verfügbarkeit und Fehler von Geräten anzeigen.
- Kamera- und Alarmstatus integrieren; Live-Video nur über eine ausdrücklich konfigurierte und berechtigte Geräteintegration.
- Privatsphäre: keine heimliche Überwachung, keine versteckte Aufnahme und keine Übertragung von Kamera-Livebildern an Discord. Externe Benachrichtigungen sollen auf notwendige Status-/Alarmmeldungen begrenzt bleiben.

### D. Xbox, PC und Fernseher
- Xbox-Konsole als Gerät aufführen und unterstützte Status- und Steuerfunktionen über offizielle bzw. vom Nutzer aktivierte Schnittstellen anbinden.
- PC über einen ausdrücklich installierten lokalen VEXORA-Companion verbinden; Programme und erlaubte Aktionen nur auf diesem PC ausführen.
- Fernseher über verfügbare offizielle Hersteller-, Google-TV-, Matter-, Netzwerk- oder HDMI-CEC-Schnittstellen verbinden.
- Pro Gerät klar anzeigen: verbunden, nicht verbunden, eingeschränkt oder offline.
- Nicht jedes Modell unterstützt jede Funktion. VEXORA muss Kompatibilitätsgrenzen anzeigen statt Funktionen zu simulieren.

### E. Bedienoberfläche
- Mobile-first: alle Inhalte und Bedienelemente müssen auf kleinen Android-Bildschirmen ohne horizontales Scrollen nutzbar sein.
- Zentrale Startseite mit KI-Eingabe, Mikrofon, Gerätestatus und Schnellaktionen.
- Getrennte Bereiche für Handy, Zuhause, Xbox, PC, Fernseher, Automationen und Einstellungen.
- Große Touch-Ziele, gut lesbare Beschriftungen, sichere Abstände und Berücksichtigung von Android-Displayausschnitten.
- Demo-Zustände müssen immer als **DEMO** markiert sein. Nur tatsächlich verbundene Geräte dürfen als online/steuerbar angezeigt werden.

## Sicherheits- und Bestätigungsregeln
- Jederzeit sichtbarer Kontrollmodus und sofortiger STOPP.
- Aktionen mit Folgen wie Nachricht senden, etwas kaufen, Konto-/Sicherheitseinstellungen ändern, Dateien löschen oder Geräte entsperren benötigen eine konkrete Bestätigung.
- Keine Massen-Nachrichten, kein Spam, keine Umgehung von Plattformlimits und keine verdeckte Bedienung.
- Keine Passwörter oder dauerhaften Geheimnisse in Web-App-Code, GitHub-Repository oder Client-App speichern.
- Connectoren verwenden kurzlebige bzw. sicher gespeicherte Berechtigungen und nur die minimal notwendigen Scopes.
- Bei Kamera-/Mikrofonfunktionen muss klar erkennbar sein, wann Sensoren aktiv sind.

## Technische Zielarchitektur

### 1. Native Android-App
- Kotlin als native Android-Basis.
- Android SpeechRecognizer/Text-to-Speech für den ersten Sprachprototyp.
- Wake-word-Erkennung als eigener, optional aktivierbarer Dienst, nur soweit Android-Version, Akkuverbrauch und Mikrofonregeln dies zulassen.
- Android Accessibility Service für sichtbare und vom Nutzer freigegebene Bedienung.
- Foreground-Service/Android-Mikrofonindikatoren und klare Ein-/Ausschalter, sofern ein dauerhafter Sprachmodus technisch und auf der jeweiligen Android-Version zulässig ist.
- Lokale Befehle und Not-Stopp müssen auch bei fehlender Internetverbindung erreichbar bleiben.

### 2. KI-Orchestrierung
- Einheitliches internes Aktionsschema: Absicht → Plan → erforderliche Berechtigung → Bestätigung falls nötig → Ausführung über Connector → Statusprüfung → verständliche Rückmeldung.
- Connectoren statt direkter, unkontrollierter Systemzugriffe.
- KI-Modell/Backend austauschbar halten; VEXORA-eigene Engine kann später als zentrale Planungsinstanz eingebunden werden.
- Fehler, Timeouts und fehlende Rechte müssen verständlich behandelt werden.

### 3. Geräte-Connectoren
- Smart Home: bevorzugt ein lokaler Hub wie Home Assistant mit Matter-/MQTT-/Hersteller-Integrationen, sofern die Geräte kompatibel sind.
- Android: native App und Accessibility APIs.
- Xbox: offizielle und vom Nutzer autorisierte Schnittstellen; Funktionsumfang modell- und kontoabhängig.
- PC: separater, vom Nutzer installierter Companion mit expliziter Gerätebindung und Freigabe.
- Fernseher: offizielle Hersteller-API, Google TV, Matter oder HDMI-CEC je nach Modell.
- Gemeinsames Gerätemodell mit Fähigkeiten, Status, Berechtigungen und letzter erfolgreicher Prüfung.

### 4. Web/PWA
- Dashboard für Geräteeinrichtung, Status, Automationen und KI-Verlauf.
- Eine PWA allein kann Android nicht uneingeschränkt bedienen und keine beliebige Konsole oder jeden Fernseher steuern. Systemnahe Funktionen laufen über native App bzw. autorisierte Connectoren.
- Demo-Geräte und simulierte Messwerte bleiben klar als Demo gekennzeichnet.

## Entwicklungsstand am 28.12.2026

### Bereits im Repository vorhanden
- PWA-Oberfläche mit Räumen, Demo-Geräten, Szenen, Automationen und Energie-Demo.
- Mobile CSS-Anpassungen.
- Native Android-Grundstruktur mit deutscher Spracheingabe per manuellem Mikrofonstart, Sprachausgabe, Accessibility Service, App-Start, Scrollen, Zurück, zugänglichem Textauslesen und sichtbarem STOPP-Overlay.
- Erste Bluetooth-LE-Anbindung für Geräte, die den Bluetooth-SIG-Pulsoximeter-Dienst (0x1822) und die Messcharakteristik (0x2A5F) standardkonform bereitstellen. Die App kann solche Geräte suchen, verbinden und übermittelte SpO₂-/Pulsdaten anzeigen.
- GitHub-Actions-Workflow für Android-Builds.

### Aktueller Wake-Word-Prototyp\n- In der nativen App gibt es Schaltflächen zum Aktivieren und Deaktivieren von „Hey VEXORA“.\n- Bei Aktivierung läuft ein sichtbarer Android-Mikrofon-Foreground-Service mit permanenter Benachrichtigung und STOPP-Aktion.\n- Der Prototyp verwendet ausschließlich Androids On-Device-SpeechRecognizer; wenn das Gerät diese Funktion nicht anbietet, startet er nicht.\n- Er wartet auf „Hey VEXORA“, fragt anschließend nach dem Befehl und kann einige bereits implementierte Handy-Aktionen anstoßen.\n- Einschränkungen: wiederholte SpeechRecognizer-Sitzungen sind kein dedizierter Low-Power-Hotword-Chip. Akkuverbrauch, Erkennungs-Lücken, OEM-Hintergrundlimits, Sperrbildschirm-Verhalten und Gerätekompatibilität müssen auf echten Geräten getestet werden. Ein dauerhaftes Wake-Word wie beim Google Assistant ist damit noch nicht garantiert.\n\n### Medizinische Geräte: Stand und Grenzen
- Der native Bluetooth-LE-Connector sucht nach Geräten und unterstützt den standardisierten Bluetooth-SIG-Pulsoximeter-Dienst (0x1822) mit Messcharakteristik (0x2A5F).
- Das ist keine universelle Smartwatch-Unterstützung: viele Uhren und Fitnessarmbänder übertragen Messwerte nur über Hersteller-Apps oder proprietäre SDKs. Für diese Geräte sind je Hersteller Health-Connect- oder SDK-Connectoren nötig.
- Die Bluetooth-Anbindung muss mit realen Geräten getestet werden. Ein gefundener Bluetooth-Name allein bedeutet nicht, dass das Gerät kompatible Messdaten sendet.
- Messwerte sind Geräteanzeigen und keine Diagnose. VEXORA darf daraus keine Notfall-Erkennung oder medizinische Alarmgarantie ableiten.

### Noch nicht fertig / nicht als vorhanden ausgeben
- Produktionsreifes Wake-Word „Hey VEXORA“ mit zuverlässigem Start aus Standby/gesperrtem Zustand. Ein erster opt-in Hintergrund-Prototyp wurde ergänzt; er nutzt Android-On-Device-Spracherkennung in einer sichtbaren Mikrofon-Foreground-Service-Sitzung und ist noch kein System-Hotword wie Google Assistant.
- Echte KI-Engine/Backend-Verbindung und mehrstufige Agentenplanung.
- Robustes semantisches Erkennen und Bedienen beliebiger App-Oberflächen.
- Bestätigungsdialoge für vorbereitete Nachrichten und andere sensible Aktionen.
- Health-Connect-Anbindung für Smartwatches/Fitnessarmbänder und zusätzliche Hersteller-SDKs.
- Hersteller-spezifische Bluetooth-Protokolle für Pulsoximeter, die den Bluetooth-SIG-Standard nicht verwenden.
- Echte Smart-Home-Geräteverbindungen und Live-Kameraintegration.
- Xbox-, PC- und TV-Connectoren.
- Signierter Release-Build und Play-Store-Veröffentlichung.
- Durchgängige Tests auf dem tatsächlichen Android-Gerät und mit echten Geräten.

## Umsetzungsreihenfolge

1. **Mobile Oberfläche stabilisieren:** kleine Displays, Navigation, Touch-Ziele, Fehlerzustände und barrierearme Statusanzeigen testen.
2. **Android-Steuerung zuverlässig machen:** Kontrollmodus, STOPP, App-Start, Bildschirmverständnis, sichere Elementbedienung und explizite Bestätigungen.
3. **KI-Orchestrierung anbinden:** natürliche Sprache, Plan-Schritte, Connector-Auswahl, Ergebnisprüfung und verständliche Fehler.
4. **Smart-Home-Hub integrieren:** erst einen lokalen Hub und ein Testgerät verbinden, dann Geräteklassen erweitern.
5. **Xbox, PC und Fernseher:** je Gerät einen echten Connector und eine Kompatibilitätsprüfung implementieren.
6. **Release vorbereiten:** Berechtigungs-/Datenschutzhinweise, Tests, Signierung, APK/AAB und anschließend Play-Store-Veröffentlichung.

## Definition of Done

Eine Funktion gilt erst dann als fertig, wenn:
- sie auf dem Zielgerät implementiert und getestet wurde;
- benötigte Berechtigungen transparent eingeholt werden;
- Erfolgs- und Fehlerzustände korrekt angezeigt werden;
- sensible Aktionen eine Bestätigung haben;
- die mobile Oberfläche auf kleinen Displays nutzbar bleibt;
- keine Demo-Funktion als echte Geräte-Steuerung ausgegeben wird.
