<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VBtnToggle } from 'vuetify/components/VBtnToggle'
import { VCard, VCardActions, VCardText, VCardTitle } from 'vuetify/components/VCard'
import { VSwitch } from 'vuetify/components/VSwitch'
import { getStrings } from '../../utils/aviation-keyboard-i18n'
import { useAviationHistory } from '../../composables/useAviationHistory'
import { useAviationSettings } from '../../composables/useAviationSettings'

const { settings } = useAviationSettings()
const history = useAviationHistory()

const t = computed(() => getStrings(settings.language).settings)
const cleared = ref(false)
let clearedTimer: number | null = null

async function clearHistory(): Promise<void> {
  await history.clear()
  cleared.value = true
  if (clearedTimer !== null) window.clearTimeout(clearedTimer)
  clearedTimer = window.setTimeout(() => (cleared.value = false), 2500)
}

onBeforeUnmount(() => {
  if (clearedTimer !== null) window.clearTimeout(clearedTimer)
})
</script>

<template>
  <VCard variant="outlined" class="av-settings">
    <VCardTitle>{{ t.title }}</VCardTitle>
    <VCardText>
      <VSwitch
        v-model="settings.enabled"
        :label="t.enabled"
        :hint="t.enabledHint"
        persistent-hint
        color="primary"
        inset
        class="mb-2"
      />
      <VSwitch
        v-model="settings.autoFormatReg"
        :label="t.autoFormatReg"
        :hint="t.autoFormatRegHint"
        persistent-hint
        color="primary"
        inset
        class="mb-4"
      />

      <div class="mb-1 text-medium-emphasis">{{ t.keyboardVisibility }}</div>
      <VBtnToggle v-model="settings.keyboardVisibility" mandatory divided density="comfortable">
        <VBtn value="auto">{{ t.visibilityAuto }}</VBtn>
        <VBtn value="always">{{ t.visibilityAlways }}</VBtn>
        <VBtn value="never">{{ t.visibilityNever }}</VBtn>
      </VBtnToggle>
      <div class="mb-4 mt-1 text-caption text-medium-emphasis">{{ t.visibilityHint }}</div>

      <div class="mb-1 text-medium-emphasis">{{ t.language }}</div>
      <VBtnToggle v-model="settings.language" mandatory divided density="comfortable" class="mb-4">
        <VBtn value="de">Deutsch</VBtn>
        <VBtn value="en">English</VBtn>
      </VBtnToggle>

      <div class="mb-1 text-medium-emphasis">{{ t.layout }}</div>
      <VBtnToggle v-model="settings.layout" mandatory divided density="comfortable">
        <VBtn value="QWERTZ">QWERTZ</VBtn>
        <VBtn value="QWERTY">QWERTY</VBtn>
      </VBtnToggle>

    </VCardText>
    <VCardActions>
      <VBtn prepend-icon="mdi-delete-outline" color="error" variant="text" @click="clearHistory">
        {{ t.clearHistory }}
      </VBtn>
      <span v-if="cleared" class="text-success ml-2" role="status">{{ t.historyCleared }}</span>
    </VCardActions>
  </VCard>
</template>
