import { unitWeight } from './carrying.js'
import { actsAsDisabled, finishDisabledAction, pendingAttack } from './injury-recovery.js'
import { combatActionBlock } from './total-defense.js'
import { featCount } from './passives.js'
import { models } from './apocalypse-load.js'
import { exposureAfterFeats, radiationDegrees } from './feat-actions.js'

// Future pp. 81–82, Apocalypse pp. 14–15, 25–26. Cover hardness
// here is for proximity to a source. A Dirty gun hit is a separate exposure.
export function debrisExposure(character, rounds, hardness = 0) {
  if (!Number.isSafeInteger(rounds) || rounds < 0 || rounds > 14400 ||
      !Number.isSafeInteger(hardness) || hardness < 0) return
  const degree = rounds === 0 ? 0 : rounds <= 10 ? 2 : 3
  return exposureAfterFeats(character, radiationDegrees[Math.max(0, degree - Math.floor(hardness / 10))])
}

// Apocalypse Tables 2-11 and 2-12. Quantities count loose units, not trade packs.
const cartridge = 'CO₂ cartridge'

// Core pp. 87, 96–98, 136. Quick Reload applies to the internal magazine,
// not a separate cartridge replacement or the shredder's special loading rule.
const quick = (character, model) => model !== 'Tire shredder' && featCount(character, 'Quick Reload') > 0

export function loadCost(item, payload, character = {}) {
  const { model, charges } = item?.apocalypse ?? {}
  const rule = models[model]
  if (!rule?.payloads?.includes(payload) || item.customEquipment?.name !== model ||
      !Number.isInteger(charges) || charges < 0 || charges > rule.shots ||
      (model === 'Tire shredder' && charges !== 0)) return
  const costs = {}
  if (rule.shots && !charges) costs[cartridge] = 1
  if (payload === 'Bolts') costs['Crossbow bolts'] = 4
  if (payload === 'Disk') costs['Disc shooter disks'] = 1
  if (payload === 'Shuriken' || payload === 'Irradiated debris') costs[payload] = 1
  const reload = quick(character, model) ? 'Move action with Quick Reload' : 'Full-round action'
  const action = reload + ' that provokes' + (costs[cartridge] && model !== 'Tire shredder'
    ? ' plus a separate move action that provokes to replace the cartridge' : '')
  return { costs, action }
}

export function reloadApocalypse(character, id, payload) {
  const blocked = combatActionBlock(character)
  if (blocked) return { error: blocked }
  if (pendingAttack(character)) return { error: 'Finish the pending attack first.' }
  const item = character.inventory.find(row => row.id === id)
  const plan = loadCost(item, payload, character)
  if (!plan || item.quantity !== 1 || item.capacity !== 1 || item.carryStatus === 'stored') {
    return { error: 'Select one carried weapon and compatible ammunition.' }
  }
  if (item.loaded !== 0 || item.apocalypse.payload) return { error: 'The weapon must be empty.' }
  const { model, charges, cartridgeWeight } = item.apocalypse
  let changes
  if (actsAsDisabled(character)) {
    if (!quick(character, model)) return { error: 'No full-round actions while disabled.' }
    if (plan.costs[cartridge]) return { error: 'Replacing the cartridge and loading require two actions. Only one move is available.' }
    const move = finishDisabledAction(character, 'move')
    if (move.error) return move
    changes = { abilityUses: move.updated.abilityUses }
  }

  // Work on copies so a shortage in any stack leaves the entire load untouched.
  const inventory = [...character.inventory]
  const next = { model, payload, charges: charges || models[model].shots, payloadWeight: 0,
    partialWeight: payload === 'Rock' || payload === 'Debris',
    cartridgeWeight: charges ? cartridgeWeight ?? null : 0 }
  for (const [name, cost] of Object.entries(plan.costs)) {
    const field = name === cartridge ? 'cartridgeWeight' : 'payloadWeight'
    let remaining = cost
    for (const [index, row] of inventory.entries()) {
      if (row.stockType !== 'ammunition' || row.name !== name || row.carryStatus === 'stored' || row.capacity != null ||
          !Number.isSafeInteger(row.quantity) || row.quantity <= 0) continue
      const spent = Math.min(remaining, row.quantity)
      const weight = unitWeight(row.weight)
      if (weight === null && field === 'payloadWeight') next.partialWeight = true
      else if (weight === null) next.cartridgeWeight = null
      else next[field] += spent * weight
      inventory[index] = { ...row, quantity: row.quantity - spent }
      remaining -= spent
      if (!remaining) break
    }
    if (remaining) return { error: 'Need ' + remaining + ' more carried ' + name + '.' }
  }
  inventory[inventory.indexOf(item)] = { ...item, loaded: 1, apocalypse: next }
  return { inventory, changes }
}
