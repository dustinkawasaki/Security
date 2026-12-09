# VEXORA Security – drei getrennte Schutzebenen

VEXORA Security ist eine eigenständige Anwendung. Sie kommuniziert nicht mit VEXORA Bot, Discord oder dessen Cloudflare Worker.

## Ebene 1 – Browser-CSP
- Skripte und Inhalte dürfen nur aus der eigenen App stammen.
- Netzwerkverbindungen sind auf den eigenen Ursprung und das Security-Supabase-Projekt begrenzt.
- Der VEXORA-Bot-Worker und andere `workers.dev`-Hosts sind nicht freigegeben.
- Objekte, fremde Frames und fremde Formularziele sind blockiert.

## Ebene 2 – Security-API-Allowlist
- Die App erlaubt nur die tatsächlich benötigten Supabase-Auth-Routen, das eigene Geräteverzeichnis und drei festgelegte Geräte-RPCs.
- Für jede Route sind HTTP-Methode und erforderliche Query-Parameter festgelegt.
- Andere Tabellen, RPC-Namen und fremde Ursprünge werden bereits vor dem Fetch-Aufruf abgewiesen.
- Diese Browserprüfung ist zusätzliche Abwehr gegen Programmierfehler, aber keine vertrauenswürdige Sicherheitsgrenze gegen manipulierte Browser oder XSS.

## Ebene 3 – Supabase Auth und Row Level Security
- Supabase Auth stellt die angemeldete Identität bereit.
- RLS ist auf allen Security-Tabellen aktiviert.
- Geräte- und Ereigniszeilen sind an `auth.uid()` gebunden; aktive Geräte werden für geschützte Schreibvorgänge zusätzlich geprüft.
- Der Security-Datenbank-Advisor meldet aktuell keine Security-Lints.
- Es befindet sich kein Service-Role-Key in der Website.

## Hosting-Grenze
Die App wird als statische GitHub-Pages-Website ausgeliefert. Deshalb ist die CSP keine serverseitige WAF. Eine echte Provider-WAF und volumetrischer DDoS-Schutz lassen sich nicht für die Standard-`github.io`-Adresse als drei unabhängige Firewalls behaupten. Dafür wäre eine eigene Domain mit vorgeschaltetem Provider-Schutz erforderlich.

## Trennung
Es gibt keine Security-to-Bot-Route, keine Bot-URL in der CSP, keinen Discord-Bot-Token und keinen gemeinsamen Ereignis-Bridge-Schlüssel.
