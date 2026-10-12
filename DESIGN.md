# SGA Sommerfest – Frontend-Designsystem

Dieses Dokument ist die visuelle Grundlage für das SGA-Sommerfest-Frontend. Die Turnierleitung und öffentliche Teilnehmeransicht verwenden den Platzplan. Anmeldung und globale Betreiberverwaltung behalten ihre bestehende Vereinsoptik.

## Designrichtung

Die Anwendung begleitet ein spielerisches Hobbyturnier beim Vereinsfest. Ruhiges Grün, warmes Beige, echte Platzflächen und textile Schleifchen verbinden schnelle Bedienung mit Spielfreude. Ein Sieg bedeutet ein Schleifchen; eine zusätzliche Punktewährung gibt es nicht.

- `DESIGN_VARIANCE 5`: eigenständige Vereinsidentität ohne dekorative Überladung
- `MOTION_INTENSITY 4`: kurze, funktionale Rückmeldungen ohne Seiteninszenierung
- `VISUAL_DENSITY 6`: kompakte Admin-Oberflächen, großzügigere öffentliche Ansicht
- ausschließlich heller Modus
- Geist Variable als einzige Schriftfamilie
- Phosphor als einzige Icon-Familie
- echtes SGA-Logo und bestehende Spieleridentitäten bleiben erhalten

## Farben

| Rolle             | Token                            | Wert      |
| ----------------- | -------------------------------- | --------- |
| Seitenhintergrund | `--bg`                           | `#f7f3ea` |
| Arbeitsfläche     | `--surface` / `--surface-raised` | `#fffdf7` |
| Vereinsgrün       | `--primary`                      | `#20594b` |
| Dunkelgrün        | `--primary-strong`               | `#123d35` |
| Salbei            | `--primary-soft`                 | `#e4eadb` |
| Primärtext        | `--foreground`                   | `#163d35` |
| Sekundärtext      | `--muted`                        | `#68716a` |

Terrakotta (`#b95136`) akzentuiert den sichtbaren Fokus; Fehler verwenden dunkles Rot. Die Tokens gelten nur unter `.control-page`, `.public-screen` und den ausdrücklich markierten Dialogen und Menüs. Die globalen blauen Tokens bleiben erhalten. Grün, Sand und Hartplatz verwenden gemeinsame echte Rasterbilder, jeweils als Quer- und Hochformat. Alle Feldbegrenzungen bleiben sichtbar, die Zitronenpflanze entfällt.

## Typografie

- Admin-Hauptüberschriften: maximal `2rem`
- öffentliche Hauptüberschriften: maximal `2.5rem` in der Standardansicht
- Kartenüberschriften: `1.15–1.55rem`, abhängig von der Hierarchie
- Fließtext: `0.9–1rem`, Zeilenhöhe mindestens `1.5`
- Beschriftungen und Statusangaben: `0.75–0.9rem`, semibold bis bold
- negative Laufweite nur bei großen Überschriften, niemals bei Fließtext

## Abstände und Radien

Das Raster orientiert sich an `4, 8, 12, 16, 24, 32 und 48px`; die Feldpositionen verwenden relative Abstände.

- Panels und Dialoge: `14–16px`
- Eingaben und Buttons: `10–12px`
- Badges: vollständig pillenförmig
- Mindestgröße wichtiger Touchziele: `44 × 44px`
- maximale Inhaltsbreite Öffentlichkeit: `1120px`
- Desktop-Seitenleiste: `224px` ab `1024px`, ohne zusätzlichen Vereinsheader
- öffentlicher Vereinsheader: kompakt; kein zweiter Navigationskopf

## Komponentenregeln

