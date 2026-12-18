import { firearmProfile, normalizePl7 } from '../compendium/pl7-firearms.js'
import { combatActionBlock } from './total-defense.js'
import { actsAsDisabled, finishDisabledAction, pendingAttack } from './injury-recovery.js'
import { transferAction } from './future-ammo.js'

// Each supply is one individual pack or shard lot. Return its remaining
// contents before moving it to another weapon. Never pool partial packs.
export function transferPl7(character, id, { sourceId, unload, ready }) {
  const error = combatActionBlock(character)
  if (error) return { error }
  if (pendingAttack(character)) return { error: 'Finish the pending attack first.' }
  const weapon = character.inventory.find(row => row.id === id)
  const supply = character.inventory.find(row => row.id === sourceId)
  const profile = firearmProfile(weapon)
  if (!profile || !supply?.pl7Supply || supply.pl7Supply.model !== profile.ammunition ||
      !normalizePl7(supply).row || !normalizePl7(weapon).row || weapon.quantity !== 1 ||
      weapon.carryStatus === 'stored' || supply.carryStatus === 'stored' ||
      (unload ? !weapon.loaded || weapon.pl7SourceId !== sourceId || supply.quantity !== 0 :
        weapon.loaded !== 0 || !supply.quantity)) return { error: 'Check the carried weapon and matching reserve.' }
  const action = transferAction(character, profile, unload, ready)
  let changes
  if (actsAsDisabled(character) && action !== 'free') {
    if (action === 'full-round') return { error: 'No full-round reload while disabled.' }
    const move = finishDisabledAction(character, 'move')
    if (move.error) return move
    changes = { abilityUses: move.updated.abilityUses }
  }
  const next = { ...weapon, loaded: supply.quantity }
  if (unload) delete next.pl7SourceId
  else next.pl7SourceId = sourceId
  return { changes, inventory: character.inventory.map(row => row === weapon ? next :
    row === supply ? { ...supply, quantity: weapon.loaded } : row) }
}
