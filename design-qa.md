# Platzplan: visuelle und funktionale Abnahme

**Datum:** 2026-10-12.

Keine offenen P0/P1/P2-Befunde in der lokal geprüften Umsetzung. Die echte Handyprüfung bleibt als ergänzende Geräteabnahme offen.

## Visuelle Referenz und Vergleich

Die Belege zur ersten Platzplan-Umsetzung liegen unter:

`C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/platzplan-umsetzung-2026-10-12/`

| Vergleich  | Quelle                          | Browser-Aufnahme                   | CSS-Viewport | Normalisierung                                                                                                  |
| ---------- | ------------------------------- | ---------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------- |
| Leitung    | `ziel-leitung.png`, 1487 × 1058 | `nachher-leitung.png`, 1472 × 1047 | 1487 × 1058  | Beide Bilder proportional auf dieselbe Spaltenbreite im Vergleich skaliert                                      |
| Teilnehmer | `ziel-mobile.png`, 853 × 1844   | `nachher-mobile.png`, 375 × 812    | 390 × 844    | Beide Bilder proportional auf 390 CSS-Pixel Breite dargestellt; Ziel entspricht ungefähr 2,19-facher Bilddichte |

Der Browser meldet `devicePixelRatio: 1`. Die gespeicherten Browserbilder besitzen die oben gemessenen Ausgabemaße; der Vergleich gleicht deren Skalierung an. Es gibt keine Geräteumrandung oder Browser-Chrome im Bild.

Zustand: laufende Runde 3 von 6, vier Doppelplätze, Anna Weber mit Ben Fischer gegen Clara Hoffmann und David Klein. Die öffentliche Aufnahme enthält zwei bestätigte Siege aus Runde 1 und 3. Der Mockup-Spielstand 2:2 auf Platz 2 ist fachlich ungültig und wurde nicht übernommen; die Umsetzung zeigt dort 2:5. Weitere erfundene Namen und die Speicheranzeigen sind dynamische Beispieldaten, keine feste Kopiervorgabe.

Quelle und Umsetzung wurden jeweils **gemeinsam** im selben Browserbild geprüft:

- `vergleich-ziel-desktop.png`: gesamte Komposition, Seitenleiste, Aktionsplatzierung, zwei Spalten.
- `vergleich-ziel-details.png`: vergrößerter Ausschnitt mit Rundentitel, Feld, Namen, Netz und Ergebnisaktion.
- `vergleich-ziel-mobile.png`: auf gleiche Größe normalisierter direkter Mobilvergleich, vollständig lesbar.
- `vorher-nachher-leitung.png` und `vorher-nachher-mobile.png`: gesicherte alte Anwendung und neue Anwendung mit denselben Beispieldaten. Die alten Komponenten stammen aus Commit `b344e8d1960c1a22dca420ac3b0505456430c3c2`.

## Geprüfte Gestaltungsflächen

- **Schrift:** Geist Variable bleibt erhalten. Klarer Veranstaltungs- und Rundenkontext, zurückhaltendere Platzüberschriften, gut lesbare Spielernamen. Namen umbrechen; die mobile Bestenliste erhält bei geringer Breite eine eigene Ergebniszeile. Die kleinere Überschrift gegenüber dem generierten Mockup erhält Platz für die Bedienung.
- **Abstände und Aufbau:** 224-Pixel-Seitenleiste ab 1024 Pixeln, darunter dieselbe aufklappbare Navigation. Seit der kompakten Nachprüfung drei Begegnungsspalten ab 1400 Pixeln; sonst nach verfügbarem Platz zwei oder eine, mit mindestens 340 Pixeln pro Karte außer auf schmalen Handys. Runde abschließen und Zeitsteuerung sind gemeinsam oben erreichbar. Vollständige Felder bleiben erhalten; die dauerhaften Zahlengitter entfallen dafür.
- **Farben:** Beige, dunkles Vereinsgrün, helle Arbeitsflächen und Terrakotta-Fokus. Styles und Portal-Tokens sind auf die Turnieransichten und ihre markierten Dialoge/Menüs begrenzt. Anmeldung und globale Betreiberverwaltung wurden separat kontrolliert.
- **Bilder:** Original-Logo, echte generierte Platzbilder in drei Belägen und textile Schleifchen als transparentes Rasterbild. Keine ersetzenden CSS-/SVG-Zeichnungen für diese Bildmotive. Die Feldlinien bleiben innerhalb der Karten sichtbar; öffentlich wird bewusst die vollständige Draufsicht statt der Mockup-Perspektive verwendet. Die Zitronenpflanze ist entfernt.
- **Texte und Symbole:** Phosphor-Icons, Partner/Gegner/Du eindeutig bezeichnet; das Netz vermittelt die Gegenüberstellung. „Ein Sieg, ein Schleifchen“ und die Sammlung verbinden Schleifchen mit tatsächlichen Spielergebnissen. Keine zusätzliche Punktewährung. Aussetzer sind über die Tasse erreichbar. QR-Code wird im bestehenden Teilnehmerdialog geöffnet.

