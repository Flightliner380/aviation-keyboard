import type {
  AviationKeyDef,
  AviationKeyRow,
  AviationKeyboardPage,
  AviationLayoutOptions,
} from '../types/aviation-keyboard'
import { getStrings } from './aviation-keyboard-i18n'

function charKey(ch: string, width = 1): AviationKeyDef {
  return { id: `char-${ch}`, action: 'char', value: ch, label: ch, width }
}

function charKeys(chars: string, width = 1): AviationKeyDef[] {
  return Array.from(chars).map((ch) => charKey(ch, width))
}

/**
 * Zeichen einer Taste unter Berücksichtigung von Groß-/Kleinschreibung.
 * ß bleibt ß (kein „SS“ beim Tippen); alle anderen Buchstaben werden umgewandelt.
 */
export function resolveKeyChar(def: AviationKeyDef, upper: boolean): string {
  if (def.action === 'space') return ' '
  if (def.action !== 'char' || !def.value) return ''
  if (def.value === 'ß') return 'ß'
  return upper ? def.value.toLocaleUpperCase('de') : def.value
}

function pageKey(
  target: AviationKeyboardPage,
  label: string,
  ariaLabel: string,
  width = 1.5,
): AviationKeyDef {
  return { id: `page-${target}`, action: 'page', value: target, label, width, ariaLabel }
}

/** Baut die Tastenreihen für Layout, Modus, Seite und Sprache. */
export function buildKeyboardRows(options: AviationLayoutOptions): AviationKeyRow[] {
  const t = getStrings(options.language)
  const rows: AviationKeyRow[] = []

  const backspace: AviationKeyDef = {
    id: 'backspace',
    action: 'backspace',
    label: '',
    icon: 'mdi-backspace-outline',
    width: 1.5,
    ariaLabel: t.backspace,
    repeat: true,
  }
  const enter: AviationKeyDef = {
    id: 'enter',
    action: 'enter',
    label: '',
    icon: options.multiline ? 'mdi-keyboard-return' : 'mdi-check',
    width: 1.5,
    ariaLabel: options.multiline ? t.enter : t.done,
  }
  const space: AviationKeyDef = {
    id: 'space',
    action: 'space',
    label: '',
    width: 4,
    ariaLabel: t.space,
  }

  const numbersRow = charKeys('1234567890')

  if (options.page === 'letters') {
    if (options.digitRow) rows.push(numbersRow)

    const qwertz = options.layout === 'QWERTZ'
    const row1 = charKeys(qwertz ? 'qwertzuiop' : 'qwertyuiop')
    const row2 = charKeys('asdfghjkl')
    const row3 = charKeys(qwertz ? 'yxcvbnm' : 'zxcvbnm')
    const eszett = options.mode === 'mixed'

    if (options.umlauts && qwertz) {
      row1.push(charKey('ü'))
      row2.push(charKey('ö'), charKey('ä'))
      if (eszett) row3.push(charKey('ß'))
    }

    rows.push(row1, row2)
    rows.push([
      {
        id: 'shift',
        action: 'shift',
        label: '',
        icon: 'mdi-apple-keyboard-shift',
        width: 1.5,
        ariaLabel: t.shift,
      },
      ...row3,
      backspace,
    ])
    if (options.umlauts && !qwertz) {
      rows.splice(rows.length - 1, 0, charKeys(eszett ? 'äöüß' : 'äöü', 1.2))
    }
    rows.push([
      pageKey('numbers', '123', t.numbers),
      charKey('.', 1.2),
      charKey('-', 1.2),
      space,
      enter,
    ])
    return rows
  }

  if (options.page === 'numbers') {
    rows.push(numbersRow)
    rows.push(charKeys('-/:;()€&@"'))
    rows.push([
      pageKey('symbols', '#+=', t.symbols),
      ...charKeys(".,?!'", 1.4),
      backspace,
    ])
    rows.push([pageKey('letters', 'ABC', t.letters), space, enter])
    return rows
  }

  rows.push(charKeys('[]{}#%^*+='))
  rows.push(charKeys('_\\|~<>$£¥°'))
  rows.push([
    pageKey('numbers', '123', t.numbers),
    ...charKeys(".,?!'", 1.4),
    backspace,
  ])
  rows.push([pageKey('letters', 'ABC', t.letters), space, enter])
  return rows
}
