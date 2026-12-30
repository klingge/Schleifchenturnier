# Technische Architektur

## Systemüberblick

Die Anwendung ist ein gemeinsam deploytes Full-Stack-System. Vite baut die React-Oberfläche; das Cloudflare-Plugin verbindet sie lokal und im Deployment mit einem Hono-Worker. API-Anfragen unter `/api/*` laufen zuerst durch den Worker, übrige Routen fallen auf die Single-Page-Anwendung zurück. D1 ist die einzige dauerhafte Datenquelle.

```mermaid
sequenceDiagram
    participant UI as React-Client
    participant API as Hono-Worker
    participant Auth as Auth-Middleware
    participant DB as D1
    UI->>API: HTTP-Anfrage
    API->>Auth: Sitzung und ggf. CSRF prüfen
    Auth-->>API: freigegeben oder 401/403
    API->>API: Zod-Validierung und Fachlogik
    API->>DB: vorbereitete Abfragen / batch()
    DB-->>API: Datensätze
    API-->>UI: unverändertes JSON-Antwortformat
```

## Modulgrenzen

### Client

- `src/App.tsx`: Routing, Anmeldung und Veranstaltungsübersicht
- `src/components/app-shell.tsx`: gemeinsame Anwendungshülle und Zustandsanzeigen
- `src/features/admin/`: Turnierleitung, Ergebnisdialoge und Verwaltungskomponenten
- `src/features/admin/ManualRoundEditor.tsx`: lokaler Entwurf für Doppel, Plätze und Aussetzende mit Abbruchschutz
- `src/features/admin/results/`: deep module für die Ergebnisführung mit den interfaces `useRoundResults` und `useResultCorrection`
- `src/main.tsx`: Weiche zwischen zwei getrennt geladenen Apps: `/event/:slug` öffnet die Teilnehmer-App, alles andere die Turnierleitung
- `src/participant/`: Teilnehmer-App mit Schleifenband (`band-geometry.ts`), Garnrollen-Rangliste (`tower-layout.ts`), Namenswahl und eigenem Stylesheet, ohne Router, Tailwind oder Code der Turnierleitung
- `src/features/tournament/`: gemeinsam genutzte Turnierdarstellung
- `src/domain/round-rules.ts`: gemeinsames Rundenregel-Modul für Client und Worker
- `src/domain/event-rules.ts`: gemeinsame Regeln für Rundenlimit, Turnierabschluss, Fortsetzung und Konfigurationssperren
- `src/domain/fair-play.ts`: eigenständige Berechnung für gleich viele Spiele: Turniervorschläge, Plätze der nächsten Runde und faire Rundenzahlen
- `src/domain/tournament.ts`: zentrale DTOs für Events, Spieler, Plätze, Runden und Matches
- `src/lib/api.ts`: eine zentrale Fetch-/CSRF-Implementierung
- `src/styles/`: Basis-, Admin- und nachgelagerte Polish-Regeln der Turnierleitung

### Worker

- `worker/index.ts`: App-Komposition, Validierung und fachliche Routen
- `worker/auth.ts`: Betreiberlogin, rollenbezogene Sitzung, Cookie und aktuelle Schlüsselprüfung
- `worker/authorization.ts`: ausdrücklich freigegebene Organisatoraktionen und Prüfung der Turnierzugehörigkeit
- `worker/organizer-keys.ts`: Schlüsselausgabe, Prüfsumme, Ersetzen, Sperren und nicht geheime Verwaltungsübersicht
- `worker/event-creation.ts`: Veranstaltungserstellung und atomarer Verbrauch des einmaligen Erstellungsrechts
- `worker/crypto.ts`: Base64url, HMAC und zeitkonstanter Vergleich
- `worker/event-data.ts`: Datenzugriff und Aufbau des Event-DTOs
- `worker/event-mutations.ts`: Event-Snapshot und atomare Versionsprüfung für Konfiguration und Lebenszyklusänderungen
- `worker/matchmaker.ts`: reines, deterministisches Matchmaking
- `worker/player-emojis.ts`: deterministische Emoji-Vergabe
- `worker/round-publication.ts`: gemeinsamer atomarer Speicherweg für ausgeloste und manuelle Runden

`worker-configuration.d.ts` wird aus `wrangler.jsonc` erzeugt und ist die zentrale Typquelle für Worker-Bindings.

