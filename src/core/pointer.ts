/**
 * One finger at a time, across everything on the stage. The first pointer to land on something
 * playable owns the stage until it lifts; a resting palm or a second finger does nothing.
 */
let owner: number | null = null

export function claimPointer(event: { pointerId: number; isPrimary: boolean }): boolean {
  // A primary pointer means no other finger is down, so any earlier claim is a leftover from a lost event.
  if (owner !== null && owner !== event.pointerId && !event.isPrimary) return false
  owner = event.pointerId
  return true
}

export function releasePointer(pointerId?: number): void {
  if (pointerId === undefined || pointerId === owner) owner = null
}

if (typeof window !== 'undefined') {
  const lift = (event: PointerEvent) => releasePointer(event.pointerId)
  // Registered on window in the bubble phase, so pieces handle their own release first.
  window.addEventListener('pointerup', lift)
  window.addEventListener('pointercancel', lift)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releasePointer()
  })
}
