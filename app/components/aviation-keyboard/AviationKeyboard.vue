<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AviationKeyboardKey from './AviationKeyboardKey.vue'
import AviationSuggestionBar from './AviationSuggestionBar.vue'
import type { AviationKeyDef } from '../../types/aviation-keyboard'
import { buildKeyboardRows } from '../../utils/aviation-keyboard-layouts'
import { getStrings } from '../../utils/aviation-keyboard-i18n'
import { isCharAllowed } from '../../utils/aviation-input-rules'
import { useAviationInput } from '../../composables/useAviationInput'
import { useAviationKeyboard } from '../../composables/useAviationKeyboard'
import { useAviationSettings } from '../../composables/useAviationSettings'
import { useAviationSuggestions } from '../../composables/useAviationSuggestions'

const { settings } = useAviationSettings()
const { activeField, visible, showKeys, page, shift, close } = useAviationKeyboard()
const { rule, keyChar, isKeyDisabled, pressKey, applySuggestion } = useAviationInput()
const { suggestions, commitFieldValue } = useAviationSuggestions()

/** Panel zeigen: mit Tasten, oder (ohne Tasten) nur als Vorschlagszeile für REG/TYPE. */
const panelVisible = computed(
  () => visible.value && !!rule.value && (showKeys.value || rule.value.suggestions),
)

const strings = computed(() => getStrings(settings.language))
const multiline = computed(() => activeField.value?.element.tagName === 'TEXTAREA')

const rows = computed(() => {
  const r = rule.value
  if (!r) return []
  return buildKeyboardRows({
    layout: settings.layout,
    language: settings.language,
    mode: r.keyboardMode,
    page: page.value,
    umlauts: settings.language === 'de' && isCharAllowed(r, 'Ä'),
    digitRow: r.digitRow,
    multiline: multiline.value,
  })
})

const hint = computed(() =>
  activeField.value ? strings.value.hints[activeField.value.type] : strings.value.keyboard,
)

function keyIcon(def: AviationKeyDef): string | undefined {
  if (def.action === 'shift' && shift.value === 'lock') return 'mdi-apple-keyboard-capslock'
  return def.icon
}

function toggleLanguage(): void {
  settings.language = settings.language === 'de' ? 'en' : 'de'
}

function toggleLayout(): void {
  settings.layout = settings.layout === 'QWERTZ' ? 'QWERTY' : 'QWERTZ'
}

/* Verlauf: geänderte Werte beim Verlassen eines Feldes in die lokale Historie übernehmen. */
watch(activeField, (_next, previous) => {
  if (previous && previous.element.value !== previous.value) {
    void commitFieldValue(previous.type, previous.element.value)
  }
})

/**
 * Systemtastatur (keine eigenen Tasten): Vorschlagszeile knapp über der geöffneten Systemtastatur halten.
 * `position: fixed` bezieht sich auf den Layout-Viewport, den die Systemtastatur auf iOS und im
 * Android-Standardverhalten überdeckt. Der Visual Viewport zeigt den sichtbaren Bereich.
 */
const keyboardInset = ref(0)

watch(
  [panelVisible, showKeys],
  ([isVisible, withKeys], _previous, onCleanup) => {
    const vv = typeof window === 'undefined' ? null : window.visualViewport
    if (!isVisible || withKeys || !vv) {
      keyboardInset.value = 0
      return
    }
    const update = (): void => {
      keyboardInset.value = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    onCleanup(() => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      keyboardInset.value = 0
    })
  },
  { immediate: true },
)

/* Platz für die Tastatur schaffen (Seitenabstand über CSS-Variable). */
const root = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null

watch(root, (el) => {
  resizeObserver?.disconnect()
  resizeObserver = null
  if (!el) {
    document.documentElement.style.removeProperty('--av-keyboard-height')
    return
  }
  const update = (): void => {
    document.documentElement.style.setProperty('--av-keyboard-height', `${el.offsetHeight}px`)
  }
  update()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(update)
    resizeObserver.observe(el)
  }
})

watch(
  panelVisible,
  (isVisible) => document.documentElement.classList.toggle('av-keyboard-open', isVisible),
  { immediate: true },
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  document.documentElement.classList.remove('av-keyboard-open')
  document.documentElement.style.removeProperty('--av-keyboard-height')
})
</script>

<template>
  <Transition name="av-kb">
    <div
      v-if="panelVisible && rule"
      ref="root"
      class="av-keyboard"
      :class="{ 'av-keyboard--bar': !showKeys, 'av-keyboard--lifted': keyboardInset > 0 }"
      :style="keyboardInset > 0 ? { bottom: `${keyboardInset}px` } : undefined"
      data-aviation-keyboard-root
      role="group"
      :aria-label="strings.keyboard"
      @pointerdown.prevent
      @mousedown.prevent
      @contextmenu.prevent
    >
      <AviationSuggestionBar
        :suggestions="suggestions"
        :show-suggestions="rule.suggestions"
        :hint="hint"
        :empty-text="strings.noSuggestions"
        :language-label="settings.language.toUpperCase()"
        :layout-label="settings.layout"
        :language-aria="strings.language"
        :layout-aria="strings.layout"
        :close-aria="strings.close"
        :compact="!showKeys"
        @select="applySuggestion"
        @close="close"
        @toggle-language="toggleLanguage"
        @toggle-layout="toggleLayout"
      />
      <template v-if="showKeys">
        <div v-for="(row, index) in rows" :key="`${page}-${index}`" class="av-row">
          <AviationKeyboardKey
            v-for="def in row"
            :key="def.id"
            :def="def"
            :display="keyChar(def) || def.label"
            :icon="keyIcon(def)"
            :disabled="isKeyDisabled(def)"
            :active="def.action === 'shift' && shift !== 'off'"
            :locked="def.action === 'shift' && shift === 'lock'"
            @press="pressKey"
          />
        </div>
      </template>
    </div>
  </Transition>
</template>

<style scoped>
.av-keyboard {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 3000;
  box-sizing: border-box;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 4px 4px calc(6px + env(safe-area-inset-bottom, 0px));
  background: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 9%, rgb(var(--v-theme-surface)));
  color: rgb(var(--v-theme-on-surface));
  border-top: 1px solid rgba(var(--v-border-color), 0.3);
  border-radius: 10px 10px 0 0;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.18);
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}
.av-keyboard--bar {
  padding-bottom: calc(2px + env(safe-area-inset-bottom, 0px));
  border-radius: 10px 10px 0 0;
}
.av-keyboard--lifted {
  /* Systemtastatur deckt den Home-Indikator ab: keine Safe-Area-Fläche nötig */
  padding-bottom: 2px;
}
.av-row {
  display: flex;
  gap: 4px;
  margin-bottom: 5px;
}
.av-row:last-child {
  margin-bottom: 0;
}
.av-kb-enter-active,
.av-kb-leave-active {
  transition:
    transform 0.16s ease,
    opacity 0.16s ease;
}
.av-kb-enter-from,
.av-kb-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .av-kb-enter-active,
  .av-kb-leave-active {
    transition: none;
  }
}
@media (max-height: 480px) {
  .av-keyboard {
    --av-key-height: 34px;
  }
}
</style>
