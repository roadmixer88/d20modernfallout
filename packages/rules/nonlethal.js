import { saveSucceeded } from './damage.js'

// Core PDF p. 142. One hit after mitigation, independent of massive damage.
export function nonlethalHit(con, amount, save) {
  if (!Number.isSafeInteger(con) || con < 1) return { message: 'Resolve Constitution with the GM.' }
  if (!Number.isSafeInteger(amount) || amount < 0) return { con, message: 'Enter one whole damage amount.' }
  if (amount < con) return { con, message: 'Below Constitution. No effect.' }
  return { con, dc: 15, passed: save && saveSucceeded(save, 15) }
}
