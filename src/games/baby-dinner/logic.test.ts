import { describe, expect, it } from 'vitest'
import { addFood, drink, feed, MASHES, mash, nextTaste, pat, PATS, RECIPE, SPOONS, START, wipe, type Meal } from './logic.ts'

const times = (n: number, step: (meal: Meal) => Meal, meal: Meal) => Array.from({ length: n }).reduce<Meal>((now) => step(now), meal)

describe('dinner', () => {
  const full = (['peas', 'lemon', 'banana'] as const).reduce(addFood, START)
  it('takes three different foods', () => {
    expect(full.bowl).toHaveLength(RECIPE)
    expect(full.step).toBe('mash')
    expect(addFood(addFood(START, 'peas'), 'peas').bowl).toEqual(['peas'])
    expect(addFood(full, 'carrot')).toBe(full)
  })
  it('goes from bowl to clean face, and every food is tasted', () => {
    let meal = times(MASHES, mash, full)
    expect(meal.step).toBe('feed')
    const tasted = new Set<string>()
    for (let i = 0; i < SPOONS; i++) {
      tasted.add(nextTaste(meal))
      meal = feed(meal)
    }
    expect(tasted.size).toBe(RECIPE)
    expect(meal.step).toBe('drink')
    expect(meal.splats).toHaveLength(SPOONS)
    meal = times(PATS, pat, drink(meal))
    expect(meal.step).toBe('wipe')
    expect(wipe(meal, { x: 900, y: 900 }, 90)).toBe(meal)
    for (const splat of meal.splats) meal = wipe(meal, splat, 40)
    expect(meal.step).toBe('done')
  })
  it('ignores a step out of turn', () => {
    for (const early of [mash, feed, drink, pat]) expect(early(START)).toBe(START)
  })
})
