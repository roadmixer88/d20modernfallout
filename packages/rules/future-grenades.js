import { grenadeProfile } from '../compendium/future-grenades.js'

// Future pp. 73–74, FUTURE-36/38. Only the throw costs an action.
// Later rounds and other creatures' saves can outlast the thrower's turn.
export function resolveGrenade(character, armor, item, outcome, roll) {
  const profile = grenadeProfile(item.prototypeGrenade)
  const { action, target, fortitude } = outcome ?? {}
  const effect = item.grenadeEffect
  const invalid = { error: 'Check the grenade and its current effect.' }
  if (!profile) return invalid
  let grenadeEffect
  if (action === 'throw') {
    // Combat already charged the action, even when it cost the last HP.
    if (item.carryStatus === 'stored') return { error: 'Retrieve this item first.' }
    if (effect || item.quantity !== 1) return invalid
    grenadeEffect = { round: 1 }
  } else if (effect && item.quantity === 0 && action === 'advance' && profile.model === 'Dissolver grenade'
    && Number.isInteger(effect.round) && effect.round >= 1 && effect.round < 10) {
    grenadeEffect = { round: effect.round + 1 }
  } else if (effect && item.quantity === 0 && action === 'target' && profile.model === 'Stun grenade') {
    if (!['immune', 'passed', 'failed'].includes(target)) return invalid
    grenadeEffect = { target }
    if (target === 'failed') {
      if (!['passed', 'failed'].includes(fortitude)) return invalid
      grenadeEffect.fortitude = fortitude
      if (fortitude === 'failed') grenadeEffect.rounds = roll({ label: 'Stun duration in rounds', dice: '1d4' })
    }
  } else return invalid
  if (profile.damageType) {
    grenadeEffect.damage = roll({ label: profile.name + ' · round ' + grenadeEffect.round, dice: profile.damage })
    grenadeEffect.half = Math.floor(grenadeEffect.damage / 2)
  }
  return { changes: {}, row: { ...item, quantity: 0, grenadeEffect }, message: '' }
}
