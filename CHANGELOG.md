# Changelog

## 0.1.0 – Unreleased
- Projektgerüst: Nuxt 4, Vue 3, Vuetify 4, TypeScript strict, PWA (`@vite-pwa/nuxt`)
- Zentrale Typen, Eingaberegeln, Feld-Erkennung, Eingabeverarbeitung, Layouts, i18n, Native-Tastatur-Unterdrückung

## 0.2.0
- Composables (Settings, History/IndexedDB, Keyboard-Manager, Input, Suggestions), JSON-Daten, Komponenten, Plugins, Testseite, PWA-Icons

## 0.3.0
- Typecheck und Build bereinigt (Vite-Plugin-Typing), Favicon ergänzt
- Browser-Smoke-Test (28 Prüfungen: alle Feldtypen, Cursor/Selektion, native Felder, Deaktivierung) bestanden
- README mit Installation, Datenformat und iOS-/Android-Testhinweisen

## 0.4.0
- INFO-Feldtyp entfernt: `data-aviation="INFO"` (und jeder unbekannte Wert) nutzt die native Tastatur
- REG: Zeichen `.` und Leerzeichen erlaubt; Leerzeichen werden bereinigt (kein führendes/doppeltes live, abschließende beim Verlassen)
- Testseite, README und Browser-Smoke-Test (32 Prüfungen) angepasst

## 0.5.0
- Umbau zum Nuxt Layer (`extends`): relative Imports, explizite Vuetify-Imports, Alias `#aviation-data` für eigene Daten
- Beispiel-App in `.playground/` (Vuetify-Plugin, PWA, Testseite mit Theme-Umschalter)
- Theme-Einstellung aus den Tastatur-Einstellungen entfernt: die Tastatur folgt dem Vuetify-Theme des Projekts
- README: Einbindung, privates GitHub-Repo (Tags, Fine-grained Token), Cloudflare-Secret

## 0.6.0
- GitHub Actions: `release.yml` (GitHub Release bei Tag `v*`, mit Versions- und Changelog-Prüfung, Typecheck, Build) und `ci.yml` (Pull Requests, `main`)
- README: Ablauf zum Veröffentlichen einer neuen Version

## 0.7.0
- REG: Kennzeichen-Formatierung anhand der Präfix-Liste (`daias` → `D-AIAS`, `n454aa` → `N454AA`, `9hle5n` → `9H-LE5N`); Eintrag mit `-` = Trennstrich, ohne `-` = kein Trennstrich, längster Präfix gewinnt, Werte mit `-`/`.`/Leerzeichen bleiben
- Vorschlags-Chip „→ …“ in der Vorschlagszeile; automatische Formatierung beim Verlassen und mit Enter, abschaltbar in den Einstellungen
- Präfix-Liste um die genannten Präfixe erweitert (u. a. `I-`, `B-`, `C-`, `2-`, `RDPL-`, `BNMAU-`, `CCCP-`, `DDR-`, `A4O-`, `T8A-`, `4YB-`, `9XR-`, `JA`, `HL`, `UK`, `ZZ`, `9H-`)
- Daten-Logik in `useAviationData` ausgelagert; Browser-Test auf 53 Prüfungen erweitert

## 0.8.0
- Neue Einstellung „Bildschirmtastatur“: Automatisch (nur Touch) / Immer / Nie
- Ohne sichtbare Tasten bleiben alle Regeln aktiv; bei REG und TYPE erscheint weiterhin die Vorschlagszeile (ohne Sprach-/Layout-Taste)
- `inputmode="none"` und Readonly-Fallback nur noch bei sichtbaren Tasten; Wechsel der Einstellung wirkt sofort auf das aktive Feld
- Browser-Tests: Touch (53 Prüfungen) und Desktop (24 Prüfungen)

## 0.9.0
- REG: zusätzlich `+` und `#` erlaubt (`@` nicht)
- AIRLINE_ICAO/AIRLINE_IATA: Maximallänge jetzt 6 (statt 3/2), erlaubt `A–Z 0–9 - @ #`
- REG-Vorschlag: neuer Chip „wie getippt“ (z. B. FHAAF) neben „→ F-HAAF“; bestätigt den Wert gegen die automatische Formatierung beim Verlassen, bis der Wert geändert wird
- Formatierung lässt Werte mit jedem Zeichen außer `A–Z 0–9` unverändert
- Browser-Tests: Touch 72, Desktop 24 Prüfungen

## 0.10.0
- Systemtastatur-Modus: Einstellung „Nur Vorschläge“ (ersetzt „Nie“) – Vorschlagszeile wird über den Visual Viewport über der geöffneten Systemtastatur gehalten (iOS/Android)
- Eingabe-Hinweise bei Systemtastatur: `autocorrect="off"`, `spellcheck="false"`, `autocapitalize="characters"`, `autocomplete="off"` (nur wenn leer); Originalwerte werden wiederhergestellt
- Fix: Die Bestätigung „wie getippt“ endet bei jeder Änderung des Wertes (vorher lebte sie beim Rücktippen auf denselben Wert wieder auf)
- Browser-Tests: Touch 81, Desktop 34 Prüfungen (inkl. simuliertem Visual Viewport)

## 0.10.1
- Die Chips „→ F-HAAF“ (formatiert) und „FHAAF“ (wie getippt) zeigen keinen Zusatztext mehr („Formatieren“/„wie getippt“, „Format“/„as typed“); die Beschriftung bleibt nur als unsichtbarer `aria-label` für Screenreader
- Browser-Tests: Touch 85, Desktop 34 Prüfungen

## 0.10.2
- Fix: `postinstall` (`nuxt prepare .playground`) in `dev:prepare` umbenannt. Es lief beim Installieren des Pakets im Zielprojekt mit und ließ `npm install` scheitern
- `files` in der `package.json`: Das Paket enthält nur `app/`, `nuxt.config.ts`, README und CHANGELOG (27 statt 38 Dateien, ohne Playground und Workflows)
- Workflows `ci.yml` und `release.yml` führen vor dem Typecheck `npm run dev:prepare` aus
- README: lokale Einbindung per npm (Ordner verlinken, `npm pack`, Pfad); Test in frischem Nuxt-4-Projekt
