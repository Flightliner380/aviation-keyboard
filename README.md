# Aviation Keyboard – Nuxt-4-Layer (Vue 3 / Vuetify 4)

Eigene, mobile Aviation-Tastatur, die die native iOS-/Android-Tastatur **nur** für erkannte
oder ausdrücklich markierte Aviation-Felder ersetzt. Alle anderen Felder behalten die native Tastatur.

Dieses Repo ist ein **Nuxt Layer**: Komponenten, Composables, Plugin und Daten werden per `extends`
in andere Nuxt-4-Projekte eingebunden. Im Ordner `.playground/` liegt eine eigenständige Beispiel-App
(inkl. PWA) zum Entwickeln und Testen.

- Nuxt 4 (`ssr: false`), Vue 3 Composition API, Vuetify 4, TypeScript (`strict`)
- Keine Telemetrie, keine externen Aufrufe; Einstellungen in `localStorage`, Historie in IndexedDB
- Die Tastatur folgt automatisch dem Vuetify-Theme (hell/dunkel) des Projekts

## Entwickeln (Playground)

```bash
npm install
npm run dev          # Playground, Testseite: /aviation-keyboard-test
npm run dev:prepare   # optional: Typen für die IDE erzeugen
npm run typecheck
npm run generate     # statische PWA → .playground/.output/public
```

## In einem Projekt verwenden

**Voraussetzungen im Projekt:** `nuxt ^4`, `vue ^3.5`, `vuetify ^4` (inkl. `vuetify/styles`) und eine
Icon-Schrift für `mdi-…`-Icons (z. B. `@mdi/font`). Der Layer bringt Vuetify nicht selbst mit und
benötigt weder `vite-plugin-vuetify` noch ein PWA-Modul.

**1. Layer einbinden** (`nuxt.config.ts` des Projekts):

```ts
export default defineNuxtConfig({
  ssr: false,
  extends: [['github:DEIN-ORG/aviation-keyboard#v0.5.0', { install: true }]],
})
```

`DEIN-ORG` und Repo-Name entsprechend anpassen; nach dem `#` steht der Git-Tag (feste Version).

**2. Tastatur einhängen** (`app/app.vue`, innerhalb von `<v-app>`):

```vue
<v-app>
  <v-main><NuxtPage /></v-main>
  <AviationKeyboard />
</v-app>
```

**3. Felder markieren:** `data-aviation="REG"` usw. (siehe unten). Einstellungen (Sprache, Layout, ein/aus,
Historie löschen) liefert `<AviationKeyboardSettings />`, z. B. in einem `v-dialog`.

## Lokal per npm einbinden (Ordner auf dem Rechner)

Pfade entsprechend anpassen. In allen Fällen danach im Projekt: `extends: ['aviation-keyboard-layer']`
(bei Variante C stattdessen der Pfad) und `<AviationKeyboard />` in `app/app.vue`.

**A: Ordner verlinken** (Änderungen am Layer sind sofort im Projekt sichtbar)
```bash
cd mein-projekt
npm install ../aviation-keyboard
```
Die `package.json` erhält `"aviation-keyboard-layer": "file:../aviation-keyboard"`.

**B: Paket packen und installieren** (Kopie, wie aus einer Registry)
```bash
cd aviation-keyboard && npm pack                 # erzeugt aviation-keyboard-layer-<version>.tgz
cd ../mein-projekt && npm install ../aviation-keyboard/aviation-keyboard-layer-<version>.tgz
```

**C: ohne npm** – `extends: ['../aviation-keyboard']` direkt auf den Ordner.

Getestet in einem frischen Nuxt-4-Projekt mit eigenem Vuetify (Dev-Modus und Build): A, B und C laufen. Das Paket
enthält nur `app/`, `nuxt.config.ts`, README und CHANGELOG. Es führt beim Installieren keine Skripte aus.

**Wichtig:** `file:`-Pfade gelten nur auf diesem Rechner. Für CI und Cloudflare-Builds ist das ungeeignet, weil der
Server den Ordner nicht hat. Dafür das private GitHub-Repo (`extends` mit Git-Tag) oder eine Registry verwenden.