## Befunde und Reparaturverlauf

| Frühere Abweichung                                                                                          | Einstufung | Reparatur und Nachprüfung                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Intrinsische Feldbreite erzeugte innere Überbreite bei 320/390/768 Pixeln                                   | P2         | Explizite verfügbare Breite und begrenzte Rasterspalten; `responsive-final.json` enthält keine überbreiten Bereiche                                    |
| Lange Platznamen und Hinzufügen-Aktion kollidierten bei 320 Pixeln                                          | P2         | Werkzeugzeile mobil untereinander, umbrechende Namen; umfangreiche Platzliste nachgeprüft                                                              |
| Negativer Dialog-Innenabstand und alte zweispaltige Korrekturaktionen erzeugten Dialogüberbreite            | P2         | Abstände konsolidiert, Korrekturaktionen mobil untereinander; Verlauf, Korrektur, Einstellungen und Aufstellung nachgeprüft                            |
| Öffentliche Rangliste war bei 768 Pixeln zu schmal                                                          | P2         | Tablet-Ansicht einspaltig; 768-Pixel-Nachprüfung ohne Überbreite                                                                                       |
| Zahlengitter überlief bei vergrößerter Schrift innerhalb seiner Spalten                                     | P2         | Automatische Spalten mit Mindestbreite; Zahlentasten mindestens 54 Pixel hoch, Ziffernfeld ebenfalls nachgeprüft                                       |
| Alte Rasterspalte für den ausgeblendeten Ranglisten-Avatar quetschte Namen; vergrößerte Rangliste lief über | P2         | Passendes dreispaltiges Raster, mobil Namen und Ergebnis in zwei Zeilen; `bestenliste-vergroessert.png` bestätigt lesbare Namen ohne innere Überbreite |
| Mobiler Ranglisten-Dialog war während der Namenswahl nicht erreichbar                                       | P1         | Dialog außerhalb der persönlichen Auswahl gerendert; Browserprüfung und Regressionstest vor und nach Namenswechsel                                     |
| Aktualisieren-Aktion überlief bei vergrößerter Schrift                                                      | P2         | Umbruch im Aktualisierungsbereich erlaubt; erneute Messung ohne Überbreite                                                                             |

Alle Reparaturen wurden im Browser erneut geprüft. Die letzten gemeinsamen Zielvergleiche zeigten keine weiteren P0/P1/P2-Abweichungen. Die spätere Ergänzung der Speicheranzeige für Beläge und der Menü-Touchhöhe verändert die Ziel-Komposition nicht; beide wurden separat nachgeprüft.

## Funktionen und Zustände

- Vorbereitung, veröffentlicht, laufend, pausiert, Ergebnisphase, abgeschlossene Runde und Turnierende bei 320, 390, 768 und 1440 Pixeln; zusätzlich leere Listen, 60 Teilnehmer, 13 Plätze und lange Namen. Letzte Messungen in `responsive-final.json`; vorherige Zustandsprüfungen in `responsive-states.json`, `list-states.json` und `public-states.json`.
- Zahlenauswahl 0–6, Gleichstand, weitere Zahlen ab 7 einschließlich 124, Löschen, Abbrechen, freie Teamwahl, schnelle Folgeänderung, Speicherfehler und Wiederholung. Zwischenpaare werden nicht gespeichert. Frühere Ergebnisse benötigen weiterhin ausdrücklich Speichern. Dialog per Tastatur erreicht und mit Escape geschlossen; Fokus kehrt zurück.
- Aussetzerliste, mobile Navigation, QR-Dialog, Einstellungen, manuelle Aufstellung, Verlauf und Ergebniskorrektur: innere Scrollbreite kontrolliert; Zielgrößen mindestens 44 Pixel.
- Sammlung mit 0, 5 und 17 Siegen, maximal fünf sichtbaren Schleifchen, vollständiger scrollbarer Herkunftsliste und Ergebniskorrektur. `sammlung-mobile.png` dokumentiert die lange Liste.
- Skin-Speicherung über echte Worker-Integrationstests: gemeinsamer Standard in einer zweiten Sitzung, bestehende Plätze, öffentliche Daten, getrennte Turniere, ungültige Werte und Konfigurationssperren. Die UI hält den bestätigten Belag während des Speicherns und bei Fehlern bei.
- Bestehende Tests sichern temporäre öffentliche Verbindungsfehler, bestätigte Nichtverfügbarkeit, Sitzung/Autorisierung und die Auslosungsanimationen weiterhin ab. Browser-Konsole nach den Reparaturen geprüft: keine neuen Laufzeitfehler; alte HMR-Meldungen während noch fehlender Assets wurden nach vollständigem Laden erneut kontrolliert.