## HTTP-API

Alle Nutzdaten bleiben JSON; die bestehende URL-Struktur, Statuscodes und Antwortformen sind die öffentliche Kompatibilitätsgrenze.

| Methode          | Route                                 | Zweck                                          | Schutz                        |
| ---------------- | ------------------------------------- | ---------------------------------------------- | ----------------------------- |
| POST             | `/api/auth/login`                     | Admin-Sitzung anlegen                          | Passwort                      |
| POST             | `/api/auth/key-login`                 | Organisatorsitzung für einen Turnierschlüssel  | Schlüssel + Anmeldebegrenzung |
| POST             | `/api/auth/logout`                    | Cookie entfernen                               | –                             |
| GET              | `/api/auth/session`                   | Sitzungsstatus und CSRF-Token                  | Cookie optional               |
| GET/POST         | `/api/admin/events`                   | Veranstaltungen lesen/anlegen                  | Sitzung, bei POST CSRF        |
| GET/POST         | `/api/admin/keys`                     | Schlüsselübersicht lesen / Schlüssel erzeugen  | Betreiber, bei POST CSRF      |
| POST             | `/api/admin/keys/:id/rotate`          | Schlüssel ersetzen und Zugang neu freigeben    | Betreiber + CSRF              |
| POST             | `/api/admin/keys/:id/revoke`          | Schlüsselzugang sperren                        | Betreiber + CSRF              |
| GET/PATCH/DELETE | `/api/admin/events/:id`               | Veranstaltung lesen/ändern/löschen             | Sitzung, schreibend CSRF      |
| POST             | `/api/admin/events/:id/players`       | Spieler anlegen                                | Sitzung + CSRF                |
| PATCH            | `/api/admin/players/:id`              | Name/Aktivität ändern                          | Sitzung + CSRF                |
| POST             | `/api/admin/events/:id/courts`        | Platz anlegen                                  | Sitzung + CSRF                |
| PATCH/DELETE     | `/api/admin/courts/:id`               | Platz ändern/löschen                           | Sitzung + CSRF                |
| POST             | `/api/admin/events/:id/generate`      | Runde auslosen und veröffentlichen             | Sitzung + CSRF                |
| POST             | `/api/admin/events/:id/rounds/manual` | Vollständige manuelle Runde veröffentlichen    | Sitzung + CSRF                |
| POST             | `/api/admin/rounds/:id/action`        | starten, pausieren, fortsetzen                 | Sitzung + CSRF                |
| PUT              | `/api/admin/matches/:id/result`       | Ergebnis setzen oder korrigieren               | Sitzung + CSRF                |
| POST             | `/api/admin/rounds/:id/complete`      | Runde abschließen                              | Sitzung + CSRF                |
| POST             | `/api/admin/events/:id/finish`        | Turnier zwischen Runden beenden                | Sitzung + CSRF                |
| POST             | `/api/admin/events/:id/resume`        | Beendetes Turnier mit neuer Planung fortsetzen | Sitzung + CSRF                |
| GET              | `/api/public/events/:slug`            | öffentliche Leseansicht                        | öffentlich                    |

## Datenmodell

```mermaid
erDiagram
    EVENTS ||--o{ PLAYERS : hat
    EVENTS ||--o{ COURTS : hat
    EVENTS ||--o{ ROUNDS : hat
    ROUNDS ||--o{ MATCHES : enthaelt
    ROUNDS ||--o{ ROUND_PARTICIPATION : protokolliert
    PLAYERS ||--o{ ROUND_PARTICIPATION : nimmt_teil
    COURTS o|--o{ MATCHES : wird_zugewiesen
```

- `events` enthält öffentliche Slugs, Standarddauer und Lebenszyklusstatus.
- `planned_round_count` ist die feste Gesamtzahl der Runden; `NULL` bedeutet „Selbst beenden“. `finished_at` kennzeichnet den Turnierabschluss unabhängig vom Archivstatus. `revision` schützt Konfiguration und Lebenszyklus vor konkurrierenden Änderungen.
- `players` speichert eventbezogen eindeutige Emoji-Identitäten und Aktivität.
- `courts` hält stabile Namen und Positionen; Matches bewahren zusätzlich einen Namens-Snapshot.
- `rounds` bildet Nummer, Laufzeit, Zeitstempel und Matchmaking-Seed ab.
- `matches` referenziert vier Spieler und optional den Sieger (`winner`: `teamA` oder `teamB`). Spielstände werden nicht mehr erfasst.
- `round_participation` hält Spielen/Aussetzen pro Runde fest.

