# VEXORA: freie Forschung, Fahrzeug-KI und Charakterentwicklung

## Designentscheidung
Es gibt bewusst kein klassisches Spieler-Level, das Erfindungen automatisch freischaltet. Fortschritt entsteht durch Materialien, Wissen, gefundene Baupläne, eigene Projekte, Programmierung, Prototypen und Tests. Jede Spielfigur kann forschen und erfinden; Herkunft und Rolle können Startressourcen oder Kontakte verändern, aber nicht das Recht zu erfinden sperren.

## Forschungsablauf
1. Projekt am PC oder Labortisch anlegen.
2. Materialien und kompatible Bauteile beschaffen.
3. Komponenten kombinieren.
4. Steuerlogik mit strukturierten Programmier-Bausteinen erstellen.
5. Prototyp testen, Fehlerhinweise lesen und verändern.
6. Einen erfolgreichen Entwurf als Bauplan speichern.
7. Den Bauplan in Werkstatt oder Fahrzeug integrieren.

Die Module verwenden absichtlich keine Ausführung beliebigen Spielercodes via eval. Ein späterer In-Game-Editor sollte eine begrenzte, überprüfbare Spiel-Skriptsprache anbieten.

## Fahrzeug-KI
Der Assistent (vorläufig VEXORA AURA; optional kann ein Spieler einen eigenen Namen wählen) ist als In-Game-Software-Modul gedacht. Er kann Fahrzeugstatus melden, Diagnosen starten, Lichtsteuerung öffnen und Navigation vorbereiten. Neue Funktionen werden über Forschungsprojekte programmiert und anschließend in ein kompatibles Fahrzeugmodul eingebaut.

## Charakterentwicklung
Aktivität und Ruhe beeinflussen Fähigkeiten wie Ausdauer, Kraftfertigkeit, Sprintdauer und Erholung. Bei längerer Inaktivität können diese spielerischen Fähigkeiten langsam nachlassen. Es gibt keine Körpergewichts-, Muskelmassen- oder Aussehensbewertung; das System bildet nur neutrale Spielfähigkeiten ab.

## Technischer Status
Die Dateien sind eigenständige Gameplay-Logik-Prototypen. Sie sind noch nicht in `index.html` eingebunden, haben keine PC-Oberfläche und keine persistente Server-Synchronisierung. Die Komponenten- und Testwerte sind Platzhalter für späteres Balancing.