## Technische Prüfung und verbleibende Grenzen

- Formatprüfung, ESLint, generierte Worker-Typen, TypeScript, 173 Unit-Tests, 91 Worker-Tests und Produktions-Build bestanden.
- Additive Migration ausschließlich lokal angewendet; weder produktive Migration noch Deployment ausgeführt.
- Der Build meldet weiterhin einen JavaScript-Chunk über 500 kB. Das ist eine spätere Optimierungsaufgabe, kein fehlgeschlagener Build.
- Die echte Handyprüfung mit Betriebssystem, Browser-Zoom, Touch und eingeblendeter Tastatur steht aus. Lokal wurden schmale Viewports und 150 % größere Text-/Bedienflächen geprüft; das ersetzt keine Geräteprüfung.
- P3: Die textile Rastergrafik kann später noch gleichmäßiger ausgerichtet bzw. in einzelne Dateien geteilt werden. Die zwölf Varianten sind erkennbar und die Rundenzuordnung ist stabil.

**Implementation Checklist:** Zielrichtung übernommen; offene responsive und Dialogbefunde behoben; Funktionen geprüft; aktuelle Portfolio-Bilder und technische Dokumentation erneuert; produktive Umgebung unverändert.

Nachprüfung: [P2] Drei Aktionen nach Rundenabschluss drückten bei 768 Pixeln die Überschrift in eine zu schmale Spalte. Runde und Aktionen stehen jetzt bis 1023 Pixeln untereinander. Abschluss und übrige Zustände wurden erneut kontrolliert; Beleg: round-states-final.json und abschluss-tablet.png.

Die Endwertung erlaubt jetzt auch ohne vorherige Namenswahl den Aufruf der eigenen Sammlung und anschließend einen Namenswechsel. Browserprüfung bei allen vier Breiten: endwertung-final.json; Dialog und Auswahl sind durch einen Regressionstest abgesichert.

## Nachprüfung: kompakter Platzplan und freie Teamwahl

Belege dieser Überarbeitung:

`C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/platzplan-kompakt-2026-10-12/`

- `vorher-nachher.jpg` stellt die tatsächlich gerenderten Verwaltungsansichten gegenüber: gleiche vier Begegnungen und gespeicherte Spielstände bei 1440 CSS-Pixeln. Die Uhrzeiten unterscheiden sich wegen der Aufnahmezeitpunkte; links war die Beispielrunde bereits abgelaufen. Beide Quellaufnahmen haben 1425 Bildpixel Breite durch die Browser-Scrollleiste, im Vergleich werden sie proportional gleich breit dargestellt.
- Drei Spalten ab 1400 Pixeln, Felder auf Desktop mit 180 statt 220 Pixeln Mindesthöhe und weniger Innenabstand. Vollständige Felder und alle Namen bleiben sichtbar. Sehr lange Namen erhöhen bei Bedarf den Platzbedarf. Grenzen 1024/1399/1400 geprüft: Kartenbreiten etwa 351/538/352 Pixel.
- Beide Doppel sind zugängliche, per Tastatur bedienbare Teamaktionen. Zweites Team zuerst, Änderung einer bereits gewählten Zahl und Gleichstandkorrektur auf beiden Seiten sind geprüft. Beide Zahlen werden pro Öffnung neu lokal gewählt; nur ein gültiges vollständiges Paar wird übernommen. Bei historischen Korrekturen bleibt ausdrücklich Speichern erforderlich.
- Aktuell bestätigte Ergebnisse bekommen einen grünen Kopf und ein deutliches Häkchen mit „Fertig“. Die nicht angeheftete Anzeige über den Plätzen zählt dieselben bestätigten Fassungen. Bei einem absichtlich fehlgeschlagenen Änderungsversuch zeigt sie 3 von 4 statt 4 von 4; am betroffenen Platz bleibt Erneut speichern erreichbar (`speicherfehler-desktop.jpg`).
- Hover, Druckzustand und Fokus sind auf Leitung und ihre Dialoge begrenzt. Der ausgefüllte Tassenbutton hat jetzt einen nachgeprüften Hover-Farbwechsel (`tasse-hover.jpg`). Dialog-Auslöser verändern das `data-slot` ihres Buttons; die Stilregeln berücksichtigen deshalb die Button-Variante direkt.
- 67 responsive Messungen ohne Seiten-/Dialogüberbreite oder zu kleine sichtbare Bedienflächen: sieben Zustände bei vier Breiten, lange und leere Listen sowie 13 Plätze, Zahlenauswahl/Ziffernfeld bei vergrößerter Schrift, drei Rastergrenzen und abschließende Feldprüfungen. Ergebnisse in `responsive-states.json`, `responsive-large-empty.json`, `dialog-responsive.json`, `breakpoints.json` und `field-containment-final.json`. Absichtlich visuell versteckte Screenreader-Texte werden nicht als sichtbare Überläufe gezählt.
- Zusätzlicher P2-Befund mit vier sehr langen Namen auf einem Platz: Die feste Feldproportion ließ Namen in den Ergebnisbereich überstehen. Verwaltungsfelder wachsen jetzt mit ihrem Inhalt. Alle vier Breiten wurden anschließend mit ausschließlich langen Namen, 13 Plätzen und normalen Namen erneut geprüft: keine vertikalen Feldüberläufe oder Namen außerhalb ihrer Fläche. Kurze Namen behalten die kompakte Mindesthöhe.
- Öffentliche Ansicht, Anmeldung und Betreiberübersicht visuell nachgeprüft; keine Änderungen an deren Komponenten, an APIs, Datenbank oder Speicherregeln. Die lokale Vorschau verwendet ausschließlich erfundene Daten und simulierte Speicherantworten.