Migrationen liegen unveränderlich nummeriert unter `migrations/`. Mehrteilige fachliche Änderungen werden mit `D1Database.batch()` atomar geschrieben, etwa Runde, Matches und Teilnahmeprotokoll oder Abschluss und Ergebnis-Sperrzeitpunkt.

## Authentifizierung und CSRF

Nach erfolgreichem Passwortvergleich erzeugt der Worker eine zwölf Stunden gültige Sitzung. Ihr Payload enthält Ablaufzeit und zufälligen CSRF-Wert; HMAC-SHA-256 signiert den Base64url-Payload mit `SESSION_SECRET`. Das Token liegt in einem `HttpOnly`, `Secure`, `SameSite=Lax` Cookie. Signaturen und Passwort werden zeitkonstant verglichen.

Die Sitzung enthält ausdrücklich die Rolle `operator` oder `organizer`. Sitzungen ohne Rolle sowie ungültige Payloads werden verworfen; nach dem Umstieg ist eine erneute Anmeldung erforderlich. Der Passwortlogin erstellt ausschließlich Betreibersitzungen. Die Sitzungsantwort ergänzt `role` und `eventId` (beim Betreiber `null`).

Die Sitzungs-Middleware prüft bei jeder geschützten Anfrage Cookie, Signatur und Ablaufzeit. Für alle Methoden außer `GET` und `HEAD` muss der Client zusätzlich denselben CSRF-Wert im Header `x-csrf-token` senden. Dadurch kann fremder Seiteninhalt das Cookie nicht allein für Schreibvorgänge missbrauchen. Authentifizierungs- und Verwaltungsantworten tragen `Cache-Control: no-store`.

Organisatorsitzungen enthalten Schlüssel-ID und Version. Ihre aktuelle Turnierzuordnung wird bei jeder Anfrage aus `organizer_keys` gelesen. Gesperrte, ersetzte oder entfernte Schlüssel machen bereits vorhandene Sitzungen ungültig. Die Tabelle speichert nur eine Prüfsumme, niemals den vollständigen Schlüssel. `used_at` bewahrt den einmaligen Verbrauch auch dann, wenn die zugehörige Veranstaltung endgültig gelöscht wird; der Löschweg sperrt den Schlüssel zusätzlich atomar.

Die Veranstaltungsübersicht liefert Organisatoren ausschließlich ihr zugeordnetes Turnier. Bei einzelnen Veranstaltungen, Spielern, Plätzen, Runden und Matches prüft die Berechtigungs-Middleware die Turnierzugehörigkeit vor der Fachlogik. Fehlende und fremde Ressourcen ergeben dieselbe `404`-Antwort. Neue Verwaltungsrouten bleiben für Organisatoren gesperrt, bis sie ausdrücklich freigegeben werden. Statusänderungen (einschließlich Archivierung), endgültiges Löschen und Schlüsselverwaltung sind dem Betreiber vorbehalten. Die öffentliche API enthält keine Zugangsinformationen.

### Ein Schlüssel pro Turnier

Der Betreiber erzeugt mit `POST /api/admin/keys` und `{ "label": "TC Musterverein" }` einen Schlüssel; die Bezeichnung ist optional. Ausgabe und Ersetzen liefern `{ key, organizerKey }`. `key` besteht aus 24 zufälligen Bytes, kodiert als 32 Base64url-Zeichen. Nur seine hexadezimale SHA-256-Prüfsumme wird gespeichert. `organizerKey` und die Übersicht `{ keys }` enthalten ausschließlich ID, Bezeichnung, Version, Sperrzeitpunkt, Turnier-ID und -Name sowie Nutzungs- und Anlagezeitpunkte; die Prüfsumme wird nicht ausgegeben. Der vollständige Schlüssel kann nicht erneut abgerufen werden.

