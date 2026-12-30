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
    fontFamily: '"Outfit Variable", "Segoe UI", system-ui, sans-serif'
    fontSize: 1.75rem
    fontWeight: 800
    lineHeight: 1.2
  player:
    fontFamily: '"Outfit Variable", "Segoe UI", system-ui, sans-serif'
    fontSize: 1.1875rem
    fontWeight: 600
    lineHeight: 1.18
  label:
    fontFamily: '"Outfit Variable", "Segoe UI", system-ui, sans-serif'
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

Beim Turnier soll ein Blick aufs Handy genügen, um Platz, Mitspieler und Restzeit zu finden. Die Turnierleitung sieht auf dem Tablet mehrere Begegnungen gleichzeitig und trägt Ergebnisse direkt am Platz ein.

Das SGA-Logo, blaue Bedienelemente und anthrazitfarbene Schrift verbinden alle Ansichten. Platzbeläge und textile Schleifchen bringen die Atmosphäre des Vereinsfests auf den Bildschirm. Jeder bestätigte Sieg bringt ein Schleifchen.

**Key Characteristics:**

- Helle Oberfläche mit dem Original-Logo der SGA und Phosphor-Symbolen
- Große Namen und klare Rollen auf vollständigen Spielfeldern
- Kompakte Turnierleitung und großzügigere persönliche Zuordnung

## Colors

Logoblau markiert den öffentlichen Vereinskopf. Aktionsblau trägt weiße Schaltflächentexte und zeichnet den Fokus auf hellen Flächen. In der dunkelblauen Navigation ist die Fokuslinie weiß. Die hellblaue Rundenleiste bündelt Status und Zeit. Anthrazit und gedämpftes Blaugrau trennen Namen von Zusatzangaben auf weißen Flächen. Fehler erscheinen dunkelrot mit erklärendem Text. Das gilt auch für Anmeldung, Betreiberverwaltung, Ladezustände und Dialoge.

**The Platzbeläge Rule.** Die Wahl des Platzbelags verändert nur das Spielfeld. Bedienelemente behalten die Vereinsfarben.

Grün, Sand und Hartplatz bleiben die drei gemeinsam konfigurierten Platz-Skins. Die Leitung verwendet die bestehenden Rasterbilder; die öffentliche Zuordnung zeichnet ihre Fläche, Begrenzungen und das Netz als größenangepasstes SVG. Öffentlich sind Außenfläche/Feldfläche Grün `#315344`/`#527952`, Sand `#814735`/`#ae6548` und Hartplatz `#315651`/`#52857b`. Alle Feldbegrenzungen bleiben sichtbar.

## Typography

Die öffentliche Ansicht inklusive Dialogen verwendet Outfit Variable. Nunito Sans Variable verbindet Turnierleitung, Anmeldung und Betreiberverwaltung. Beide nutzen Segoe UI und die Systemschrift als Ersatz.

- Admin-Hauptüberschriften: maximal `2rem`
- Öffentliche Veranstaltungstitel verwenden `1.75rem`, Gewicht `800` und Zeilenhöhe `1.2`. Unter 768 px gilt `1.5rem`, unter 360 px `1.25rem`. Lange Titel dürfen vollständig umbrechen.
- öffentliche Platznamen: `1.75rem`, Gewicht `600`. Spielernamen auf dem Feld: `1.1875rem`, Gewicht `600`, Zeilenhöhe `1.18`. Rollen: `0.875rem`
- Kartenüberschriften: `1.15–1.55rem`, abhängig von der Hierarchie
- Fließtext: `0.9–1rem`, Zeilenhöhe mindestens `1.5`
- Beschriftungen und Statusangaben: `0.75–0.9rem`, semibold bis bold
- negative Laufweite nur bei großen Überschriften, niemals bei Fließtext

## Layout

Handy und Tablet haben in beiden Ansichten Vorrang. Bei 390 × 844 px sollen nach der Namenswahl Runde, Zeit, Platz und Rollen im ersten Bildschirm stehen. In der laufenden Turnierleitung muss dort die erste vollständige Platzkarte samt „Ergebnis eintragen“ erkennbar sein. Bei längeren Namen wächst die Karte.

Öffentlich stehen die Inhalte bis 767 px untereinander mit 12 px Abstand. Die Bestenliste öffnet sich als Dialog. Von 768 bis 1023 px steht sie rechts neben der Zuordnung im Spaltenverhältnis 1,1 zu 1 mit 16 px Abstand. Ab 1024 px erhält die Zuordnung bis zu 450 px. Die Gesamtbreite bleibt auf 1120 px begrenzt.

