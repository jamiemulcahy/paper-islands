import { useSyncExternalStore } from 'react'
import { allWelcomed, markWelcomed } from '../core/welcome.ts'

/**
 * Keeps the Home Screen app up to date by itself. GitHub Pages lets the iPad reuse a saved page for ten minutes, and
 * iPadOS wakes an open app without loading anything, so the app has to ask. It reads its own page past the saved copy,
 * and if that names different files, fetches them. App.tsx then reloads at a moment she won't notice.
 */

const KEY = 'paper-islands:update'
const EVERY = 5 * 60_000
/** Offline, or the site is in the middle of changing. */
const TRY_AGAIN = 30_000
const TICK = 15_000
/** If a reload didn't bring the new version, leave it a while. It must never go round in circles. */
const GIVE_UP = 10 * 60_000
const JUST_NOW = 60_000
const PATIENCE = 3_000
/** Longer than the grown-ups' gate has to be held. */
const QUIET = 5_000

/** The built files a page asks for. Their names change whenever what's in them does. None in development. */
export function filesIn(html: string): string[] {
  return Array.from(html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+\.(?:js|css))"/g), (match) => match[1] ?? '').sort()
}

export interface Reloaded {
  /** The version it reloaded for. */
  to: string
  at: number
  welcomed: string[]
}

export function parseReloaded(text: string | null): Reloaded | null {
  try {
    const { to, at, welcomed } = JSON.parse(text ?? 'null') as Record<string, unknown>
    if (typeof to !== 'string' || typeof at !== 'number' || !Array.isArray(welcomed)) return null
    return { to, at, welcomed: welcomed.filter((id) => typeof id === 'string') }
  } catch {
    return null
  }
}

/** Is `found` worth reloading for? Not if it's what's running, or if that was tried just now and didn't work. */
export function isNews(found: string, running: string, last: Reloaded | null, now: number): boolean {
  if (!found || !running || found === running) return false
  return !(last?.to === found && now - last.at < GIVE_UP)
}

let running = ''
let ready = ''
let checking = false
let nextCheck = 0
let lastTouch = -Infinity
let last: Reloaded | null = null
let arrived = false
const listeners = new Set<() => void>()

function setReady(next: string) {
  ready = next
  listeners.forEach((changed) => changed())
}

/** Reads the page as it is on the site now. This also replaces the iPad's saved copy, so a reload gets the new one. */
async function lookUp(signal?: AbortSignal): Promise<string[]> {
  const answer = await fetch(window.location.href.replace(/#.*/, ''), { cache: 'reload', signal })
  return answer.ok ? filesIn(await answer.text()) : []
}

async function check() {
  if (checking || ready) return
  checking = true
  let wait = TRY_AGAIN
  try {
    const files = await lookUp()
    if (files.length > 0) wait = EVERY
    if (isNews(files.join(), running, last, Date.now())) {
      // Fetched now, so the reload is quick, and only happens if everything it needs is there.
      const got = await Promise.all(files.map(async (file) => {
        const answer = await fetch(file)
        await answer.arrayBuffer()
        return answer.ok
      }))
      if (got.every(Boolean)) setReady(files.join())
      else wait = TRY_AGAIN
    }
  } catch {
    // No connection. What's here still works.
  }
  nextCheck = Date.now() + wait
  checking = false
}

/** Called once, before anything is drawn. */
export function keepUpToDate(): void {
  running = filesIn(document.head.innerHTML).join()
  if (!running) return
  try {
    last = parseReloaded(window.sessionStorage.getItem(KEY))
  } catch {
    // Blocked. Then renew() can't reload either.
  }
  if (last && Date.now() - last.at < JUST_NOW) {
    arrived = true
    last.welcomed.forEach(markWelcomed)
  }

  const touched = () => (lastTouch = Date.now())
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) {
    document.addEventListener(type, touched, { capture: true, passive: true })
  }
  const back = () => {
    if (!document.hidden) void check()
  }
  document.addEventListener('visibilitychange', back)
  window.addEventListener('pageshow', back)
  window.setInterval(() => {
    if (Date.now() >= nextCheck) back()
  }, TICK)
  void check()
}

/** This page was opened by an update, so the curtain is still down. */
export const arrivedByUpdate = () => arrived

export const updateIsReady = () => ready !== ''
function subscribe(changed: () => void) {
  listeners.add(changed)
  return () => listeners.delete(changed)
}
export const useUpdateIsReady = () => useSyncExternalStore(subscribe, updateIsReady)

/** Nobody is touching the screen, and no grown-up is in the middle of something. */
export const isQuiet = () => !document.hidden && Date.now() - lastTouch > QUIET && !document.querySelector('[role="dialog"]')

/**
 * Reloads into the new version. Call it with the curtain down and the old place closed. Resolves only if it didn't
 * happen, so she can carry on with what she has: offline, a reload would leave her with an error page.
 */
export async function renew(): Promise<void> {
  const to = ready
  const giveUp = new AbortController()
  const id = window.setTimeout(() => giveUp.abort(), PATIENCE)
  try {
    if ((await lookUp(giveUp.signal)).join() !== to) throw new Error('not there now')
    const note: Reloaded = { to, at: Date.now(), welcomed: allWelcomed() }
    // First, because without this note it could go round in circles.
    window.sessionStorage.setItem(KEY, JSON.stringify(note))
    last = note
    window.location.reload()
    await new Promise((resolve) => window.setTimeout(resolve, 8_000))
  } catch {
    // Another time.
  }
  window.clearTimeout(id)
  nextCheck = Date.now() + TRY_AGAIN
  setReady('')
}