Trade-off: Drei Plätze geben eine bessere Übersicht, lassen Namen aber früher umbrechen. Der Fortschritt bleibt beim Scrollen zurück, damit keine zusätzliche dauerhafte Leiste Bildschirmfläche belegt; die einzelnen Fertig-Markierungen bleiben an den Karten sichtbar. Eine echte Handyprüfung steht weiterhin aus.

**final result: passed**

## Nachprüfung: ganze leere Platzkarte als Eingabe

- Leere bearbeitbare Platzkarten öffnen den Ergebnisdialog über Kopf, Namen, Feld und freie Fläche. Ein einziger nativer Dialog-Button trägt die erweiterte Klickfläche; keine verschachtelten Buttons oder zusätzlichen Tastaturstopps. Enter und Leertaste öffnen, Escape und Abbrechen schließen; der Fokus kehrt sichtbar zur ganzen Karte zurück.
- Sobald ein gültiges Zahlenpaar vorliegt, entfällt die große Klickfläche. Nur „Ergebnis bearbeiten“ öffnet den Dialog, auch bei ausstehenden oder fehlgeschlagenen Speicherungen. Die Aktion „Erneut speichern“ bleibt unabhängig. Nicht bearbeitbare Begegnungen sind reine Anzeige. Fertig-Markierung und automatische Speicherung bleiben unverändert.
- Browserprüfung: alle vier Kartenbereiche öffnen jeweils genau einen Dialog; nach erfolgreicher Eingabe öffnen dieselben Bereiche keinen. Ein simuliertes Scheitern und dessen Wiederholung öffnen ebenfalls keinen Dialog. Die ausdrückliche Bearbeitung funktioniert weiterhin.
- 320, 390, 768 und 1440 Pixel mit langen Platz- und Spielernamen geprüft: alle Namen innerhalb der Felder, keine Seiten- oder inneren Dialogüberläufe, sichtbare Buttons mindestens 44 Pixel hoch. Die echte Handyprüfung steht weiterhin aus.
- Formatprüfung, Lint, Worker-Typprüfung, TypeScript, 175 Unit- und 91 Worker-Tests sowie Build bestanden. Die bestehende Warnung zur Größe des Hauptbundles bleibt bestehen. Keine Änderungen an öffentlichen APIs, Datenbank oder Deployment.
- Belege: `C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/platzkarte-klickflaeche-2026-10-12/desktop.jpg` zeigt eine fertige und drei leere Karten, mit Tastaturfokus um eine ganze leere Karte; `responsive.json` enthält die Messungen.

## Nachprüfung: weichere Karten, natürliche Feldproportionen und kurzer Einflug