Die Leitung verteilt Plätze automatisch auf Spalten ab 312 px, auf schmaleren Flächen auf eine Spalte. Ab 1024 px stehen zwei, ab 1400 px drei und ab 1440 px vier Plätze nebeneinander. In der Viererreihe genügen 260 px pro Platz. Die Verwaltungsbestenliste bleibt auf 56 rem begrenzt.

## Elevation & Depth

Weiße Arbeitsflächen heben sich vom hellen Blaugrau ab. Die öffentliche Platzkarte erhält einen leichten Schatten, die Namensflächen einen engeren Schatten über dem Feld. Dialoge und Menüs liegen mit kräftigerem Schatten über der Arbeitsfläche.

## Shapes

Karten und Dialoge haben weiche Ecken (14–16 px), Eingaben und Schaltflächen kleinere Radien (10–12 px). Wichtige Touchziele benötigen mindestens 44 × 44 px. Die Abstände folgen dem Raster aus 4, 8, 12, 16, 24, 32 und 48 px.

## Components

### Navigation und Bedienung

Die feste Seitenleiste ist ab 1024 px 224 px breit. Die Anmeldung zeigt das beschriftete Feld für den Turnierschlüssel und einen separaten Link zum Betreiberzugang. Die Schlüsselverwaltung stapelt Eingaben und Aktionen bis 700 px.

- Die Turnierleitung bündelt Logo, Runde, Teilnehmer, Plätze, Bestenliste, Verlauf und Einstellungen in der Seitenleiste. Unter `1024px` wird dieselbe Navigation aufklappbar. Öffentliche Ansicht und QR-Code bleiben erreichbar.
- Rundentitel, nächste Aktion und Zeitsteuerung stehen auf Desktop gemeinsam oberhalb der Begegnungen. Abmelden und Betreiberaktionen bleiben im Veranstaltungsmenü.
- Bestehende Verwaltungsrouten bleiben erhalten; Verlauf und Einstellungen öffnen ihre Dialoge.
- Veranstaltungen erscheinen als scanbare Listenzeilen, nicht als austauschbares Kartenraster.
- Karten dienen der Gruppierung zusammengehöriger Arbeitsinhalte. Verschachtelte Karten werden vermieden.
- Die nächste sinnvolle Turnieraktion ist visuell dominant. Sekundär- und Gefahrenaktionen bleiben erreichbar, konkurrieren aber nicht mit ihr.
- Spieler und Teams stehen auf vollständigen Tennisplätzen auf gegenüberliegenden Seiten. Das Netz vermittelt die Gegenüberstellung ohne zusätzliches `VS`. Öffentlich stehen Gegner oben, Du unten links und Dein Partner unten rechts; Rollenbeschriftungen bleiben sichtbar, Avatare und Personensymbole entfallen im Court.
- Die öffentliche Platzkarte nutzt die freigegebene Variante A: eine schmale helle Feldfläche (Breitenparameter `63%`, aus dem ursprünglichen `75%`-Prototyp um die Mitte skaliert) innerhalb einer breiten dunklen Außenfläche mit weicher Kontur. Ihre Geometrie verwendet eine auf `334px` begrenzte Referenzbreite (`Math.min(Kartenbreite, 334)`), zentriert in der gesamten Kartenfläche. Die sichtbare Spielfläche bleibt damit oben etwa `202px` und unten etwa `219px` breit: Auf breiteren Karten wächst ausschließlich die dunkle Außenfläche, auf schmaleren Karten darf das Feld mitschrumpfen. Die Außenfläche reicht seitlich jeweils `12px` über die Namensflächen hinaus. Namenlayout, Skins und Schleifchen bleiben responsiv. Dies ist keine mathematische Tennisplatz-Proportion.
- Namen stehen als umbrechender HTML-Text in den Spielfeldhälften. Die Karte wächst mit langen Namen und vergrößerter Schrift; ein `ResizeObserver` passt die SVG-Geometrie an die tatsächliche Größe an. Das Netz bleibt zwischen den Teams frei; bei sehr schmalem Kartencontainer (bis `13rem`) stehen die Namen je Team untereinander.
- Unter der öffentlichen Zuordnung erscheint das bestätigte Ergebnis beider Doppel. Ein bestätigter Sieg zeigt zusätzlich die bestehende, anhand der Rundennummer gewählte Schleifchen-Komponente (`112 × 112px`) mittig über dem Netz. Niederlagen und unbestätigte Ergebnisse erhalten kein Siegesschleifchen. Unverändertes Polling behält die vorhandenen Elemente und startet ihre Animation nicht neu.
- Buttons nutzen auf Desktop und Tablet ihre Inhaltsbreite. Nur bewusst gesetzte mobile Hauptaktionen dürfen die Breite füllen. Beschriftungen und lange Namen umbrechen.
- Die Tasse zeigt die Aussetzeranzahl und öffnet eine alphabetische Liste.
- Das Ergebnis öffnet eine gemeinsame Auswahl mit Direktzahlen `0–6` und eigenem Ziffernfeld für größere Werte. Vorhandene Werte sind vorbelegt; Zahlenwahl bleibt lokal. Erst „Ergebnis speichern“ übermittelt das vollständige gültige Paar, auch im Verlauf. Während der Speicherung bleibt der Dialog gesperrt offen; Fehler erhalten die Eingaben für einen ausdrücklichen neuen Versuch.
- Die persönliche Sammlung zeigt bis zu fünf Schleifchen; die vollständige Liste nennt Runde, Partner und Ergebnis. Zwölf Varianten wiederholen sich anhand der Rundennummer. Bestätigte Siege zählen schon vor Rundenabschluss.

