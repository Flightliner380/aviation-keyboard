import { shallowRef } from 'vue'
import type { AviationHistoryEntry, AviationHistoryType } from '../types/aviation-keyboard'

/**
 * Lokale Eingabehistorie (IndexedDB, mit reinem Speicher-Fallback).
 * Es werden keine Daten an externe Server gesendet.
 */

const DB_NAME = 'aviation-keyboard'
const STORE = 'history'
const MAX_PER_TYPE = 200

const entries = shallowRef<AviationHistoryEntry[]>([])
let loadPromise: Promise<void> | null = null
let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE, { keyPath: 'key' })
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDb()
  if (!db) return undefined
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode)
      const request = run(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request ? request.result : undefined)
      tx.onerror = () => resolve(undefined)
      tx.onabort = () => resolve(undefined)
    } catch {
      resolve(undefined)
    }
  })
}

function isEntry(value: unknown): value is AviationHistoryEntry {
  if (!value || typeof value !== 'object') return false
  const e = value as Record<string, unknown>
  return (
    typeof e.key === 'string' &&
    (e.type === 'REG' || e.type === 'TYPE') &&
    typeof e.value === 'string' &&
    typeof e.count === 'number' &&
    typeof e.lastUsed === 'number'
  )
}

function ensureLoaded(): Promise<void> {
  loadPromise ??= (async () => {
    const stored = await withStore<unknown[]>('readonly', (store) => store.getAll())
    if (Array.isArray(stored)) {
      // Während des Ladens neu erfasste Einträge nicht überschreiben.
      const known = new Set(entries.value.map((e) => e.key))
      entries.value = [...entries.value, ...stored.filter(isEntry).filter((e) => !known.has(e.key))]
    }
  })()
  return loadPromise
}

async function pruneType(type: AviationHistoryType): Promise<void> {
  const ofType = entries.value.filter((e) => e.type === type)
  if (ofType.length <= MAX_PER_TYPE) return
  const doomed = [...ofType]
    .sort((a, b) => a.count - b.count || a.lastUsed - b.lastUsed)
    .slice(0, ofType.length - MAX_PER_TYPE)
  const doomedKeys = new Set(doomed.map((e) => e.key))
  entries.value = entries.value.filter((e) => !doomedKeys.has(e.key))
  await withStore('readwrite', (store) => {
    doomed.forEach((e) => store.delete(e.key))
  })
}

export function useAviationHistory() {
  /** Lädt die Historie einmalig aus IndexedDB. */
  function load(): Promise<void> {
    return ensureLoaded()
  }

  /** Erfasst eine Verwendung (Häufigkeit +1, Zeitstempel aktualisieren, keine Duplikate). */
  async function record(type: AviationHistoryType, value: string): Promise<void> {
    const clean = value.trim()
    if (!clean) return
    await ensureLoaded()

    const key = `${type}:${clean}`
    const now = Date.now()
    const existing = entries.value.find((e) => e.key === key)
    const updated: AviationHistoryEntry = existing
      ? { ...existing, count: existing.count + 1, lastUsed: now }
      : { key, type, value: clean, count: 1, lastUsed: now }

    entries.value = existing
      ? entries.value.map((e) => (e.key === key ? updated : e))
      : [...entries.value, updated]

    await withStore('readwrite', (store) => {
      store.put(updated)
    })
    await pruneType(type)
  }

  function getEntries(type: AviationHistoryType): AviationHistoryEntry[] {
    return entries.value.filter((e) => e.type === type)
  }

  async function clear(): Promise<void> {
    entries.value = []
    await withStore('readwrite', (store) => {
      store.clear()
    })
  }

  return { entries, load, record, getEntries, clear }
}