- Nunito Sans wird lokal geladen und auf Turnierleitung, Teilnehmeransicht und deren Dialoge begrenzt. Anmeldung und Betreiberverwaltung behalten Geist. Grundschrift und Buttons sind 16 Pixel, öffentliche Spielernamen 18 Pixel (16 unter 360 Pixeln), Platzüberschriften 22 Pixel und ergänzende Angaben mindestens 14 Pixel.
- Karten haben 20 Pixel Rundung. Der bestätigte Fertig-Kopf ist eine abgerundete, eingerückte Grünfläche mit Abstand zum Feld. Die bestehende Eingabe über ganze leere Karten, Bearbeitung über den Ergebnisbutton und unabhängige Speicherwiederholung bleiben erhalten.
- Feldbilder sind eigenständige Bilder im natürlichen Querformat 2:1 beziehungsweise Hochformat 1:2. Namen liegen über den Grundlinien; lange Namen können den umliegenden Kartenbereich vergrößern, ohne das Bild zu strecken. Öffentlich bleiben Gegner oben und Du/Partner unten. Die größere mobile Kartenhöhe ist der bewusst akzeptierte Preis für lesbare Namen und ein vollständiges Hochformatfeld.
- Öffentlich entfallen der Tennisball und sein Startimpuls. Platzüberschrift, Rundenzustand und Schleifchenvorschau sind gekürzt; die Aktualisierungsaktion heißt „Aktualisieren“. Die Uhranimation der Leitung bleibt erhalten.
- Einflug: 360 Millisekunden aus 24 Pixeln, Startabstand 90 Millisekunden, Gesamtdauer aus letzter Verzögerung plus Einflugdauer. Bei 13 Plätzen 1,44 Sekunden. Bestätigte Daten und Aktionen bleiben sofort verfügbar; unverändertes Polling, versteckte Tabs und reduzierte Bewegung lösen keinen unnötigen Einflug aus.
- Browserprüfung: 24 Varianten bei 320, 390, 768 und 1440 Pixeln mit normalen und sehr langen Namen, drei oder 13 Plätzen, offenen und fertigen Ergebnissen und 150 Prozent Textgröße. Keine Seitenüberläufe, Namen innerhalb der Karten, natürliche Bildproportionen und vollständige Linien. Ein Überlauf der mobilen Navigation bei vergrößerter Schrift wurde behoben. Alle drei Beläge auch in der öffentlichen Ansicht geprüft.
- Ergebnisdialog und eigenes Ziffernfeld bei allen vier Breiten mit langen Namen und vergrößerter Schrift geprüft: keine inneren horizontalen Überläufe, Bedienflächen mindestens 44 Pixel, Abbrechen/Escape und Fokusrückkehr erhalten. Öffentlicher Bestenlistendialog verwendet ebenfalls Nunito Sans.
- Formatprüfung, Lint, generierte Worker-Typen, TypeScript, 175 Unit- und 91 Worker-Tests sowie Build bestanden. Die bestehende Warnung zur Hauptbundlegröße bleibt bestehen. Eine echte Handyprüfung steht ergänzend aus. Keine Änderungen an APIs, Datenbank, Speicherung, Turnierregeln oder Deployment.
- Vorher/Nachher und Messdaten liegen unter `C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/platzplan-weicher-2026-10-12/`: `vergleich-desktop.jpg`, `vergleich-mobile.jpg`, vollständige Einzelansichten und die JSON-Prüfbelege.

## Nachprüfung: ununterbrochene Rundungen und vier kompakte Plätze

- Ausgangspunkt war die sichtbare Unterbrechung der Feldrundung: Namensflächen lagen bündig auf dem Bildrand. Sie sind in Leitung und öffentlicher Ansicht jetzt eingerückt. Die ursprünglichen Feldproportionen und vollständigen Linien bleiben erhalten.
- In der Leitung erhalten Namen breitere Spalten und weniger Abstand zum Netz. Kartenkopf, Namensflächen und Ergebnisbereich sind kompakter. Bei mindestens 1440 Pixeln stehen vier Karten mit mindestens 260 Pixeln nebeneinander; ab 1400 bis darunter bleiben es drei. Die bisherige maximale Gesamtbreite entfällt. Schriftgröße und Bedienflächen werden nicht verkleinert.
- Die erste visuelle Viererreihe hatte unnötige Wortumbrüche und einen zu breiten Ergebnisbutton. Nach erneuter Screenshotprüfung wurden Namensspalten verbreitert und die Beschriftung im Ergebnisbutton umbrechbar gemacht. Normale Namen bleiben im finalen 1440-Pixel-Screenshot lesbar; extrem lange Namen benötigen bewusst mehr Kartenhöhe.
- Browsermessungen bei 320, 390, 768, 1400, 1440 und 1920 Pixeln mit 13 Plätzen, allen Belägen und langen Namen: keine horizontalen Überläufe, Namensflächen innerhalb der Karten und Buttons mindestens 44 Pixel hoch. Weitere acht Varianten mit sehr langen Namen und 150 Prozent Schriftgröße in Leitung und öffentlicher Ansicht bestanden ebenfalls. Die ganze leere Karte öffnet weiterhin den Dialog, Abbrechen erhält den leeren Stand und gibt den Fokus zurück.
- Screenshots der normalen Desktop-Viererreihe, öffentlichen 390-Pixel-Karte und langen Namen bei 320 Pixeln wurden kritisch angesehen. Belege und Messdaten: `C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/platzplan-kanten-2026-10-12/`.
- Der bestehende Test für Auslosung nach einem Verbindungsfehler konnte das Ende des kurzen Einflugs vor seiner Prüfung erreichen. Für die erfolgreiche Wiederholung verwendet er jetzt wie die übrigen Animationsprüfungen eine kontrollierte Testuhr. Das Produktverhalten wurde dafür nicht geändert.
- Formatprüfung, Lint, generierte Worker-Typen und TypeScript bestanden. Der uneingeschränkte parallele Unit-Lauf erreichte bei einem öffentlichen Ansichtstest dessen unveränderte Fünf-Sekunden-Grenze; mit maximal zwei gleichzeitig laufenden Testdateien bestanden alle 175 Unit-Tests. Alle 91 Worker-Tests bestanden ebenfalls. Die echte Handyprüfung bleibt ergänzend erforderlich; keine Änderungen an APIs, Datenbank, Speicherung, Turnierregeln oder Deployment.
- Build bestanden; die bestehende Warnung zum Hauptbundle über 500 kB bleibt unverändert.