### Bewegung

- Buttons, Tabs und Eingaben: `180ms`
- Dialoge, Speichern, Aktualisieren und Zustandswechsel: `240ms`
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`
- erlaubte Eigenschaften: `transform`, `opacity`, `background-color`, `border-color`
- keine orchestrierten Seitenanimationen, kein dekoratives Scrollen
- `prefers-reduced-motion: reduce` verkürzt Animationen und Übergänge auf unmittelbare Zustandswechsel
- Das öffentliche Siegesschleifchen atmet ausschließlich bei `prefers-reduced-motion: no-preference` sanft über `4s` zwischen Skalierung `0.97` und `1.03`; bei reduzierter Bewegung bleibt es statisch.
- Auslosung als seltener Turniermoment: maximal `600ms` Emoji-Mischen während der Anfrage. Danach gleiten die vollständigen Admin-Platzkarten jeweils `360ms` von `24px` unterhalb ihrer Position hinein, mit `Kartenindex × 90ms` Startversatz. Öffentlich gleitet die einzelne persönliche Platzkarte `360ms` über `24px` hinein. Easing für diese Karten: `cubic-bezier(0.25, 1, 0.5, 1)`.
- Der Platz für alle Karten wird sofort reserviert, Folge-Karten bleiben bis zu ihrem Auftritt ausgeblendet. Aktionen sind unabhängig davon sofort verfügbar; beim Rundenstart erscheinen alle Karten unmittelbar. Erstbesuch, Namenswechsel und unveränderte Abrufe wiederholen die Enthüllung nicht; versteckte Tabs und reduzierte Bewegung übernehmen den Zustand unmittelbar.
- Rundenstart: einmaliger `360ms` Impuls am vorhandenen Rundensymbol beim beobachteten Wechsel derselben Runde von veröffentlicht zu laufend. Fortsetzen nach einer Pause bleibt ruhig. Eine neue Zuordnung im selben Abruf erhält ausschließlich ihre Enthüllung.
- Turnierabschluss: einmaliger `700ms` Pokalakzent in beiden Ansichten beim neu beobachteten Abschluss, mit Vorrang vor Auslosung und Start. Der Admin-Pokal ersetzt dann das Häkchen im Veranstaltungskopf. Erstes Laden einer bereits abgeschlossenen Veranstaltung bleibt ruhig. Zeitgesteuerte Bereinigung funktioniert unabhängig von Animationsereignissen.

### Umsetzung

Für die Gestaltung werden die lokalen UI-Komponenten unter `src/components/ui` und Radix-Primitives verwendet. `@radix-ui/themes` ist nicht Teil des Designsystems. Dialog-Portale erhalten ausdrücklich `.admin-dialog` oder `.public-dialog`. Platz-Skins sind über die additive Migration `0005_court_skins.sql` und das optionale Feld `skin` in bestehenden Platz-Endpunkten gespeichert. Schleifchen werden aus bestehenden bestätigten Ergebnissen abgeleitet. Turnierregeln, Zugriffsrechte und Matchmaking bleiben unverändert.

## Do's and Don'ts

### Do

- Die Namenswahl alphabetisch sortieren und den Rang in der Bestenliste zeigen.
- Bei 320 px Breite auch lange Namen und vergrößerte Schrift ohne horizontales Scrollen prüfen.
- Zustände durch Text und sichtbaren Tastaturfokus kenntlich machen.

### Don't

- Kein zusätzliches „VS“ oder Personensymbol auf dem öffentlichen Feld.
- Keine weiteren Punktewährungen neben den Schleifchen einführen.
- Keine verschachtelten Karten oder doppelten Navigationsköpfe.
