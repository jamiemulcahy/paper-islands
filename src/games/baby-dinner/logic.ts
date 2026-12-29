import { distance, type Point } from '../../core/geometry.ts'
import type { Mood } from '../../worlds/baby-house/shared/Baby.tsx'

export const FOODS = ['banana', 'strawberry', 'carrot', 'lemon', 'broccoli', 'peas'] as const
export type Food = (typeof FOODS)[number]

/** What the baby makes of each. It's always the same, so she can learn what gets which face. */
export const TASTES: Record<Food, Mood> = { banana: 'happy', strawberry: 'giggle', carrot: 'chew', lemon: 'sour', broccoli: 'raspberry', peas: 'surprise' }

export const RECIPE = 3
export const MASHES = 5
export const SPOONS = 6
export const PATS = 3

export type Step = 'pick' | 'mash' | 'feed' | 'drink' | 'pat' | 'wipe' | 'done'
/** A dollop on the baby's face, in the baby's own coordinates. */
export interface Splat extends Point {
  id: number
  food: Food
  size: number
}
export interface Meal {
  step: Step
  bowl: readonly Food[]
  mashed: number
  eaten: number
  pats: number
  splats: readonly Splat[]
}
export const START: Meal = { step: 'pick', bowl: [], mashed: 0, eaten: 0, pats: 0, splats: [] }

export function addFood(meal: Meal, food: Food): Meal {
  if (meal.step !== 'pick' || meal.bowl.includes(food)) return meal
  const bowl = [...meal.bowl, food]
  return { ...meal, bowl, step: bowl.length >= RECIPE ? 'mash' : 'pick' }
}
export function mash(meal: Meal): Meal {
  if (meal.step !== 'mash') return meal
  const mashed = meal.mashed + 1
  return { ...meal, mashed, step: mashed >= MASHES ? 'feed' : 'mash' }
}

const MESS: readonly [x: number, y: number, size: number][] = [[-64, -214, 1], [70, -232, 0.9], [-30, -330, 1.1], [22, -196, 0.9], [92, -304, 1.05], [-8, -392, 1.7]]
/** What's on the next spoonful: each thing in the bowl takes its turn. */
export const nextTaste = (meal: Meal): Food => meal.bowl[meal.eaten % meal.bowl.length] ?? 'banana'

export function feed(meal: Meal): Meal {
  if (meal.step !== 'feed') return meal
  const [x, y, size] = MESS[meal.eaten % MESS.length] ?? [0, 0, 1]
  const splats = [...meal.splats, { id: meal.eaten, x, y, size, food: nextTaste(meal) }]
  const eaten = meal.eaten + 1
  return { ...meal, eaten, splats, step: eaten >= SPOONS ? 'drink' : 'feed' }
}
export const drink = (meal: Meal): Meal => (meal.step === 'drink' ? { ...meal, step: 'pat' } : meal)
export function pat(meal: Meal): Meal {
  if (meal.step !== 'pat') return meal
  const pats = meal.pats + 1
  return { ...meal, pats, step: pats >= PATS ? 'wipe' : 'pat' }
}

/** Wipes whatever the flannel is touching. `at` is in the baby's coordinates. Returns the same meal if it's nothing. */
export function wipe(meal: Meal, at: Point, reach: number): Meal {
  if (meal.step !== 'wipe') return meal
  const splats = meal.splats.filter((splat) => distance(splat, at) > reach)
  if (splats.length === meal.splats.length) return meal
  return { ...meal, splats, step: splats.length ? 'wipe' : 'done' }
}
