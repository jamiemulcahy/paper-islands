import { describe, expect, it } from 'vitest'
import { SLOTS, STYLES, TINTS } from '../../worlds/baby-house/shared/wardrobe.ts'
import { BABY, onBaby, repaint, startTints, takeOff, touched, wear, wornCount } from './logic.ts'

const at = (x: number, y: number) => ({ x: BABY.x + x * BABY.scale, y: BABY.y + y * BABY.scale })

describe('dressing up', () => {
  it('wears one thing in each place, and takes it off again', () => {
    let outfit = wear({}, 'hat', 'crown', startTints())
    outfit = wear(outfit, 'hat', 'dino', startTints())
    outfit = wear(outfit, 'feet', 'wellies', startTints())
    expect(outfit.hat?.style).toBe('dino')
    expect(wornCount(outfit)).toBe(2)
    expect(takeOff(outfit, 'hat')).toEqual({ feet: outfit.feet })
  })
  it('puts neighbours on the rail in different colours', () => {
    const tints = startTints()
    for (const slot of SLOTS) STYLES[slot].forEach((style, i) => i && expect(tints[style]).not.toBe(tints[STYLES[slot][i - 1] as string]))
  })
  it('comes back to the first colour after all the others', () => {
    let outfit = wear({}, 'top', 'tee', startTints())
    const first = outfit
    for (let i = 0; i < TINTS.length; i++) outfit = repaint(outfit, 'top')
    expect(outfit).toEqual(first)
    expect(repaint({}, 'hat')).toEqual({})
  })
  it('finds what she touched, and tickles a bare baby', () => {
    const outfit = { hat: { style: 'crown', tint: 0 }, top: { style: 'tee', tint: 0 }, feet: { style: 'paws', tint: 0 } }
    expect(touched(outfit, at(0, -370))).toBe('hat')
    expect(touched(outfit, at(0, -120))).toBe('top')
    expect(touched(outfit, at(-140, -34))).toBe('feet')
    expect(touched(outfit, at(0, -260))).toBeNull()
    expect(touched({}, at(0, -120))).toBeNull()
  })
  it('is generous about where to drop, but the wardrobe is not the baby', () => {
    expect(onBaby(at(150, -300))).toBe(true)
    expect(onBaby({ x: 1092, y: 500 })).toBe(false)
  })
})
