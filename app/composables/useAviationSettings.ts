import { effectScope, reactive, watch } from 'vue'
import type {
  AviationKeyboardLanguage,
  AviationKeyboardLayout,
  AviationKeyboardVisibility,
  AviationSettings,
} from '../types/aviation-keyboard'

const STORAGE_KEY = 'aviation-keyboard:settings'

const DEFAULTS: Readonly<AviationSettings> = {
  enabled: true,
  language: 'de',
  layout: 'QWERTZ',
  autoFormatReg: true,
  keyboardVisibility: 'auto',
}

const LANGUAGES: readonly AviationKeyboardLanguage[] = ['de', 'en']
const LAYOUTS: readonly AviationKeyboardLayout[] = ['QWERTZ', 'QWERTY']
const VISIBILITIES: readonly AviationKeyboardVisibility[] = ['auto', 'always', 'never']

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

/** Liest und validiert die gespeicherten Einstellungen (fehlertolerant). */
export function loadStoredSettings(): AviationSettings {
  const settings: AviationSettings = { ...DEFAULTS }
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    if (raw) {
      const data: unknown = JSON.parse(raw)
      if (data && typeof data === 'object') {
        const record = data as Record<string, unknown>
        settings.enabled = typeof record.enabled === 'boolean' ? record.enabled : DEFAULTS.enabled
        settings.language = pick(record.language, LANGUAGES, DEFAULTS.language)
        settings.layout = pick(record.layout, LAYOUTS, DEFAULTS.layout)
        settings.keyboardVisibility = pick(
          record.keyboardVisibility,
          VISIBILITIES,
          DEFAULTS.keyboardVisibility,
        )
        settings.autoFormatReg =
          typeof record.autoFormatReg === 'boolean' ? record.autoFormatReg : DEFAULTS.autoFormatReg
      }
    }
  } catch {
    /* localStorage nicht verfügbar oder beschädigt → Standardwerte */
  }
  return settings
}

const state = reactive<AviationSettings>(loadStoredSettings())
let persistenceStarted = false

function startPersistence(): void {
  if (persistenceStarted) return
  persistenceStarted = true
  // Eigener, losgelöster Scope: lebt unabhängig von einzelnen Komponenten.
  effectScope(true).run(() => {
    watch(
      state,
      (value) => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value }))
        } catch {
          /* Speichern nicht möglich – Einstellungen gelten nur für die Sitzung */
        }
      },
      { deep: true },
    )
  })
}

export function useAviationSettings() {
  startPersistence()

  function reset(): void {
    Object.assign(state, DEFAULTS)
  }

  return { settings: state, reset }
}