`POST /api/auth/key-login` erhält `{ "key": "..." }`. Äußere Leerzeichen werden entfernt, der Schlüssel selbst bleibt groß-/kleinschreibungssensitiv. Ungültige, gesperrte, ersetzte und nach Turnierlöschung verbrauchte Schlüssel ergeben dieselbe `401`-Antwort. Ein gültiger Schlüssel eröffnet eine zwölf Stunden gültige Organisatorsitzung; `eventId` ist vor der Erstellung `null` und danach die zugeordnete Veranstaltung. Derselbe Schlüssel kann mehrere Geräte anmelden.

Ein unbenutzter Schlüssel darf den bestehenden Endpunkt `POST /api/admin/events` einmal verwenden. Ein D1-Batch fügt die Veranstaltung nur bei unverändertem, freigegebenem und unbenutztem Schlüssel ein und speichert anschließend dessen Zuordnung. Beide Schritte erfolgen in einer Transaktion. Konkurrierende Erstellung, zwischenzeitliche Sperrung oder Ersetzung hinterlassen keine zusätzliche Veranstaltung; der unterlegene Erstellungsversuch erhält `409` mit `code: "key_creation_unavailable"`. Ungültige Veranstaltungsdaten verbrauchen den Schlüssel nicht. Der Betreiber kann weiterhin unabhängig von Schlüsseln Veranstaltungen anlegen.

Ersetzen erzeugt einen neuen Schlüssel, erhöht dessen Version und hebt eine vorhandene Sperre auf. Eine bestehende Turnierzuordnung und der Verbrauch bleiben erhalten; bisherige Sitzungen und der alte Schlüssel werden ungültig. Nach endgültiger Turnierlöschung kann der verbrauchte Schlüssel weder wieder angemeldet noch ersetzt werden. Wiederholtes Sperren ist zulässig und verändert die öffentliche Turniersicht nicht.

Beide Anmeldewege akzeptieren ausschließlich JSON und weisen Browseranfragen mit fremdem `Origin` vor der Anmeldung ab. Sie teilen das Binding `AUTH_RATE_LIMIT` mit 20 Versuchen pro 60 Sekunden und IP (`CF-Connecting-IP`; lokal ohne Header ein gemeinsamer Ersatzwert). Überschreitungen ergeben `429` und `Retry-After: 60`. Die Begrenzung betrifft die Anmeldung, nicht vorhandene Sitzungen oder öffentliches Polling. Cloudflares Binding ist ein Schutz gegen häufige Anfragen und kein weltweit exakt synchronisiertes Kontingent: [Zähler sind je Cloudflare-Standort lokal](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). Die Binding-Konfiguration ist im Repository vorbereitet; sie wird erst mit einem gesondert autorisierten Deployment produktiv eingerichtet.

**Bedienung:** `/admin` ist die Schlüsselanmeldung, `/admin/betreiber` der getrennte Passwortzugang. Der Betreiber erreicht `/admin/keys` aus der Turnierübersicht. Schlüssel werden ausschließlich im Erzeugen-/Ersetzen-Dialog angezeigt und beim Schließen oder Verlassen der Verwaltung aus dem React-Zustand entfernt; sie stehen weder in URLs noch in Web Storage. Nach dem Schließen ist nur ein Ersatz möglich. Gelöschte Turniere erlauben keine erneute Schlüsselaktivierung.

`src/features/access/AdminArea.tsx` lädt Rolle und Turnierzuordnung und wählt Übersicht, Erstellung oder eigenes Turnier. Organisatoren werden auch bei direkten Betreiber- oder fremden Turnier-URLs zum eigenen Turnier geleitet. Der Worker bleibt die verbindliche Zugriffskontrolle. Das Veranstaltungsmenü blendet Betreiberaktionen für Organisatoren aus, während Abschluss und Fortsetzung verfügbar bleiben.

Nach einer konkurrierenden Erstellung oder einer verlorenen Antwort wird die aktuelle Turnierzuordnung erneut geladen. Eine bestätigte ungültige Sitzung oder eine `401` einer Verwaltungsanfrage entfernt die geschützte Oberfläche und den CSRF-Token. Beim erneuten Fokus wird die Sitzung geprüft; ein vorübergehender Verbindungsfehler erhält eine bestätigte Anmeldung. Öffentliche Routen sind unabhängig von der Sitzungsprüfung erreichbar. Bestehende Veranstaltungen erhalten keinen Organisatorzugang.

