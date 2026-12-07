import { fileURLToPath } from 'node:url'

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

/**
 * Nuxt Layer "Aviation Keyboard".
 *
 * Einbindung in ein Projekt: `extends: [...]` (siehe README).
 * Vorausgesetzt werden im Projekt: nuxt, vue, vuetify 4 (inkl. `vuetify/styles`)
 * und eine Icon-Schrift für `mdi-…` (z. B. @mdi/font).
 *
 * Eigene Daten: Der Alias `#aviation-data` zeigt auf `app/data` dieses Layers.
 * Ein Projekt kann ihn in der eigenen `nuxt.config.ts` auf einen anderen Ordner
 * mit `registration-prefixes.json` und `aircraft-types.json` umbiegen.
 */
export default defineNuxtConfig({
  alias: {
    '#aviation-data': fromHere('./app/data'),
  },
  css: [fromHere('./app/assets/main.css')],
})
