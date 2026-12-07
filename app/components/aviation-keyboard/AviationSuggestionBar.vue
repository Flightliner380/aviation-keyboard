<script setup lang="ts">
import { VIcon } from 'vuetify/components/VIcon'
import type { AviationSuggestion } from '../../types/aviation-keyboard'

defineProps<{
  suggestions: AviationSuggestion[]
  /** Hinweistext, wenn keine Vorschläge angezeigt werden. */
  hint: string
  showSuggestions: boolean
  emptyText: string
  languageLabel: string
  layoutLabel: string
  languageAria: string
  layoutAria: string
  closeAria: string
  /** Nur Vorschlagszeile (ohne Sprach-/Layout-Umschalter), wenn keine Tasten gezeigt werden. */
  compact?: boolean
}>()

const emit = defineEmits<{
  select: [suggestion: AviationSuggestion]
  close: []
  'toggle-language': []
  'toggle-layout': []
}>()
</script>

<template>
  <div class="av-bar">
    <div class="av-bar__main" role="listbox" :aria-label="hint">
      <template v-if="showSuggestions">
        <button
          v-for="s in suggestions"
          :key="`${s.kind ?? 'prefix'}:${s.value}`"
          type="button"
          class="av-chip"
          :class="{ 'av-chip--history': s.fromHistory, 'av-chip--format': s.kind === 'format', 'av-chip--asis': s.kind === 'asis' }"
          role="option"
          :aria-label="s.ariaLabel"
          tabindex="-1"
          @pointerdown.prevent="emit('select', s)"
          @mousedown.prevent
          @click.prevent="$event.detail === 0 && emit('select', s)"
        >
          <span class="av-chip__value">{{ s.kind === 'format' ? '→ ' : '' }}{{ s.value }}</span>
          <span v-if="s.hint" class="av-chip__hint">{{ s.hint }}</span>
        </button>
        <span v-if="!suggestions.length" class="av-bar__hint">{{ emptyText }}</span>
      </template>
      <span v-else class="av-bar__hint">{{ hint }}</span>
    </div>

    <button
      type="button"
      v-if="!compact"
      class="av-bar__btn"
      :aria-label="languageAria"
      tabindex="-1"
      @pointerdown.prevent="emit('toggle-language')"
      @mousedown.prevent
      @click.prevent="$event.detail === 0 && emit('toggle-language')"
    >
      {{ languageLabel }}
    </button>
    <button
      type="button"
      v-if="!compact"
      class="av-bar__btn"
      :aria-label="layoutAria"
      tabindex="-1"
      @pointerdown.prevent="emit('toggle-layout')"
      @mousedown.prevent
      @click.prevent="$event.detail === 0 && emit('toggle-layout')"
    >
      {{ layoutLabel }}
    </button>
    <button
      type="button"
      class="av-bar__btn av-bar__btn--icon"
      :aria-label="closeAria"
      tabindex="-1"
      @pointerdown.prevent="emit('close')"
      @mousedown.prevent
      @click.prevent="$event.detail === 0 && emit('close')"
    >
      <VIcon icon="mdi-chevron-down" size="22" />
    </button>
  </div>
</template>

<style scoped>
.av-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 38px;
  padding: 0 2px 4px;
}
.av-bar__main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.av-bar__main::-webkit-scrollbar {
  display: none;
}
.av-bar__hint {
  font-size: 0.78rem;
  opacity: 0.65;
  padding-left: 4px;
  white-space: nowrap;
}
.av-chip {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid rgba(var(--v-border-color), 0.4);
  border-radius: 15px;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  line-height: 28px;
}
.av-chip--format {
  background: rgb(var(--v-theme-primary));
  border-color: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}
.av-chip--asis {
  border-style: dashed;
  border-color: rgb(var(--v-theme-primary));
}
.av-chip--history {
  border-color: rgb(var(--v-theme-primary));
}
.av-chip__value {
  font-weight: 700;
  font-size: 0.95rem;
}
.av-chip__hint {
  font-size: 0.7rem;
  opacity: 0.65;
  max-width: 9rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.av-bar__btn {
  flex: 0 0 auto;
  min-width: 34px;
  height: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: rgba(var(--v-theme-on-surface), 0.1);
  color: rgb(var(--v-theme-on-surface));
  font: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.av-bar__btn--icon {
  padding: 0 4px;
}
</style>
