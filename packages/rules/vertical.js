import { checkModifier } from './dice.js'

// Core PDF pp. 50–52, Future Tech pp. 15–18 (FUTURE-07).
export const balanceSurfaces = [
  ['7–12 inches', 10], ['2–6 inches', 15], ['Under 2 inches', 20],
  ['Uneven or angled ground', 10], ['Slippery ground', 10], ['Leaving Superlube', 15],
]
export const climbSurfaces = [
  ['Steep slope', 0], ['Knotted rope with wall', 5], ['Braced rope, knotted rope or ledges', 10],
  ['Holds, plain rope or pull up', 15], ['Few narrow holds', 20],
  ['Rough, no real holds', 25], ['Overhang with handholds', 25], ['Smooth vertical wall', null],
]

export function verticalCheck(climb, draft, check, plan) {
  const { surface, fast, damage, secured, full, die } = draft
  const [, base] = (climb ? climbSurfaces : balanceSurfaces)[surface]
  if (climb && draft.gravity === 'zero') return { blocked: 'Climb does not apply in zero gravity, even with Zero-G Training.' }
  if (base == null) return { blocked: 'Impossible to climb this surface.' }
  const coated = !climb && surface === 5
  const narrow = !climb && surface < 3
  const dc = base + (climb && draft.short ? -5 : 0) + (climb ? Number(draft.brace || 0) : 0)
    + ((climb || narrow) && draft.slippery ? 5 : 0) + (narrow && draft.angled ? 5 : 0)
  const accelerated = !damage && !coated && fast
  // Future PDF pp. 82–83. The GM confirms any change in load category.
  const gravity = draft.gravity === 'low' ? 1 : draft.gravity === 'high' ? -1 : 0
  const adjustment = (climb ? gravity * 10 : 0) + (accelerated ? -5 : 0) + (climb && draft.missing ? -4 : 0) + (coated && draft.crawl ? 5 : 0)
  const value = checkModifier(check)
  const modifier = value == null ? null : value + adjustment
  const feet = damage || coated || !plan.move || (climb && full && plan.disabled) ? null :
    Math.max(0, plan.move + gravity * 5) / (climb && !full ? 4 : 2) * (accelerated ? 2 : 1)
  const result = { dc, modifier, feet, coated, catchDC: climb ? dc + (draft.slope ? 10 : 20) : null }
  if (!damage && climb && full && plan.disabled) return { ...result, outcome: 'Disabled. Choose a move action.' }
  if (!damage && (plan.load?.overloaded || plan.speed === 0)) return { ...result, outcome: 'No movement available. Confirm load and speed.' }
  if (modifier == null || !die) return result
  const roll = Number(die)
  if (!Number.isInteger(roll) || roll < 1 || roll > 20) return { ...result, outcome: 'Enter a d20 from 1 to 20.' }
  const total = roll + modifier
  const miss = dc - total
  const outcome = miss <= 0 ? (damage ? 'Hold position' : 'Success')
    : coated ? 'Fall prone in the coated square'
    : climb && secured ? 'No progress · check the safety line'
    : miss >= 5 || (damage && climb) ? 'Fall · resolve distance and landing in Campaign'
    : damage ? 'Failed recheck · confirm footing with GM' : 'No progress'
  return { ...result, total, outcome }
}