## Öffentliche Teilnehmeransicht nach dem Mockup – 2026-10-13

### Referenz, Zustand und Belege

- Visuelle Quelle: `C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/mockups-2026-10-12/platzplan-teilnehmer.png`, 853 × 1844 Pixel. Vereinbart sind kompakter Vereinskopf und Namenswahl, keine Pflanze, kurze Platzüberschrift, individuelle Schleifchen und vollständige Perspektive.
- Umsetzung: laufende Runde 3, Anna Weber mit Ben Fischer gegen Clara Hoffmann und David Klein auf Platz 1, zwei bestätigte Siege. `nachher-390.jpg` zeigt die vollständige Aufnahme bei 390 × 1000 CSS-Pixeln; das Bild ist 390 × 1000 Pixel, ohne Gerätedekoration. Quelle und Umsetzung werden im gemeinsamen Vergleich auf je 375 Pixel Bildbreite skaliert. Die normale simulierte Ansicht enthält eine Desktop-Scrollleiste; deren Rand ist kein Produktlayout.
- Belegverzeichnis: `C:/Users/kliin/.codex/visualizations/2026/10/11/01a12b5b-25bf-70f3-b050-e163f49d3354/public-mockup-2026-10-13/`. Gemeinsame Vergleiche: `referenz-vergleich.jpg` und `referenz-vergleich-unten.jpg` bei 1280 × 720; beide zusammen zeigen Kopf, Zuordnung, Sammlung und Abschlussaktionen. Der Browser lieferte Viewport-Aufnahmen, daher wurden oberer und unterer Abschnitt separat aufgenommen. `vorher-nachher.jpg`, `vorher-390.jpg` und `nachher-390.jpg` dokumentieren den Unterschied zur vorherigen langen Karte.

### Gestaltung und Korrekturschleife

- **Schrift:** Outfit wird lokal geladen und ausschließlich öffentlich einschließlich Dialogen verwendet. Titel 28 Pixel/800, Platz 22 Pixel/700, Namen 18 Pixel/600, Buttons 16 Pixel, Ergänzungen mindestens 14 Pixel. Unter 360 Pixeln Titel 24 und Namen 16 Pixel. Computed Styles bestätigen Outfit; Leitung weiterhin Nunito, Anmeldung und Betreiberverwaltung weiterhin Geist.
- **Abstände und Hierarchie:** Kopf 56 Pixel, Veranstaltungstitel, abgegrenzte Namenszeile, gemeinsamer Runden-/Zeitblock mit Schleifchen, Platzkarte, Sammlung, Bestenliste und Aktualisierung. Hauptabstände 16 Pixel, Kartenabstand innen 12 Pixel. Der doppelte Abstand aus Grid-Gap und zusätzlichem Bestenlisten-Margin wurde nach dem ersten Screenshot entfernt. Die geerbte Mindesthöhe der Vereinsmarke wurde reduziert, damit der Kopf tatsächlich kompakt bleibt.
- **Farben:** warmes Beige `#f7f3ea`, Karten `#fffdf7`, Vereinsgrün `#20594b`, Text `#163d35`, ruhige hellgrüne Rundenleiste und zurückhaltendes Terrakotta für die eigene Rolle. Öffentliche Lade- und Fehleransichten erhalten dieselbe Palette; keine Änderungen an administrativen Farbregeln.
- **Feldbilder:** drei neue, ausschließlich öffentliche 3:2-Perspektivbilder mit vollständigen Ecken, Linien und Netz. Bei 390 Pixeln misst das Bild 317 × 211,33 Pixel; der Zuordnungsbereich 228 Pixel Höhe. Lange Namen vergrößern gleich hohe Teamzonen, ohne das Bild zu strecken oder das Netz zu verdecken. Die Netzmitte der generierten Bilder liegt ungefähr bei 47 Prozent; die geprüfte freie Zone berücksichtigt diese kleine Abweichung von 50 Prozent.
- **Inhalt:** Namen stehen in den Spielfeldhälften, Gegner oben, Du links und Partner rechts unten. Die öffentliche Grundlinien-/Hochformat-Vorgabe wurde ausdrücklich als Missverständnis korrigiert. „Ändern“ behält den zugänglichen Namen „Name wechseln“. „Automatisch aktuell“ ersetzt die technische Kurzform; bestehende Fehlertexte bleiben erhalten. Doppelte Namen in Vorbereitungs- und Aussetzflächen wurden entfernt.
- **Weitere visuelle Korrektur:** Die Rangspalte der öffentlichen Bestenliste war bei vergrößerter Schrift zu eng. Sie reserviert nun 44 Pixel, Rangnummern stehen oben am Namen; die Endwertung verwendet auf schmalen Geräten ebenfalls die zweispaltige Anordnung. Nachprüfung bei 320 Pixeln und 150 Prozent Schrift: kein Überlauf, 18 Pixel Abstand zwischen Rang und Name. Alle Änderungen sind öffentlich begrenzt.

