import { wakeAudio } from './audio.ts'
import { wakeVoice } from './voice.ts'

/** Stops the page behaving like a page: no scroll, bounce, zoom, callout or right-click menu. Called once by the app. */
export function settlePage(): void {
  const mayScroll = (event: Event) => event.target instanceof Element && event.target.closest('[data-scroll]') !== null
  const onStage = (event: Event) => event.target instanceof Element && event.target.closest('[data-stage]') !== null
  const active = { passive: false } as const

  // Safari 14 has no overscroll-behavior, so the rubber band is stopped by hand.
  document.addEventListener('touchmove', (event) => !mayScroll(event) && event.cancelable && event.preventDefault(), active)
  document.addEventListener('touchend', (event) => onStage(event) && event.cancelable && event.preventDefault(), active)
  for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'dragstart', 'selectstart']) {
    document.addEventListener(type, (event) => !mayScroll(event) && event.preventDefault(), active)
  }

  const root = document.documentElement
  if ((navigator as Navigator & { standalone?: boolean }).standalone) root.setAttribute('data-standalone', '')
  document.addEventListener('keydown', () => root.setAttribute('data-keyboard', ''))
  document.addEventListener('pointerdown', () => root.removeAttribute('data-keyboard'), true)

  // Every kind of touch event, because which ones may start sound differs between iPadOS versions.
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) {
    document.addEventListener(
      type,
      () => {
        wakeAudio()
        if (type !== 'pointerdown') wakeVoice()
      },
      { capture: true, passive: true },
    )
  }
}