## Privates GitHub-Repo und Cloudflare

1. Repo auf GitHub als **privat** anlegen und diesen Ordner pushen. Pro Version einen Tag setzen
   (`git tag v0.5.0 && git push --tags`). Die Tags dieses Projekts liegen bereits im Git-Verlauf.
2. **Token:** In GitHub unter *Settings → Developer settings → Fine-grained personal access tokens* einen Token
   erzeugen, der nur auf dieses Repo zugreift, mit **Contents: Read-only**. Besser als persönlicher Token ist
   ein eigener Bot-/Service-Account oder eine Deploy-Lösung der Organisation.
3. **Lokal:** `export GIGET_AUTH=<token>` (z. B. in der Shell-Konfiguration), dann `npm install`/`npm run dev`.
4. **Cloudflare (Pages/Workers Builds):** im Projekt unter *Settings → Variables and Secrets* die Variable
   `GIGET_AUTH` als **Secret** für die Build-Umgebung anlegen. Zusätzlich `NODE_VERSION=22`.
   Build-Befehl `npm run build` bzw. `npm run generate`, Ausgabeordner je nach Cloudflare-Setup.
   Den Token nie im Repo oder in `nuxt.config.ts` ablegen.
5. Update: Tag im `extends` des Projekts erhöhen, Lockfile/Build neu ausführen.

### Neue Version veröffentlichen (GitHub Actions)

Der Workflow `.github/workflows/release.yml` erstellt bei jedem Tag `v*` ein GitHub Release.

1. Neuen Abschnitt `## X.Y.Z` in `CHANGELOG.md` schreiben und `version` in `package.json` auf `X.Y.Z` setzen.
2. Committen, pushen, taggen: `git tag vX.Y.Z && git push --tags`.
3. Der Workflow bricht ab, wenn Tag und `package.json`-Version nicht übereinstimmen, der Changelog-Abschnitt
   fehlt oder Typecheck/Build fehlschlagen. Sonst entsteht das Release mit dem Changelog-Text.
4. In den Projekten den Tag im `extends` auf `#vX.Y.Z` erhöhen.

`.github/workflows/ci.yml` führt bei Pull Requests und Pushes auf `main` Typecheck und Build aus.
Die Workflows brauchen keine eigenen Secrets (Standard-`GITHUB_TOKEN`). In den Repo-Einstellungen unter
*Actions → General* müssen Workflows aktiv sein.

Hinweise:
- Die ausgelieferte App enthält den Tastatur-Code und ist für Besucher im Browser sichtbar. Privat bleiben
  Quellcode und Layer-Repo.
- Dieser Weg wurde nicht gegen ein echtes privates GitHub-Repo oder einen echten Cloudflare-Build getestet,
  nur gegen ein lokales Testprojekt (`extends` per Pfad). Prüfe ihn einmal mit einem Test-Deployment.
- Alternative bei vielen Projekten: privates npm-Paket über GitHub Packages (`@scope/name`, Token per `.npmrc`).
  GitHub Packages akzeptiert nur klassische Tokens mit `read:packages`, keine Fine-grained Tokens.
  Dafür müsste `"private": true` in der `package.json` entfernt und ein Scope gesetzt werden.

## Feldtypen

| `data-aviation` | Verhalten |
|---|---|
| `REG` | Präfix-Vorschläge (ersetzen das Token vor dem Cursor, kein Leerraum); Zeichen `A–Z 0–9 - . + #` und Leerzeichen, Großbuchstaben; Leerzeichen werden bereinigt (kein führendes, kein doppeltes, kein abschließendes beim Verlassen); Kennzeichen-Formatierung, siehe unten |
| `TYPE` | ICAO-Typ, Suche/Autovervollständigung, max. 4 Zeichen `A–Z 0–9` |
| `AIRLINE_ICAO` | max. 6 Zeichen `A–Z 0–9 - @ #`, Großbuchstaben |
| `AIRLINE_IATA` | max. 6 Zeichen `A–Z 0–9 - @ #`, Großbuchstaben |
| `UPPERCASE` | beliebiger Text, automatisch GROSS; `.` und `-` direkt auf der Tastatur |
| `off` / `none` / `native` | erzwingt die native Tastatur (ebenso jeder unbekannte Wert, auch `INFO`) |

