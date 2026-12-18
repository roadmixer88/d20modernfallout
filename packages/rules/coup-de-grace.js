import { combatActionBlock } from './total-defense.js'
import { actsAsDisabled } from './injury-recovery.js'

// Core PDF pp. 133, 142–143, 147. Check only a survivor of the initial damage.
export function coupPreview(character, { helpless, immune, ranged, adjacent, damage, survived, total, natural }) {
  const blocked = combatActionBlock(character)
  if (blocked) return { blocked }
  if (actsAsDisabled(character)) return { blocked: 'Disabled characters cannot take a full-round action.' }
  if (!helpless) return { blocked: 'Confirm helplessness. A pin alone is insufficient.' }
  if (immune) return { blocked: 'Unavailable against a target immune to critical hits.' }
  if (ranged && !adjacent) return { blocked: 'A ranged attack requires adjacency.' }
  if (!survived) return {}
  if (!(damage >= 0 && Number.isSafeInteger(damage) && Number.isSafeInteger(10 + damage))) return {}
  const dc = 10 + damage
  const passed = natural === '20' ? true : natural === '1' ? false : Number.isSafeInteger(total) ? total >= dc : null
  return { dc, passed }
}
