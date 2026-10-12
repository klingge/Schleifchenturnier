# Platzplan: visuelle und funktionale Abnahme

**Datum:** 2026-10-12.

Keine offenen P0/P1/P2-Befunde in der lokal geprüften Umsetzung. Die echte Handyprüfung bleibt als ergänzende Geräteabnahme offen.

## Visuelle Referenz und Vergleich

Alle lokalen Belege liegen unter:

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
- **Abstände und Aufbau:** 224-Pixel-Seitenleiste ab 1024 Pixeln, darunter dieselbe aufklappbare Navigation. Höchstens zwei Begegnungsspalten mit mindestens 340 Pixeln pro Karte. Runde abschließen und Zeitsteuerung sind gemeinsam oben erreichbar. Felder brauchen mehr Fläche; die dauerhaften Zahlengitter entfallen dafür.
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
- Zahlenauswahl 0–12, Gleichstand, weitere Zahlen einschließlich 124, Löschen, Abbrechen, schnelle Folgeänderung, Speicherfehler und Wiederholung. Zwischenpaare werden nicht gespeichert. Frühere Ergebnisse benötigen weiterhin ausdrücklich Speichern. Dialog per Tastatur erreicht und mit Escape geschlossen; Fokus kehrt zurück.
- Aussetzerliste, mobile Navigation, QR-Dialog, Einstellungen, manuelle Aufstellung, Verlauf und Ergebniskorrektur: innere Scrollbreite kontrolliert; Zielgrößen mindestens 44 Pixel.
- Sammlung mit 0, 5 und 17 Siegen, maximal fünf sichtbaren Schleifchen, vollständiger scrollbarer Herkunftsliste und Ergebniskorrektur. `sammlung-mobile.png` dokumentiert die lange Liste.
- Skin-Speicherung über echte Worker-Integrationstests: gemeinsamer Standard in einer zweiten Sitzung, bestehende Plätze, öffentliche Daten, getrennte Turniere, ungültige Werte und Konfigurationssperren. Die UI hält den bestätigten Belag während des Speicherns und bei Fehlern bei.
- Bestehende Tests sichern temporäre öffentliche Verbindungsfehler, bestätigte Nichtverfügbarkeit, Sitzung/Autorisierung und die Auslosungsanimationen weiterhin ab. Browser-Konsole nach den Reparaturen geprüft: keine neuen Laufzeitfehler; alte HMR-Meldungen während noch fehlender Assets wurden nach vollständigem Laden erneut kontrolliert.

## Technische Prüfung und verbleibende Grenzen

- Formatprüfung, ESLint, generierte Worker-Typen, TypeScript, 163 Unit-Tests, 91 Worker-Tests und Produktions-Build bestanden.
- Additive Migration ausschließlich lokal angewendet; weder produktive Migration noch Deployment ausgeführt.
- Der Build meldet weiterhin einen JavaScript-Chunk über 500 kB. Das ist eine spätere Optimierungsaufgabe, kein fehlgeschlagener Build.
- Die echte Handyprüfung mit Betriebssystem, Browser-Zoom, Touch und eingeblendeter Tastatur steht aus. Lokal wurden schmale Viewports und 150 % größere Text-/Bedienflächen geprüft; das ersetzt keine Geräteprüfung.
- P3: Die textile Rastergrafik kann später noch gleichmäßiger ausgerichtet bzw. in einzelne Dateien geteilt werden. Die zwölf Varianten sind erkennbar und die Rundenzuordnung ist stabil.

**Implementation Checklist:** Zielrichtung übernommen; offene responsive und Dialogbefunde behoben; Funktionen geprüft; aktuelle Portfolio-Bilder und technische Dokumentation erneuert; produktive Umgebung unverändert.

Nachprüfung: [P2] Drei Aktionen nach Rundenabschluss drückten bei 768 Pixeln die Überschrift in eine zu schmale Spalte. Runde und Aktionen stehen jetzt bis 1023 Pixeln untereinander. Abschluss und übrige Zustände wurden erneut kontrolliert; Beleg: round-states-final.json und abschluss-tablet.png.

Die Endwertung erlaubt jetzt auch ohne vorherige Namenswahl den Aufruf der eigenen Sammlung und anschließend einen Namenswechsel. Browserprüfung bei allen vier Breiten: endwertung-final.json; Dialog und Auswahl sind durch einen Regressionstest abgesichert.

**final result: passed**
