import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'

// Core PDF pp. 68–69, 73. Opposed examples are never fixed DCs.
export const sounds = [
  ['Battle', -10], ['People talking', 0], ['Slow quiet walk in medium armor', 5],
  ['Slow quiet walk without armor', 10], ['Sneaking Fast Hero (level 1)', 15, true],
  ['Stalking tiger', 20, true], ['Bird in flight', 30], ['Other Move Silently check', null, true],
]
export const searches = [['Ransack for an object', 10], ['Typical secret compartment, simple trap or obscure clue', 20],
  ['Well-hidden compartment, complex trap or extremely obscure clue', '25+']]

export function detectionPreview(listen, total, { distance, task, barrier, distracted, asleep }) {
  const feet = Number(distance)
  if (distance === '' || !Number.isFinite(feet) || feet < 0) return 'Enter a nonnegative distance.'
  if (!listen && feet > 10) return 'Move within 10 ft before searching.'
  const [, dc, opposed] = (listen ? sounds : searches)[task]
  const base = checkModifier(total)
  const adjustment = listen ? -Math.floor(feet / 10) - (distracted ? 5 : 0) - (asleep ? 10 : 0) : 0
  const obstacle = listen ? Number(barrier) : 0
  const target = opposed ? 'Oppose Move Silently' + (obstacle ? ' +' + obstacle : '') + (dc == null ? '' : ' (typical result ' + dc + ' before barriers)')
    : 'DC ' + (obstacle ? dc + obstacle : dc)
  if (base == null) return target + ' · Confirm modifier with the GM.'
  const modifier = base + adjustment
  return target + ' · GM modifier ' + signedModifier(modifier) + ' · Take 10 · ' + (10 + modifier) + ' · Take 20 · ' + (20 + modifier)
}