- Die Turnierleitung bündelt Logo, Runde, Teilnehmer, Plätze, Bestenliste, Verlauf und Einstellungen in der Seitenleiste. Unter `1024px` wird dieselbe Navigation aufklappbar. Öffentliche Ansicht und QR-Code bleiben erreichbar.
- Rundentitel, nächste Aktion und Zeitsteuerung stehen auf Desktop gemeinsam oberhalb der Begegnungen. Abmelden und Betreiberaktionen bleiben im Veranstaltungsmenü.
- Bestehende Verwaltungsrouten bleiben erhalten; Verlauf und Einstellungen öffnen ihre Dialoge.
- Veranstaltungen erscheinen als scanbare Listenzeilen, nicht als austauschbares Kartenraster.
- Karten dienen der Gruppierung zusammengehöriger Arbeitsinhalte. Verschachtelte Karten werden vermieden.
- Die nächste sinnvolle Turnieraktion ist visuell dominant. Sekundär- und Gefahrenaktionen bleiben erreichbar, konkurrieren aber nicht mit ihr.
- Spieler und Teams stehen auf vollständigen Tennisplätzen auf gegenüberliegenden Seiten. Das Netz vermittelt die Gegenüberstellung ohne zusätzliches `VS`. Öffentlich stehen Gegner oben und das eigene Doppel unten.
- Begegnungen stehen in höchstens zwei Spalten und benötigen jeweils mindestens `340px`; sonst stehen sie untereinander.
- Buttons nutzen auf Desktop und Tablet ihre Inhaltsbreite. Nur bewusst gesetzte mobile Hauptaktionen dürfen die Breite füllen. Beschriftungen und lange Namen umbrechen.
- Die Tasse zeigt die Aussetzeranzahl und öffnet eine alphabetische Liste.
- Das Ergebnis öffnet eine zweistufige Auswahl mit Zahlen `0–12` und eigenem Ziffernfeld. Nur ein vollständiges gültiges Paar erreicht die Ergebnisführung. Korrekturen benötigen weiterhin ausdrücklich Speichern.
- Die persönliche Sammlung zeigt bis zu fünf Schleifchen; die vollständige Liste nennt Runde, Partner und Ergebnis. Zwölf Varianten wiederholen sich anhand der Rundennummer. Bestätigte Siege zählen schon vor Rundenabschluss.
- Die öffentliche Zuordnung bleibt bei `320px` Breite ohne horizontales Scrollen lesbar.
- Fokuszustände besitzen eine sichtbare Terrakotta-Kontur und dürfen nicht allein über Farbtonänderung kommunizieren.

## Motion

- Buttons, Tabs und Eingaben: `180ms`
- Dialoge, Speichern, Aktualisieren und Zustandswechsel: `240ms`
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`
- erlaubte Eigenschaften: `transform`, `opacity`, `background-color`, `border-color`
- keine orchestrierten Seitenanimationen, kein dekoratives Scrollen
- `prefers-reduced-motion: reduce` verkürzt Animationen und Übergänge auf unmittelbare Zustandswechsel
- Auslosung als seltener Turniermoment: maximal `600ms` Emoji-Mischen während der Anfrage. Danach gleiten die vollständigen Admin-Platzkarten jeweils `650ms` von `48px` unterhalb ihrer Position hinein, vollständig nacheinander mit `Kartenindex × 650ms` Startversatz. Öffentlich gleitet die einzelne persönliche Platzkarte `650ms` hinein. Easing für diese Karten: `cubic-bezier(0.25, 1, 0.5, 1)`.
- Der Platz für alle Karten wird sofort reserviert, Folge-Karten bleiben bis zu ihrem Auftritt ausgeblendet. Aktionen sind unabhängig davon sofort verfügbar; beim Rundenstart erscheinen alle Karten unmittelbar. Erstbesuch, Namenswechsel und unveränderte Abrufe wiederholen die Enthüllung nicht; versteckte Tabs und reduzierte Bewegung übernehmen den Zustand unmittelbar.
- Rundenstart: einmaliger `360ms` Impuls am vorhandenen Rundensymbol beim beobachteten Wechsel derselben Runde von veröffentlicht zu laufend. Fortsetzen nach einer Pause bleibt ruhig. Eine neue Zuordnung im selben Abruf erhält ausschließlich ihre Enthüllung.
- Turnierabschluss: einmaliger `700ms` Pokalakzent in beiden Ansichten beim neu beobachteten Abschluss, mit Vorrang vor Auslosung und Start. Der Admin-Pokal ersetzt dann das Häkchen im Veranstaltungskopf. Erstes Laden einer bereits abgeschlossenen Veranstaltung bleibt ruhig. Zeitgesteuerte Bereinigung funktioniert unabhängig von Animationsereignissen.

## Responsive Regeln

- Desktop: vollständige Turnierkontrolle und kompakte Informationsdichte
- Tablet: Aktionen dürfen umbrechen, Status und nächste Aktion bleiben oberhalb der Paarungen sichtbar
- `390px`: einspaltige öffentliche Zuordnung mit mindestens 44px großen Touchzielen
- `320px`: reduzierte Headerbeschriftung, keine horizontale Überbreite, vollständig lesbare Spielerzuweisung

## Technische Grenze

Für die Gestaltung werden die lokalen UI-Komponenten unter `src/components/ui` und Radix-Primitives verwendet. `@radix-ui/themes` ist nicht Teil des Designsystems. Dialog-Portale erhalten ausdrücklich `.admin-dialog` oder `.public-dialog`. Platz-Skins sind über die additive Migration `0005_court_skins.sql` und das optionale Feld `skin` in bestehenden Platz-Endpunkten gespeichert. Schleifchen werden aus bestehenden bestätigten Ergebnissen abgeleitet. Turnierregeln, Zugriffsrechte und Matchmaking bleiben unverändert.
