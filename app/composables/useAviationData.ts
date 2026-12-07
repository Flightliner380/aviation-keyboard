import { computed, shallowRef } from 'vue'
import type { AircraftTypeEntry, RegistrationPrefix } from '../types/aviation-keyboard'
import { buildFormatRules } from '../utils/aviation-registration-format'

/**
 * Lokale Aviation-Daten (Registrierungspräfixe, ICAO-Typen).
 * Quelle: `#aviation-data/*.json` – ein Projekt kann den Alias auf eigene Dateien umbiegen.
 */

const prefixes = shallowRef<RegistrationPrefix[]>([])
const aircraftTypes = shallowRef<AircraftTypeEntry[]>([])
const formatRules = computed(() => buildFormatRules(prefixes.value))
let dataPromise: Promise<void> | null = null

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

/**
 * Akzeptiert Strings oder Objekte; ungültige Einträge und Duplikate werden verworfen.
 * So kann ein eigenes JSON eingefügt werden, ohne den Code zu ändern.
 */
export function sanitizePrefixes(raw: unknown): RegistrationPrefix[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: RegistrationPrefix[] = []
  for (const item of raw) {
    const rec = asRecord(item)
    const prefix = (typeof item === 'string' ? str(item) : str(rec?.prefix))?.toUpperCase()
    if (!prefix || seen.has(prefix)) continue
    seen.add(prefix)
    out.push({ prefix, country: str(rec?.country) })
  }
  return out
}

export function sanitizeAircraftTypes(raw: unknown): AircraftTypeEntry[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: AircraftTypeEntry[] = []
  for (const item of raw) {
    const rec = asRecord(item)
    const designator = (
      typeof item === 'string' ? str(item) : str(rec?.designator)
    )?.toUpperCase()
    if (!designator || seen.has(designator)) continue
    seen.add(designator)
    out.push({ designator, name: str(rec?.name) })
  }
  return out
}

/** Lädt die JSON-Daten einmalig (eigene Chunks, offline im Service-Worker-Cache). */
function loadData(): Promise<void> {
  dataPromise ??= (async () => {
    try {
      const [p, t] = await Promise.all([
        import('#aviation-data/registration-prefixes.json'),
        import('#aviation-data/aircraft-types.json'),
      ])
      prefixes.value = sanitizePrefixes(p.default as unknown)
      aircraftTypes.value = sanitizeAircraftTypes(t.default as unknown)
    } catch (error) {
      console.error('[aviation-keyboard] Daten konnten nicht geladen werden', error)
      dataPromise = null
    }
  })()
  return dataPromise
}

/** Bekanntes Präfix, mit dem ein Wert beginnt (längster Treffer), sonst `null`. */
export function findKnownPrefix(value: string, known: readonly RegistrationPrefix[]): string | null {
  const upper = value.toUpperCase()
  let best: string | null = null
  for (const { prefix } of known) {
    if (upper.startsWith(prefix) && (!best || prefix.length > best.length)) best = prefix
  }
  return best
}

export function useAviationData() {
  void loadData()
  return { prefixes, aircraftTypes, formatRules, load: loadData }
}