### Funktionale und responsive Abnahme

- Zwölf Varianten bei 320, 390, 768 und 1440 Pixeln: normale Namen, durchgehend sehr lange Namen und 150 Prozent Schriftgröße. Keine horizontalen Überläufe, alle Namen innerhalb der Karten, Bildverhältnis unverändert 3:2, Netz frei und sichtbare Buttons mindestens 44 Pixel hoch. `responsive.json` enthält die Messungen.
- Vorbereitung, veröffentlicht, laufend, pausiert, Ergebniserfassung, abgeschlossen und Turnierende geprüft; genau ein Rundenzustand, Uhr nur in den bestehenden passenden Zuständen. Persönliches Aussetzen, leere Teilnehmerliste und erfolglose alphabetische Suche ebenfalls geprüft. Siehe `states.json`.
- Grün, Sand und Hartplatz durch echte Namenswechsel geprüft, einschließlich korrektem eigenen Namen links und Partner rechts; siehe `skins.json`. Sammlung bei null, fünf und 13 Siegen: höchstens fünf Vorschauen, vollständige Sammlung weiterhin erreichbar; siehe `collections.json`.
- Sammlungsdialog bei allen vier Breiten mit langen Namen und 150 Prozent Schrift geprüft: Outfit, keine inneren Überläufe, Bedienflächen mindestens 44 Pixel. Bestenliste zusätzlich bei 320 Pixeln und 150 Prozent geprüft. Escape schließt und gibt den Fokus an „Alle ansehen“ beziehungsweise „Bestenliste“ zurück. Siehe `dialogs-zoom.json` und `bestenliste-320-zoom.jpg`.
- Simulierte Aktualisierungsunterbrechung behält bestätigte Zuordnung und ausgewählten Namen. Erst bestätigte Nichtverfügbarkeit entfernt die Zuordnung und zeigt die vorhandene Wiederholung. Kein neuer API-Aufruf oder geändertes Speicherverhalten. Die letzte neue Vorschauseite meldete keine Konsolenfehler.
- Regression: Viererreihe bei 1440 Pixeln, Nunito und 2:1-Feldbilder in der Leitung unverändert; siehe `leitung-unveraendert-1440.jpg`. Anmeldung und Betreiberansicht behalten Geist, siehe `unveraenderte-schriften.json`. Keine Änderungen an API, Datenbank, Turnierregeln oder Deployment.
- Formatprüfung, Lint, generierte Worker-Typen, TypeScript, 175 Unit-Tests mit maximal zwei parallelen Testdateien, 91 Worker-Tests und Build bestanden. Nach den letzten Darstellungsänderungen Formatprüfung, Lint, TypeScript, die elf öffentlichen Funktionstests und Build erneut bestanden. Die bestehende Hauptbundle-Warnung über 500 kB bleibt bestehen. Eine echte Handyprüfung ist ergänzend ausstehend.

### Rasterassets und Rückbau

- Finale Projektbilder: `src/assets/public-court-green-perspective.webp`, `src/assets/public-court-clay-perspective.webp`, `src/assets/public-court-hard-perspective.webp`, jeweils 1536 × 1024 Pixel. Mit dem eingebauten ImageGen erzeugt, anschließend ausschließlich ins WebP-Format konvertiert; keine Größenänderung, Streckung oder Beschneidung.
- Grün-Prompt: „Einzelnes leeres grünes Tennisfeld, 1536 × 1024, flache Trapezperspektive nach Teilnehmer-Mockup, sämtliche Feldlinien innerhalb schmaler Ränder, matte Salbeigrünfläche mit dezenter Textur, sehr schmales echtes horizontales Netz auf 50 Prozent Bildhöhe; keine Texte, Personen, Objekte, Rahmen oder Landschaft.“ Die gemessene Netzposition ist oben offengelegt.
- Sand-Prompt: „Change ONLY the green playing-surface color/material into muted warm terracotta clay, with calm matte understated fine sandy texture. Preserve the exact composition, perspective, complete corners, lines and net. 1536 × 1024, 3:2. No crop, zoom, stretching, extra objects, text or framing.“
- Hartplatz-Prompt: „Change ONLY surface colors to calm muted dusty slate blue inside the white doubles boundary and very desaturated warm blue-gray runoff. Preserve every line, endpoint, thickness, full corner and straight horizontal net at approximately 47 percent. Matte texture, original framing, 1536 × 1024, 3:2. No crop, rotation, stretching, new geometry, text, players, balls, props or decorations.“
- Ausgangsdateien und generierte PNG-Originale sind zusätzlich lokal unter `C:/Users/kliin/AppData/Local/Codex/Backups/SGA-public-vor-Mockup-20261013/` erhalten. Der Git-Ausgangsstand ist `f49f6ca`. Die geringere Bildhöhe wird durch perspektivische Verkürzung erreicht; lange Namen brauchen weiterhin mehr Kartenhöhe.

