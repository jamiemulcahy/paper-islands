/** Moonlight on snow: cream turns pale blue, trees go deep, nothing goes grey. */
export const MOONLIGHT = '#879dcb'

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** The colour `hex` paper has when only `light` falls on it: each channel is held back by the light's own. */
export function under(light: string, hex: string): string {
  const by = channels(light)
  return '#' + channels(hex).map((v, i) => Math.round((v * (by[i] ?? 255)) / 255).toString(16).padStart(2, '0')).join('')
}

/**
 * Re-colours a finished drawing as if the only light were `light`. A see-through sheet over the top would turn cream
 * snow grey; a blend mode would get it right but is slow on the old iPad. This gets the same answer once, in the
 * colours themselves, and costs nothing afterwards.
 *
 * `data-night="lit"` on a group leaves it alone: windows, lamps, the moon. A colour there gives it its own light.
 * `data-night-only` with `opacity={0}` is light that's there only at night: it fades in with the rest, for nothing.
 */
export function nightfall(root: Element, light: string, done: WeakSet<Element>): void {
  root.querySelectorAll('[data-night-only]').forEach((element) => element.removeAttribute('opacity'))
  root.querySelectorAll('[fill], [stroke], [stop-color]').forEach((element) => {
    if (done.has(element)) return
    done.add(element)
    const own = element.closest('[data-night]')?.getAttribute('data-night') ?? light
    if (own === 'lit') return
    for (const name of ['fill', 'stroke', 'stop-color']) {
      const hex = element.getAttribute(name)
      if (hex && /^#[0-9a-f]{6}$/i.test(hex)) element.setAttribute(name, under(own, hex))
    }
  })
}
