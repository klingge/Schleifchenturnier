---
name: Schleifchenturnier
description: Platzplan für das Schleifchenturnier der SG Arheilgen
colors:
  club-blue: "#009ed6"
  primary: "#006b9b"
  primary-strong: "#004a71"
  primary-soft: "#dff3fc"
  bg: "#f1f6fa"
  surface: "#ffffff"
  surface-tint: "#e8f1f7"
  ink: "#171d26"
  muted: "#47596b"
  line: "#cbd9e3"
  line-strong: "#70869a"
  danger: oklch(47% 0.19 25)
typography:
  headline:
    fontFamily: '"Nunito Sans Variable", "Segoe UI", system-ui, sans-serif'
    fontSize: 1.75rem
    fontWeight: 800
    lineHeight: 1.2
  player:
    fontFamily: '"Nunito Sans Variable", "Segoe UI", system-ui, sans-serif'
    fontSize: 1.1875rem
    fontWeight: 600
    lineHeight: 1.18
  label:
    fontFamily: '"Nunito Sans Variable", "Segoe UI", system-ui, sans-serif'
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: '"Nunito Sans Variable", "Segoe UI", system-ui, sans-serif'
    fontSize: 1rem
rounded:
  sm: 8px
  control: 10px
  md: 12px
  lg: 16px
spacing:
  space-1: 4px
  space-2: 8px
  space-3: 12px
  space-4: 16px
  space-5: 24px
  space-6: 32px
  space-7: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: 0 16px
    height: 44px
  button-secondary:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-strong}"
    rounded: "{rounded.control}"
    padding: 0 16px
    height: 44px
  round-band:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-strong}"
    rounded: "{rounded.md}"
    padding: 12px
---

# Design System: Schleifchenturnier

## Overview

**Creative North Star: "Der Platzplan am Vereinsheim"**

Drei Bereiche mit eigener Gestaltung: die Teilnehmer-App, die Organisator-App „Klemmbrett“ und die Betreiberseiten. Alles, was man beim Turnier in der Hand hat, soll sich wie Papier, Stift und Sand anfühlen. Jeder Sieg bringt ein Schleifchen.

## Teilnehmer-App

Die Teilnehmer-App unter `/event/:slug` hat eine eigene Gestaltung und teilt keine Styles mit der Turnierleitung. Die Abschnitte ab „Colors“ und die Werte am Dateianfang gelten nur für die Betreiberseiten.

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
- **Auslosung:** Die Zettel fliegen in unter zwei Sekunden ins Glas, werden geschüttelt und verteilen sich. Ein Tipp überspringt das. Bei `prefers-reduced-motion: reduce` und in versteckten Tabs entfällt jede Bewegung.
- **Schleifchen:** Die rote Schleife steht nur für einen Sieg.
- **Schrift:** Archivo für Gedrucktes, Patrick Hand für alles von Hand. Namen werden kleiner statt abgeschnitten.
- **Maße:** Die Fläche ist 390 Einheiten breit und wird auf den Bildschirm skaliert, höchstens auf das 1,6-Fache. Platzreihen werden bis 50 Einheiten niedriger, danach scrollt das Blatt.
- **Fragen:** Nur was andere betrifft oder schwer rückgängig zu machen ist, fragt nach, und zwar an der Stelle des Knopfes statt in einem Dialog.

## Colors

Aktionsblau trägt weiße Schaltflächentexte und zeichnet den Fokus auf hellen Flächen. Anthrazit und gedämpftes Blaugrau trennen Namen von Zusatzangaben auf weißen Flächen. Fehler erscheinen dunkelrot mit erklärendem Text. Das gilt auch für Anmeldung, Betreiberverwaltung, Ladezustände und Dialoge.

## Typography

Nunito Sans Variable verbindet Betreiberanmeldung, Turnierübersicht und Schlüsselverwaltung. Segoe UI und die Systemschrift dienen als Ersatz.

- Admin-Hauptüberschriften: maximal `2rem`
- Kartenüberschriften: `1.15–1.55rem`, abhängig von der Hierarchie
- Fließtext: `0.9–1rem`, Zeilenhöhe mindestens `1.5`
- Beschriftungen und Statusangaben: `0.75–0.9rem`, semibold bis bold
- negative Laufweite nur bei großen Überschriften, niemals bei Fließtext

## Layout

Die Seiten sind einspaltig und funktionieren ab 320 px Breite. Die Schlüsselverwaltung stapelt Eingaben und Aktionen bis 700 px.

## Elevation & Depth

Weiße Arbeitsflächen heben sich vom hellen Blaugrau ab. Dialoge und Menüs liegen mit kräftigerem Schatten über der Arbeitsfläche.

## Shapes

Karten und Dialoge haben weiche Ecken (14–16 px), Eingaben und Schaltflächen kleinere Radien (10–12 px). Wichtige Touchziele benötigen mindestens 44 × 44 px. Die Abstände folgen dem Raster aus 4, 8, 12, 16, 24, 32 und 48 px.

## Components

### Navigation und Bedienung

- Veranstaltungen erscheinen als scanbare Listenzeilen, nicht als austauschbares Kartenraster. Ein Klick öffnet das Klemmbrett.
- Verschachtelte Karten werden vermieden.
- Sekundär- und Gefahrenaktionen bleiben erreichbar, konkurrieren aber nicht mit der Hauptaktion.
- Beschriftungen und lange Namen umbrechen.

### Bewegung

- Buttons, Tabs und Eingaben: `180ms`
- Dialoge, Speichern, Aktualisieren und Zustandswechsel: `240ms`
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`
- erlaubte Eigenschaften: `transform`, `opacity`, `background-color`, `border-color`
- keine orchestrierten Seitenanimationen, kein dekoratives Scrollen
- `prefers-reduced-motion: reduce` verkürzt Animationen und Übergänge auf unmittelbare Zustandswechsel

### Umsetzung

Für die Gestaltung werden die lokalen UI-Komponenten unter `src/components/ui` und Radix-Primitives verwendet. Links zwischen Betreiberseiten und Klemmbrett laden die Seite neu, damit sich die Stylesheets nicht mischen.

## Do's and Don'ts

### Do

- Bei 320 px Breite auch lange Namen und vergrößerte Schrift ohne horizontales Scrollen prüfen.
- Zustände durch Text und sichtbaren Tastaturfokus kenntlich machen.

### Don't

- Keine weiteren Punktewährungen neben den Schleifchen einführen.
- Keine verschachtelten Karten oder doppelten Navigationsköpfe.
