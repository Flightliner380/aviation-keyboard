/**
 * Aktiviert die Aviation-Tastatur: registriert die globalen Listener genau einmal
 * und entfernt sie beim Beenden der App (bzw. bei HMR) wieder.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { install, uninstall } = useAviationKeyboard()

  nuxtApp.hook('app:mounted', () => {
    install()
  })
  nuxtApp.vueApp.onUnmount(uninstall)

  if (import.meta.hot) {
    import.meta.hot.dispose(uninstall)
  }
})
