import { createVuetify } from 'vuetify'

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    theme: {
      defaultTheme: 'system',
      themes: {
        light: { colors: { primary: '#0d47a1' } },
        dark: { colors: { primary: '#90caf9' } },
      },
    },
    defaults: {
      VTextField: { variant: 'outlined', density: 'comfortable' },
      VTextarea: { variant: 'outlined', density: 'comfortable' },
    },
  })
  nuxtApp.vueApp.use(vuetify)
})