## Gleich viele Spiele für alle

Wer bisher am häufigsten gespielt hat, setzt aus. Gezählt werden Einsätze statt Pausen, damit Nachzügler nicht zusätzlich warten; eine veröffentlichte Runde, die neu ausgelost wird, zählt nicht mit. Bei fester Rundenzahl plant `courtsForNextRound` die Plätze so, dass am Ende alle gleich oft gespielt haben, und lässt dafür einzelne Plätze frei. Höchstens ein Viertel der möglichen Matches darf so entfallen, sonst bleiben alle Plätze belegt und der Unterschied beträgt bei gleichbleibendem Feld höchstens ein Spiel.

`suggestPlans({ courts, players, totalMinutes })` liefert bis zu drei Pläne. Eine Runde hat 15 bis 25 Minuten Spielzeit, dazu rechnet nur die Schätzung der Gesamtdauer 5 Minuten Puffer zwischen den Runden; beides ist als Option änderbar. Plätze und Leute gelten als gesetzt, die Dauer ist ein Wunsch. Bewertet werden vier Einbußen: Abweichung von der Dauer, freie Plätze, Leute, die man nicht treffen kann, und eine Rundenlänge abseits von 20 Minuten. Pläne mit ein oder zwei Leuten mehr oder weniger füllen nur die Liste auf. `fit` und `tradeoffs` nennen die Abweichungen.

## Rundenstatus

```mermaid
stateDiagram-v2
    [*] --> published: auslosen / manuell zusammenstellen
    published --> running: starten
    running --> paused: pausieren
    paused --> running: fortsetzen
    running --> results: Zeit abgelaufen / Ergebnisphase
    paused --> results: Ergebnisphase
    results --> completed: Ergebnisse abschließen
    published --> discarded: neu veröffentlichen
```

`src/domain/round-rules.ts` bildet an einer gemeinsamen seam die fachlichen Fähigkeiten jedes Zustands und die gültigen Übergänge ab. Das kleine interface besteht aus `getRoundPolicy(state)` und `getRoundTransition(state, action)`. React nutzt die Policy für sichtbare Möglichkeiten; der Worker erzwingt dieselben Regeln unabhängig von der Darstellung.

Während einer offenen Runde sind Teilnehmer- und Platzkonfiguration gesperrt. Ergebniseingabe ist in `running`, `paused` und `results` möglich; gespeicherte Ergebnisse abgeschlossener Runden bleiben korrigierbar. `discarded` gehört zum persistenten Lebenszyklus, wird aber nicht als aktuelle Runde im Event-DTO ausgeliefert. Zeitberechnung, SQL und Darstellung bleiben bewusst bei ihren jeweiligen Aufrufern, damit das Regel-Modul reine Berechnung ohne I/O bleibt.

```mermaid
flowchart LR
    UI[React-Oberfläche] -->|getRoundPolicy| RULES[Rundenregel-Modul]
    RESULTS[Ergebnisführung] -->|getRoundPolicy| RULES
    WORKER[Worker-Routen] -->|Policy + Transition| RULES
    RULES -->|Fähigkeiten| UI
    RULES -->|Fähigkeiten| RESULTS
    RULES -->|Folgezustand| WORKER
```

## Turnierabschluss und Rundenplanung

Erstellen und Einstellungen akzeptieren `plannedRoundCount` als positive Ganzzahl oder `null`. Fehlende Angaben beim Erstellen bleiben für bestehende Aufrufer unbegrenzt. Eine Änderung ist nur vor der ersten Veröffentlichung oder zwischen abgeschlossenen Runden erlaubt; eine feste Gesamtzahl muss oberhalb der abgeschlossenen Rundenzahl liegen. Die Standarddauer bleibt während einer offenen Runde für Folgerunden änderbar.

Der Abschluss der letzten geplanten Runde schreibt Rundenzustand und `finished_at` gemeinsam. Zeitablauf und das Speichern eines Ergebnisses beenden das Turnier nicht. `/finish` erlaubt den vorzeitigen Abschluss nach mindestens einer gewerteten Runde, solange keine Runde offen ist. `/resume` verlangt eine neue gültige Planung und entfernt den Abschlusszeitpunkt; archivierte Turniere bleiben davon ausgeschlossen.

