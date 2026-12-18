import { collision } from './concussion.js'

// Core PDF p. 215, Table 7-10. Initial damage, Reflex DC and escape Strength DC.
export const objects = [
  ['Fine', '0'], ['Diminutive', '1', 0], ['Tiny', '1d3', 5],
  ['Small', '1d4', 10, 5], ['Medium-size', '1d6', 15, 10],
  ['Large', '2d6', 20, 20], ['Huge', '4d6', 25, 30],
  ['Gargantuan', '8d6', 30, 40], ['Colossal', '10d6', 35, 50],
]

export function fall({ feet, gravity, tumble, object, target, failedBy }) {
  if (!Number.isFinite(feet) || feet <= 0 || feet > Number.MAX_SAFE_INTEGER) return
  if (object == null) return collision(feet, feet, gravity, tumble)
  if (!objects[object] || !objects[target]) return
  if (!object) return { dice: '0' }
  const [, initial, reflex, strength] = objects[object]
  const extra = Math.max(0, Math.floor(feet / 10) - 1)
  // CORE-32 includes the initial damage in the cap.
  const dice = extra === 0 ? initial : extra >= 20 ? '20d6' : object < 4
    ? initial + ' + ' + extra + 'd6'
    : Math.min(20, parseInt(initial, 10) + extra) + 'd6'
  const pinned = object - target >= 3 && Number.isSafeInteger(failedBy) && failedBy >= 10
  return { dice, reflex, pinned, strength }
}
