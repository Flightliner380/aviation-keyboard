<script setup lang="ts">
import { ref } from 'vue'
import { useTheme } from 'vuetify'

const registration = ref('')
const aircraftType = ref('')
const airlineIcao = ref('')
const airlineIata = ref('')
const uppercase = ref('')
const normalInput = ref('')
const normalTextarea = ref('')
const infoTextarea = ref('')
const nativeHtmlInput = ref('')
const settingsOpen = ref(false)
const theme = useTheme()

function toggleTheme(): void {
  void theme.change(theme.current.value.dark ? 'light' : 'dark')
}
</script>

<template>
  <v-container class="py-4" style="max-width: 640px">
    <div class="d-flex align-center mb-4">
      <h1 class="flex-grow-1" style="font-size: 1.35rem">Aviation Keyboard – Test</h1>
      <v-btn icon="mdi-theme-light-dark" variant="text" aria-label="Theme wechseln" @click="toggleTheme" />
      <v-btn icon="mdi-cog-outline" variant="text" aria-label="Einstellungen" @click="settingsOpen = true" />
    </div>

    <h2 class="mb-2" style="font-size: 1rem">Aviation-Felder (eigene Tastatur)</h2>
    <v-text-field v-model="registration" label="Registration" data-aviation="REG" />
    <v-text-field v-model="aircraftType" label="Aircraft Type" data-aviation="TYPE" />
    <v-text-field v-model="airlineIcao" label="Airline ICAO" data-aviation="AIRLINE_ICAO" />
    <v-text-field v-model="airlineIata" label="Airline IATA" data-aviation="AIRLINE_IATA" />
    <v-text-field v-model="uppercase" label="Generic Uppercase" data-aviation="UPPERCASE" />

    <h2 class="mt-4 mb-2" style="font-size: 1rem">Normale Felder (native Tastatur)</h2>
    <v-text-field v-model="normalInput" label="Normal Input" />
    <v-textarea v-model="normalTextarea" label="Normal Textarea" rows="2" />
    <v-textarea v-model="infoTextarea" label="Info (data-aviation=&quot;INFO&quot; → native Tastatur)" data-aviation="INFO" rows="2" />
    <input
      v-model="nativeHtmlInput"
      class="native-input"
      placeholder="Natives HTML-Input"
      aria-label="Natives HTML-Input"
    />

    <h2 class="mt-6 mb-2" style="font-size: 1rem">Aktuelle v-model-Werte</h2>
    <v-table density="compact">
      <tbody>
        <tr><td>Registration</td><td><code>{{ registration }}</code></td></tr>
        <tr><td>Aircraft Type</td><td><code>{{ aircraftType }}</code></td></tr>
        <tr><td>Airline ICAO</td><td><code>{{ airlineIcao }}</code></td></tr>
        <tr><td>Airline IATA</td><td><code>{{ airlineIata }}</code></td></tr>
        <tr><td>Uppercase</td><td><code>{{ uppercase }}</code></td></tr>
      </tbody>
    </v-table>

    <v-dialog v-model="settingsOpen" max-width="480">
      <AviationKeyboardSettings />
    </v-dialog>
  </v-container>
</template>

<style scoped>
.native-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  border: 1px solid rgba(var(--v-border-color), 0.5);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
}
</style>
