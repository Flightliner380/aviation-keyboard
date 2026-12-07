<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { VIcon } from 'vuetify/components/VIcon'
import type { AviationKeyDef } from '../../types/aviation-keyboard'

const props = defineProps<{
  def: AviationKeyDef
  /** Anzuzeigender Text (bereits in Groß-/Kleinschreibung aufgelöst). */
  display: string
  disabled?: boolean
  /** Hervorgehoben (z. B. Shift aktiv). */
  active?: boolean
  /** Dauerhaft aktiv (Shift-Lock). */
  locked?: boolean
  icon?: string
}>()

const emit = defineEmits<{
  press: [def: AviationKeyDef]
}>()

const REPEAT_DELAY_MS = 400
const REPEAT_INTERVAL_MS = 55

let delayTimer: number | null = null
let repeatTimer: number | null = null
let pointerHandled = false

function stopRepeat(): void {
  if (delayTimer !== null) window.clearTimeout(delayTimer)
  if (repeatTimer !== null) window.clearInterval(repeatTimer)
  delayTimer = repeatTimer = null
}

/** Reagiert sofort beim Antippen (wie eine echte Tastatur). Fokus bleibt im Feld. */
function onPointerDown(event: PointerEvent): void {
  event.preventDefault()
  if (props.disabled) return
  pointerHandled = true
  emit('press', props.def)
  if (props.def.repeat) {
    stopRepeat()
    delayTimer = window.setTimeout(() => {
      repeatTimer = window.setInterval(() => emit('press', props.def), REPEAT_INTERVAL_MS)
    }, REPEAT_DELAY_MS)
  }
}

/** Tastatur-/Screenreader-Aktivierung (`click` ohne vorheriges Pointer-Ereignis). */
function onClick(): void {
  if (pointerHandled) {
    pointerHandled = false
    return
  }
  if (!props.disabled) emit('press', props.def)
}

onBeforeUnmount(stopRepeat)
</script>

<template>
  <button
    type="button"
    class="av-key"
    :class="{
      'av-key--special': def.action !== 'char' && def.action !== 'space',
      'av-key--space': def.action === 'space',
      'av-key--active': active,
      'av-key--locked': locked,
    }"
    :style="{ flexGrow: def.width, flexBasis: 0 }"
    :disabled="disabled"
    :aria-label="def.ariaLabel ?? display"
    :aria-pressed="def.action === 'shift' ? !!active : undefined"
    tabindex="-1"
    @pointerdown="onPointerDown"
    @pointerup="stopRepeat"
    @pointercancel="stopRepeat"
    @pointerleave="stopRepeat"
    @mousedown.prevent
    @contextmenu.prevent
    @click="onClick"
  >
    <VIcon v-if="icon ?? def.icon" :icon="icon ?? def.icon" size="20" />
    <span v-else-if="def.action !== 'space'" class="av-key__label">{{ display }}</span>
  </button>
</template>

<style scoped>
.av-key {
  min-width: 0;
  height: var(--av-key-height, 42px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 6px;
  padding: 0;
  font: inherit;
  font-size: 1.05rem;
  line-height: 1;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 1px 0 rgba(var(--v-border-color), 0.35);
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
.av-key--special {
  background: rgba(var(--v-theme-on-surface), 0.14);
  font-size: 0.85rem;
  font-weight: 600;
}
.av-key:active:not(:disabled) {
  background: rgba(var(--v-theme-primary), 0.28);
}
.av-key--active {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}
.av-key--locked {
  outline: 2px solid rgb(var(--v-theme-on-primary));
  outline-offset: -4px;
}
.av-key:disabled {
  opacity: 0.35;
  cursor: default;
}
.av-key:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}
</style>