Die öffentliche Ansicht zeigt bei `finished_at` die Endwertung und aktualisiert sich weiter, damit Berichtigungen und eine spätere Fortsetzung sichtbar werden. Teilnehmer- und Platzkonfiguration sowie neue Runden sind bei Abschluss oder Archivierung gesperrt. Ergebnisberichtigungen bleiben wie bisher möglich. Die Bestenliste berücksichtigt weiterhin bereits gespeicherte Spielergebnisse vor dem Rundenabschluss.

Einstellungen, Auslosung, Rundenaktionen, Rundenabschluss, `/finish` und `/resume` akzeptieren optional `expectedRevision`. Die neuen Planungsdialoge und Auslosung senden die angezeigte Version; bestehende Aufrufer bleiben ohne dieses Feld nutzbar. Unabhängig davon beginnt jeder Konfigurations- und Lebenszyklusschreibvorgang mit einer Versionsprüfung im selben D1-Batch. Bei Abweichung verletzt die Prüfung gezielt den benannten Constraint `event_revision_conflict`: D1 rollt den gesamten Batch zurück, der Worker antwortet mit HTTP 409 und `code: "event_conflict"`. Ein gewöhnliches bedingtes UPDATE würde nur null Zeilen ändern und nachfolgende Statements trotzdem zulassen.

Ergebnisänderungen erhöhen diese Version bewusst nicht, damit parallele Ergebniseingaben auf verschiedenen Plätzen unabhängig bleiben. Veraltete Planungsdialoge behalten ihre Eingaben und übernehmen keine neue Version stillschweigend; nach einem Konflikt müssen sie geschlossen und erneut geöffnet werden.

## Manuelle Rundenaufstellung

Der Editor verwaltet nur einen lokalen Entwurf. Er zeigt aktive Teilnehmer alphabetisch mit Emoji, verhindert doppelte Auswahl und berechnet „Setzen aus“ aus allen nicht eingeteilten aktiven Teilnehmern. Veröffentlichen erfordert mindestens einen vollständig besetzten Platz. Eine veröffentlichte, noch nicht gestartete Runde kann als Vorlage geöffnet und nach Bearbeitung unter derselben Rundennummer ersetzt werden. Ein geänderter Entwurf wird beim Schließen oder Navigieren nicht ohne Rückfrage verworfen.

`POST /api/admin/events/:id/rounds/manual` erhält Platz-IDs und je zwei Spieler-IDs für beide Teams sowie die angezeigte `expectedRevision`. Der Worker prüft jede ID gegen aktive Plätze und Spieler der Veranstaltung, vollständige Vierergruppen sowie eindeutige Belegung. Die übrigen aktiven Spieler schreibt er selbst als Aussetzende. Ein ungültiger Entwurf verändert die veröffentlichte Runde nicht.

Auslosung und manuelle Eingabe rufen beide `publishRound` auf. Dieser Weg schreibt die neue Runde, Matches mit Platznamen-Snapshots, Teilnahmeprotokoll und gegebenenfalls das Verwerfen der bisherigen veröffentlichten Runde atomar mit der Versionsprüfung. Nach dem Rundenabschluss landen manuelle Paarungen in derselben Partner- und Gegnerhistorie wie ausgeloste. Die Aussetzerprognose in der Teilnehmerverwaltung bezieht sich weiterhin ausdrücklich auf die automatische Auslosung.

## Ergebnisführung

Die Turnierleitungsansicht überschreitet die Ergebnis-seam über zwei interfaces: `useRoundResults` für die laufende Runde und `useResultCorrection` für spätere Korrekturen. Beide verwenden dieselbe private Zustandsmaschine. Ihre implementation hält Entwurf, bestätigten Stand, laufenden Schreibvorgang und Fehlerzustand zusammen.

```mermaid
flowchart LR
    UI[Turnierleitungsansicht] -->|Nutzerabsichten| RESULTS[Ergebnisführungs-module]
    RESULTS -->|fachlicher Zustand| UI
    RESULTS -->|vorläufiger mutate-adapter| HTTP[Worker]
    RESULTS --> STATE[private Zustandsmaschine]
```

Schreibvorgänge werden pro Match serialisiert. Während ein Ergebnis gespeichert wird, ist ein weiterer Schreibvorgang für dasselbe Match gesperrt. Verschiedene Matches dürfen weiterhin parallel speichern. Das interface ist zugleich die Testfläche und wird mit React Testing Library geprüft.

