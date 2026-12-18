import { featCount } from './passives.js'
import { specialAttackHit } from './special-attack.js'

// Core pp. 149–150. Diagram offsets from the square's center in half squares.
const offsets = {
  4: [[1,1],[1,-1],[-1,-1],[-1,1]],
  8: [[1,3],[3,1],[3,-1],[1,-3],[-1,-3],[-3,-1],[-3,1],[-1,3]],
  12: [[1,5],[3,3],[5,1],[5,-1],[3,-3],[1,-5],[-1,-5],[-3,-3],[-5,-1],[-5,1],[-3,3],[-1,5]],
}

export function throwPlan(character, base, distance) {
  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(distance) || distance < 0) return
  const increment = base * (featCount(character, 'Far Shot') ? 2 : 1)
  if (distance > 5 * increment) return { increment, beyond: true }
  if (distance <= increment) return { increment, near: true }
  const rows = [['Range penalty', -2 * Math.floor(distance / increment)]]
  if (distance <= 30 && featCount(character, 'Point Blank Shot')) rows.push(['Point Blank Shot', 1])
  return { increment, rows, scatter: distance <= 3 * increment ? 8 : 12 }
}

export function landingDie(scatter, entry) {
  return specialAttackHit(entry, 10) ? 4 : scatter
}

export function landingOffset(sides, roll) {
  const [x, y] = offsets[sides][roll - 1]
  return { east: x * 2.5, north: y * 2.5 }
}