```vue
<v-text-field v-model="reg" label="Registration" data-aviation="REG" />
<input data-aviation="UPPERCASE">
```

Bei Vuetify landet `data-aviation` auf dem Wrapper (`.v-input`), nicht auf dem `<input>`.
Die Erkennung wertet deshalb Input **und** Wrapper aus.

### Erkennung (konservativ)

1. `data-aviation` hat immer Vorrang; ein ungültiger Wert ergibt die native Tastatur.
2. Ohne `data-aviation`: nur eindeutige Mehrwort-Phrasen (z. B. `aircraft-type`, `airline-icao`) in
   `name`, `id`, `placeholder`, `aria-label`, `autocomplete`, CSS-Klassen. Mehrdeutige Treffer → native Tastatur.
3. `UPPERCASE` wird nie automatisch erkannt. Unbekannte Felder behalten immer die native Tastatur. Der frühere Typ `INFO` entfällt: Felder damit nutzen die native Tastatur.
4. Deaktivierte, schreibgeschützte und nicht-textuelle Felder (`password`, `email`, `number` …) bleiben nativ.

## Bildschirmtastatur anzeigen (Desktop und Touch)

Einstellung „Bildschirmtastatur“ (Standard: **Automatisch**):

| Modus | Verhalten |
|---|---|
| Automatisch | Mit Maus/Trackpad als primärem Zeiger (`pointer: fine` und `hover: hover`) keine Tasten, sonst Tasten wie gewohnt |
| Immer | Tasten immer anzeigen |
| Nur Vorschläge | Keine eigenen Tasten; die **Systemtastatur** (iOS/Android) wird verwendet, Vorschlagszeile und Regeln bleiben aktiv |

Ohne Tasten gilt:
- **Die Regeln bleiben aktiv:** Großschreibung, Zeichenfilter, Maximallänge, Leerzeichen-Bereinigung und Kennzeichen-Formatierung
  gelten auch bei Hardware-Tastatur und Einfügen.
- **Vorschlagszeile:** Bei REG und TYPE erscheint weiterhin die schmale Vorschlagszeile (ohne Sprach-/Layout-Tasten),
  bei den anderen Feldtypen gar kein Panel.
- **`inputmode="none"` entfällt**, damit die Systemtastatur auf Touch-Laptops nicht ungewollt unterdrückt wird.
  Das Attribut wird nur gesetzt, solange die Tasten sichtbar sind; ein Wechsel der Einstellung wirkt sofort auf das aktive Feld.
- **Systemtastatur (Desktop und Touch):** Die Vorschlagszeile wird über den Visual Viewport (`visualViewport`) knapp
  über der geöffneten Systemtastatur gehalten. Solange das Feld aktiv ist, setzt die Tastatur die Eingabe-Hinweise
  `autocorrect="off"`, `spellcheck="false"`, `autocapitalize="characters"` (bei Großbuchstaben-Feldern) und
  `autocomplete="off"` (nur wenn das Feld keinen Wert hat). Vorhandene Werte des Projekts werden beim Verlassen
  wiederhergestellt. Mit eigenen Tasten werden diese Hinweise nicht gesetzt.
- **Grenzen:** Das sind nur Hinweise an Browser und Tastatur. iOS blendet die Vorhersageleiste trotz `autocorrect="off"`
  nicht immer aus. Gboard (Android) ignoriert `autocapitalize` teilweise und arbeitet mit Zeichenkomposition: ungültige
  Zeichen erscheinen kurz und werden dann entfernt, der Cursor kann springen.
- Die Erkennung „Gerät hat Maus“ ist bei Laptops mit Touchscreen nicht eindeutig; dort ggf. manuell auf „Immer“ stellen.
- Wird die Aviation-Tastatur in den Einstellungen komplett abgeschaltet, entfallen auch die Regeln.

## Kennzeichen automatisch formatieren (REG)