`WinnerSelection.tsx` hält die Auswahl zunächst lokal. „Ergebnis speichern“ sendet `{ "winner": "teamA" | "teamB" }` an `PUT /api/admin/matches/:id/result`. Abbrechen schreibt nichts.

Migration `0006_match_winner.sql` ergänzt `matches.winner` und leitet den Sieger bestehender Ergebnisse aus dem alten Spielstand ab. `team_a_games` und `team_b_games` bleiben als Archiv unverändert in der Datenbank, werden aber weder gelesen noch beschrieben noch über die API ausgeliefert. Spätere Korrekturen ändern nur `winner`. Die Migration muss vor dem neuen Worker angewendet werden, und zwar nicht während einer laufenden Runde: Ergebnisse, die der alte Worker nach der Migration speichert, haben keinen `winner`.

Die Bestenliste ordnet allein nach Siegen. Gleich viele Siege ergeben denselben Rang; danach wird gezählt wie im Sport üblich (1, 1, 3). Innerhalb eines Rangs wird alphabetisch sortiert.

## Platz-Skins und Schleifchen

Migration `0005_court_skins.sql` ergänzt `courts.skin` und `events.last_court_skin`, jeweils mit dem Standard `green` und einem Constraint für `green`, `clay` und `hard`. Dadurch beginnen bestehende Turniere und Plätze mit Grün. Die bestehenden POST-/PATCH-Endpunkte für Plätze akzeptieren optional `skin`. Ohne Angabe erbt ein neuer Platz den zuletzt bestätigten Skin seines Turniers. Änderung und gemerkter Standard werden im selben Batch mit der bisherigen Versionsprüfung geschrieben. Namensänderungen ohne Skin ändern den Standard nicht. Berechtigungen, Konfigurationssperren und Konfliktantworten bleiben erhalten. Beide Event-DTOs liefern die Platzfarbe auch an die öffentliche Darstellung.

`src/domain/ribbons.ts` ordnet jeder Rundennummer eine von zwölf Varianten zu; nach zwölf Runden wiederholt sich die Folge. Neuauslosungen derselben Rundennummer behalten die Variante. Die Teilnehmer-App zeigt Siege ausschließlich aus bestätigten `played`-Ergebnissen; ausstehende Ergebnisse zählen nicht. Gespeicherte Siege in einer offenen Runde zählen wie in der Bestenliste bereits vor deren Abschluss. Korrekturen erscheinen beim nächsten bestätigten Abruf. Zusätzliche Datenbankfelder, Endpunkte oder Belohnungsregeln sind hierfür nicht erforderlich.

## Matchmaking

Die Funktion erhält aktive Spieler mit ihren bisherigen Einsätzen, die Zahl der Plätze, bisherige Paarungen und einen Seed. Die Spielstärke spielt keine Rolle; der Rang entsteht nur aus den Ergebnissen für die Bestenliste.

Wer am häufigsten gespielt hat, setzt aus. Bei Gleichstand entscheidet die Rotation, und niemand soll zweimal hintereinander aussetzen. Danach sucht ein simuliertes Abkühlen mit 20.000 Tauschschritten die Aufstellung mit den kleinsten Kosten:

1. wiederholte Partnerschaften (Gewicht 30, mit dem Quadrat der Häufigkeit)
2. wiederholte Gegner (Gewicht 4, mit dem Quadrat der Häufigkeit)
3. Begegnungen in der anderen Rolle (Gewicht 2), damit zuerst neue Leute zusammenkommen

So spielt jeder erst mit und gegen alle anderen, bevor sich Paarungen häufen. Gleicher Datenstand plus gleicher Seed liefert dieselbe Auslosung; Unit-Tests sichern Deterministik und Rotation.

## Fehlergrenzen und Protokollierung

Erwartete Validierungs- und Zustandsfehler erhalten stabile 4xx-Antworten. Unerwartete Fehler werden strukturiert mit Methode und Pfad protokolliert; die Antwort gibt keine internen Details preis. Produktive Observability wird in diesem Portfolio-Repository nicht automatisch aktiviert, weil dies eine Änderung der produktiven Cloudflare-Konfiguration wäre.
