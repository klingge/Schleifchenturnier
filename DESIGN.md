---
name: Schleifchenturnier
description: Platzplan für das Schleifchenturnier der SG Arheilgen
---

# Design System: Schleifchenturnier

## Overview

**Creative North Star: "Der Platzplan am Vereinsheim"**

Zwei Apps mit eigener Gestaltung: die Teilnehmer-App und das „Klemmbrett“ für Organisatoren und Betreiber. Alles, was man beim Turnier in der Hand hat, soll sich wie Papier, Stift und Sand anfühlen. Jeder Sieg bringt ein Schleifchen.

## Teilnehmer-App

Die Teilnehmer-App unter `/event/:slug` hat eine eigene Gestaltung und teilt keine Styles mit der Turnierleitung.

- **Bild:** Ein Schleifenband läuft von der gebundenen Schleife durch alle eigenen Runden zur Garnrolle. Die Zahl im Knoten ist die Anzahl der Schleifchen; ohne Sieg hängen die Enden noch lose. Ist wenig auf dem Band, hängt es in lockeren Schlingen. An den Falten ist es weich gerundet, geschnittene Enden bleiben spitz.
- **Rangliste:** Ein Turm aus Garnrollen, eine Rolle je Schleifchenzahl, die höchste oben. Die eigene Person heißt „Du“ und ist gelb markiert. Reicht der Platz nicht, scrollt der Turm und öffnet bei der eigenen Rolle.
- **Wechsel:** In 1,5 Sekunden rollt sich das Band auf und die Rolle rückt in den Turm, rückwärts genauso. Bei `prefers-reduced-motion: reduce` ohne Animation.
- **Farben:** Himmelblau `#BFE0F2`, Marine `#152B52`, Band `#D81E4A` und `#930F31`, Gold `#F2C230` und `#D9A514`, Holz `#F6DE9A`.
- **Schrift:** Gabarito Variable.
- **Maße:** Die Szene ist 390 Einheiten breit und wird auf den Bildschirm skaliert, höchstens auf das 1,25-Fache. Die Höhe des Bands passt sich an.
- **Inhalt:** Sieg oder Niederlage ohne Spielstände, keine Uhrzeiten und kein Timer.

## Organisator-App „Klemmbrett“

Die Organisator-App unter `/admin` steht in `src/organizer/klemmbrett.css`; dort sind alle Farben als Variablen festgelegt.

- **Bild:** Ein grünes Klemmbrett mit einem Blatt Papier. Oben steht, was gilt, unten liegt alles, was man drückt. Namen sind Zettel, Rundennummern werden überklebt, Siege gestempelt, Abwesende durchgestrichen.
- **Losglas:** Der eine große Knopf der Hauptseite nennt immer den nächsten Schritt: Losen, Starten, Anhalten, Abpfiff, Losen. Ist noch etwas offen, liegt der Deckel auf dem Glas. Es gibt keinen zweiten hervorgehobenen Knopf.
- **Zeit:** Während der Runde rieselt Aschesand ins Glas. Volles Glas bedeutet Abpfiff, dazu piept es wie ein Wecker, bis jemand tippt, höchstens acht Sekunden. Solange die Zeit läuft, bleibt der Bildschirm an. In der letzten Minute wird die Zeit gelb und der Strahl dicker. Es gibt keine Uhrzeiten, und nur die Turnierleitung sieht die Zeit.
- **Auswahl:** Ausgewählt wird mit dem Kuli: Plätze und Spielzeiten werden im Kästchen angekreuzt, Namenszettel zum Tauschen oder Umbenennen eingekringelt. Blaue Rahmen gibt es nur als Fokusring für die Tastatur.
- **Empfehlung:** In der Liste der Rundenzahlen steht von Hand „empfohlen“, wo immer alle Plätze besetzt sind, sonst dort, wo am wenigsten leer bleibt. Wählbar bleibt alles.
- **Angebot bei Zu- und Abgängen:** Geht es mit der geplanten Rundenzahl nicht mehr auf, klebt auf der Teilnehmerseite ein Zettel mit der nächstgelegenen fairen Rundenzahl und dem Unterschied in der Spielzeit. Wer ihn nicht beachtet, ändert nichts.
- **Auslosung:** Die Zettel fliegen in unter zwei Sekunden ins Glas, werden geschüttelt und verteilen sich. Ein Tipp überspringt das. Bei `prefers-reduced-motion: reduce` und in versteckten Tabs entfällt jede Bewegung.
- **Schleifchen:** Die rote Schleife steht nur für einen Sieg.
- **Schrift:** Archivo für Gedrucktes, Patrick Hand für alles von Hand. Namen werden kleiner statt abgeschnitten.
- **Maße:** Die Fläche ist 390 Einheiten breit und wird auf den Bildschirm skaliert, höchstens auf das 1,6-Fache. Platzreihen werden bis 50 Einheiten niedriger, danach scrollt das Blatt.
- **Fragen:** Nur was andere betrifft oder schwer rückgängig zu machen ist, fragt nach, und zwar an der Stelle des Knopfes statt in einem Dialog.

## Betreiberseiten

Anmeldung, Turnierübersicht und Schlüsselverwaltung liegen auf demselben Klemmbrett und nutzen dieselben Bausteine und dasselbe Stylesheet.

- **Listen:** Turniere und Schlüssel stehen als Zeilen auf dem Blatt: fett der Name, darunter von Hand die Einzelheiten, rechts der Zustand als Wort. Lange Namen brechen um.
- **Auswahl:** Eine angetippte Zeile wird mit dem Kuli unterstrichen, die passenden Knöpfe erscheinen unten.
- **Löschen:** Erst „Löschen“, dann das Turnier antippen, dann bestätigen. Beim normalen Antippen öffnet sich ein Turnier immer nur.
- **Neuer Schlüssel:** Er steht genau einmal auf dem Blatt, in Vierergruppen und einer Schrift, in der sich I, l, 0 und O unterscheiden. Der gelbe Knopf kopiert ihn.
- **Unklare Antwort:** Ist nicht sicher, ob eine Änderung angekommen ist, sind alle Schlüssel gesperrt, bis „Neu prüfen“ den Stand bestätigt.

## Do's and Don'ts

### Do

- Bei 320 px Breite auch lange Namen und vergrößerte Schrift ohne horizontales Scrollen prüfen.
- Zustände durch Text und sichtbaren Tastaturfokus kenntlich machen.

### Don't

- Keine weiteren Punktewährungen neben den Schleifchen einführen.
- Keine verschachtelten Karten oder doppelten Navigationsköpfe.