Die Formatierung stützt sich ausschließlich auf die Präfix-Liste (`registration-prefixes.json`):

- Eintrag **mit** Bindestrich (`D-`, `RDPL-`, `9H-`): Trennstrich wird eingefügt.
- Eintrag **ohne** Bindestrich (`N`, `JA`, `HL`, `UK`, `ZZ`): kein Trennstrich.
- Es gilt der **längste passende Präfix** am Anfang; dahinter muss mindestens ein Zeichen folgen.
- Enthält der Wert ein Zeichen außer `A–Z 0–9` (`-`, `.`, `+`, `#`, Leerzeichen; z. B. `T.12-12`, `D-AIAS`), bleibt er unverändert.
- Ohne passenden Präfix bleibt der Wert wie getippt (nur Großbuchstaben).
- Bei mehreren Einträgen mit gleicher Basis (`JA` und `JA-`) gilt der erste.

| Eingabe | Ergebnis |
|---|---|
| `daias` | `D-AIAS` |
| `oefds` | `OE-FDS` |
| `n454aa` | `N454AA` |
| `zz330` | `ZZ330` |
| `9hle5n` | `9H-LE5N` |
| `rdpl123` | `RDPL-123` |
| `T.12-12` | `T.12-12` |

**Vorschlag:** Weicht die Formatierung vom Wert ab, zeigt die Vorschlagszeile zwei Chips vorn:
„→ F-HAAF“ (formatiert) und „FHAAF“ (gestrichelter Rand, **wie getippt**). Beide Chips zeigen nur den Wert, ohne Zusatztext;
Screenreader bekommen eine unsichtbare Beschriftung. Antippen übernimmt den Wert. „Wie getippt“ markiert
den Wert als bestätigt: Er wird beim Verlassen **nicht** formatiert, solange er unverändert bleibt. Ändert
man ihn, gilt die Bestätigung nicht mehr. Der Chip „wie getippt“ erscheint nur, wenn die Formatierung abweicht. **Automatisch** wird beim Verlassen des Feldes und mit Enter formatiert; das lässt
sich in den Einstellungen abschalten („Kennzeichen automatisch formatieren“). Der Chip bleibt auch dann verfügbar.

**Wichtig:** Die mitgelieferte Liste ist nur ein Startpunkt. Für alle Länder muss deine vollständige Liste
in `#aviation-data` liegen. Länder ohne Eintrag werden nicht formatiert. Bei überlappenden Präfixen
(z. B. `D` und `D2`) kann der längste Treffer in seltenen Fällen falsch sein; wer den Bindestrich selbst tippt,
umgeht die Automatik.

## Eigene Daten einfügen

Die Dateien in `app/data/` des Layers enthalten nur die Beispiele aus der Projektanweisung. Ein Projekt
biegt den Alias `#aviation-data` auf einen eigenen Ordner um, der `registration-prefixes.json` und
`aircraft-types.json` enthält:

```ts
// nuxt.config.ts des Projekts
import { fileURLToPath } from 'node:url'
export default defineNuxtConfig({
  alias: { '#aviation-data': fileURLToPath(new URL('./app/aviation-data', import.meta.url)) },
})
```

Die Reihenfolge der Einträge dient als Priorität (nach der Historie). Beide Formate sind erlaubt:

```jsonc
// registration-prefixes.json – Objekte oder reine Strings
[{ "prefix": "D-", "country": "Deutschland" }, "HB-"]

// aircraft-types.json – Objekte oder reine Strings
[{ "designator": "A320", "name": "Airbus A320" }, "B738"]
```

Ungültige Einträge und Duplikate werden beim Laden verworfen. Die Daten liegen in eigenen Chunks
und werden vom Service Worker vorgecacht.

## Projektstruktur

```text
nuxt.config.ts                      Layer-Konfiguration (Alias #aviation-data, CSS)
app/                                der Layer
├── assets/main.css
├── components/aviation-keyboard/   Keyboard, Key, SuggestionBar, Settings
├── composables/                    useAviationKeyboard (Lifecycle), …Input, …History, …Settings, …Suggestions
├── data/                           aircraft-types.json, registration-prefixes.json
├── plugins/aviation-keyboard.client.ts
├── types/aviation-keyboard.ts      zentrale Typen
└── utils/                          Erkennung, Regeln, Layouts, Input-Handler, i18n, Native-Tastatur
.playground/                        Beispiel-App (Vuetify-Plugin, PWA, Testseite)
```