**final result: passed**

## 2026-10-21 – öffentliche Variante A integriert

Die ausdrücklich freigegebene Prototyp-Variante A ersetzt die frühere öffentliche 3:2-Rasterdarstellung. Der Prototyp-Breitenwert 63 Prozent, die breite dunkle Außenfläche mit jeweils 12 Pixeln Abstand außerhalb der Namensboxen, Outfit und die klaren Rollen wurden übernommen. SVG-Linien folgen per ResizeObserver der Kartenfläche. Die früheren Rasterassets oben dokumentieren den historischen Entwurf und werden von PublicCourt nicht mehr importiert.

Bestätigte vollständige Spielergebnisse erscheinen aus Sicht des ausgewählten Doppels. Das Siegesschleifchen stammt aus der vorhandenen rundenabhängigen Ribbon-Komponente, liegt mittig über dem Netz und pulsiert bei normaler Bewegung mit vier Sekunden zwischen 97 und 103 Prozent. Bei reduzierter Bewegung bleibt es statisch. Die bestehende Siegerableitung entscheidet; unvollständige Ergebnisse und Niederlagen erhalten kein Schleifchen. Die neue Funktionstest-Abdeckung prüft auch Korrekturen, beide Teamseiten und den Erhalt desselben Elements bei unveränderten Abrufen.

Die gebaute App wurde bei 320, 390, 430, 768 und 1440 CSS-Pixeln mit normalen Namen sowie maximal 40 Zeichen langen Namen und 200 Prozent Grundschrift geprüft: keine Seiten- oder inneren Court-Überläufe, alle vier Namen innerhalb der Fläche, keine Überlagerung durch das Schleifchen. Bei vergrößerter Schrift stehen die Teamnamen untereinander und die Ergebniszahlen unter den Teamlabels. Alle drei Skins, veröffentlicht/laufend/pausiert/Ergebniserfassung/abgeschlossen, Aussetzen, fehlende Paarung und vorübergehende Verbindungsfehler wurden geprüft. Screenshots und Messungen liegen im externen Prototyp-Verzeichnis unter qa/app-integration; die API wurde nur im Testbrowser mit fiktiven Antworten versehen, ohne Datenänderungen.

`npm run check` ist bestanden: Format, Lint, Worker-Typen, TypeScript, 176 Unit-Tests, 91 Worker-Tests und Build. Die bekannte Bundle-Größenwarnung bleibt. Eine frische unabhängige Bildprüfung aller gelieferten Breiten, einschließlich langer Namen bei 200 Prozent, urteilt „Ship“ ohne materielle Befunde. Die echte Handyabnahme für Texteingabe, Tastatur und Dialogposition steht weiterhin aus; die Desktop-Simulation ersetzt sie nicht. Turnierleitung, APIs, produktive Daten und Deployment wurden nicht verändert. Etappe 3 beginnt erst nach der vorgesehenen Pause.

### Nachkorrektur: feste schmale Courtbreite

Der Nutzervergleich zweier Screenshots ersetzt das proportionale Mitwachsen der Spielfeldbreite: PublicCourt begrenzt die geometrische Referenz auf 334 Pixel und zentriert sie in der weiterhin responsiven Karte. Neue Browsermessungen bei 405, 620, 768 und 1440 Pixeln bestätigen dieselbe sichtbare Feldbreite von 218,84 Pixeln bei 274 Pixeln Höhe und null Zentrierabweichung. Unterhalb der Referenz schrumpft das Feld passend. Die dunkle Außenfläche gewinnt auf breiten Karten seitlich Platz. Neue Screenshots und Messungen: externes Prototyp-Verzeichnis unter qa/fixed-field. Die responsiven Zustands-, Skin-, Langnamen- und 200-Prozent-Prüfungen bestehen weiterhin. Eine frische unabhängige Prüfung mit den beiden Nutzerscreenshots urteilt SHIP ohne materielle Befunde. Build, TypeScript, Lint und die öffentlichen Funktionstests wurden gezielt nachgeprüft.
