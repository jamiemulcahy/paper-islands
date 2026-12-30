/** Saves the whole app on the device, so it opens with no connection (see sw.js). Needs HTTPS, and one visit online. */
export function workOffline(): void {
  // Missing on plain http, such as the computer's address on the home network.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Offline already, or blocked. What's here still works.
    })
  })
}