## Funktionsweise

- **Native Tastatur:** (nur bei sichtbaren Tasten) `inputmode="none"` wird schon bei `pointerdown` (vor dem Fokus) gesetzt und beim
  Verlassen oder Deaktivieren wieder entfernt bzw. auf den Originalwert zurückgesetzt. Kein pauschales `readonly`.
  Fallback: Schrumpft der Visual Viewport trotzdem (Browser ignoriert `inputmode`), wird für dieses Feld
  vorübergehend `readonly` gesetzt. Dann ist Einfügen per Systemmenü für dieses Feld gesperrt.
- **Eingabe:** immer an Cursor/Selektion, nie Komplett-Überschreiben. Änderungen laufen als echte
  `input`-Events (`v-model` funktioniert); `change` wird beim Verlassen gemeldet. Regeln (Großschreibung,
  Zeichenfilter, Maximallänge) gelten auch bei Hardware-Tastatur und Einfügen.
- **Tastatur-Fokus:** Tasten reagieren auf `pointerdown` mit `preventDefault`, das Feld behält Fokus und Selektion.
  Per Screenreader/Tastatur ausgelöste Klicks funktionieren ebenfalls.
- **Enter:** in einzeiligen Feldern „Fertig“ (schließt die Tastatur); in Textareas Zeilenumbruch.
- **Sprache und Layout** sind unabhängig: Sprache steuert Beschriftungen und ob Ä Ö Ü ß angeboten werden
  (nur `de`), Layout steuert QWERTZ/QWERTY. In der Vorschlagszeile lassen sie sich direkt umschalten.
- **Historie:** Häufigkeit und letzte Verwendung priorisieren Vorschläge (REG: bekanntes Präfix, TYPE: Designator).
  Löschen über die Einstellungen.

## Testen auf iOS und Android

Automatisch geprüft wurde im emulierten Mobil-Chrome (siehe unten). Das Verhalten der echten
Bildschirmtastaturen muss auf Geräten geprüft werden, da es je Browser und OS-Version abweicht.

1. App über HTTPS bereitstellen (z. B. `npm run generate` und Hosting oder ein Tunnel), auf dem Gerät öffnen.
2. **iOS (Safari und installierte PWA):** „Zum Home-Bildschirm“, dann die Testseite öffnen.
   Prüfen: Aviation-Felder öffnen keine Systemtastatur, `Normal Input`/`Normal Textarea` schon.
   Safe Area unten, Dark Mode, Cursor setzen per Tipp, Auswahl und Einfügen per Langdruck.
3. **Android (Chrome und installierte PWA):** dasselbe; zusätzlich Gboard-Wechsel zwischen Feldern prüfen.
3a. **Systemtastatur-Modus:** Einstellungen → Bildschirmtastatur → „Nur Vorschläge“. Prüfen: Die Zeile mit den Vorschlägen
   liegt sichtbar über der Systemtastatur (auch nach Scrollen und Drehen), Tippen auf Chips behält Fokus und Cursor,
   Großschreibung und Formatierung greifen.
4. Offline: einmal online laden, Flugmodus an, Seite neu laden.
5. Auffälligkeiten: Öffnet die Systemtastatur kurz trotzdem, greift der Viewport-Fallback; bitte Gerät und
   OS-Version notieren.

## Bekannte Grenzen

- Nicht auf echten iOS-/Android-Geräten verifiziert (siehe oben).
- Die Beispiel-JSONs sind bewusst klein; vollständige Listen müssen selbst eingefügt werden.
- Aus der Anweisung nicht festgelegt und daher gewählt: `REG` ohne Maximallänge, `TYPE` max. 4 Zeichen,
  Zifferreihe über den Buchstaben bei REG/TYPE/ICAO/IATA (bei `UPPERCASE` über die Zahlen-Umschaltung).
