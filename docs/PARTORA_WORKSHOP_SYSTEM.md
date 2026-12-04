# PARTORA & VEXORA Workshop System

## Ziel
Die Werkstatt ist eine Ingame-Simulation mit sichtbaren Aktionen statt eines klassischen Tuning-Menüs. Der Spieler bestellt Teile über die Smartphone-App **PARTORA**, bezahlt Teile und Liefergebühr, wartet Ingame-Zeit ab und verwaltet gelieferte Teile im Inventar.

## Geplante Spielschleife
1. Fahrzeug in eine Werkstatt/Garage bringen.
2. Benötigtes Werkzeug und Ersatzteile über PARTORA bestellen.
3. Lieferung an Garage oder Abholstation abwarten.
4. Am Fahrzeug Interaktionspunkte auswählen: Bauteil ansehen, ausbauen, ablegen, neues Teil holen und einsetzen.
5. Diagnose starten und das Fahrzeug testen.
6. Verschleiß oder Fehlkonfiguration erkennen und im Spiel reparieren.

## Kompatibilität und Konsequenzen
Jede Fahrzeugklasse hat technische Grenzen. Motorleistung, Getriebekapazität, Kühlleistung und Bremskapazität werden verglichen. Unpassende Kombinationen können im Spiel Überhitzung, Getriebeverschleiß, schwache Bremsleistung oder einen mechanischen Ausfall verursachen. Die Werte sind bewusst abstrahierte Spielwerte und keine realen Reparatur- oder Tuninganweisungen.

## Aktueller Code-Stand
- `engine/vehicles/VexoraWorkshopSystem.js` enthält Katalog, Bestellungen, Lieferzeiten, Inventar, Kompatibilitätsprüfung, Ausbau/Einbau, Diagnose, Verschleiß und Reparatur-Logik.
- Noch nicht mit `index.html`, Smartphone-UI, 3D-Animationssystem oder Fahrzeugphysik verbunden.
- Die sichtbare Handhabung von Werkzeugen und Bauteilen sowie Werkstatt-Animationen sind nächste Integrationsschritte.
- Lieferzeit wird über `advanceTime(minutes)` von der Spieluhr fortgeschrieben.
