import { unitWeight } from './carrying.js'
import { actsAsDisabled, finishDisabledAction, pendingAttack } from './injury-recovery.js'
import { featCount } from './passives.js'
import { combatActionBlock } from './total-defense.js'

// Future pp. 73–74, Table 3-13. A designation identifies the approved lot.
export const types = ['Deflecting', 'Plasma-coated', 'Seeker']
const clean = value => typeof value === 'string' ? value.trim() : ''
const key = value => clean(value).toLowerCase()

export function normalizeLot(value) {
  const type = clean(value?.type)
  const designation = clean(value?.designation)
  const caliber = clean(value?.caliber)
  if (types.includes(type) && designation && caliber) return { type, designation, caliber }
}

export function lotName({ type, caliber, designation }) {
  return type + ' · ' + caliber + ' (' + designation + ')'
}

const incompatible = /\b(?:gauss|rail[ -]?gun|rail[ -]?rifle|laser|plasma|needles?|missiles?|rockets?|grenades?|explosives?|arrows?|bolts?(?![ -]action)|crossbow|shards?|darts?|flamethrower|sec|mfc|cells?|power packs?|2\s*mm\s*ec)\b/i

export function eligibleWeapon(item, profile) {
  if (!profile || item?.quantity !== 1 || !Number.isSafeInteger(item.capacity) || item.capacity < 1 ||
      item.stockType || item.apocalypse || item.futureLot || (item.stockUnit && item.stockUnit !== 'weapon')) return false
  if (profile.kind ? profile.kind !== 'firearm' : profile.attackType !== 'Ranged') return false
  if (profile.attackType && profile.attackType !== 'Ranged') return false
  if (item.catalogId?.startsWith('homebrew.') && item.capacity !== profile.magazineCapacity) return false
  if (!['bal', 'ballistic'].includes(key(profile.damageType)) ||
      ['cell', 'charge'].includes(key(profile.magazineType))) return false
  return ![item.name, item.catalogId, profile.name, profile.id, item.ammunition, profile.ammunition]
    .some(value => incompatible.test(clean(value)))
}

// Core pp. 87, 96–98, 136. A loose box needs a full-round refill before
// insertion. A prefilled box or speed loader qualifies for the faster action.
export function transferAction(character, profile, unload = false, ready = false) {
  if (unload) return 'confirm'
  const feed = key(profile?.magazineType)
  const quick = featCount(character, 'Quick Reload') > 0
  if (ready && ['box', 'cylinder'].includes(feed)) return quick ? 'free' : 'move'
  if (['internal', 'cylinder'].includes(feed)) return quick ? 'move' : 'full-round'
  if (['box', 'linked', 'belt'].includes(feed)) return 'full-round'
  return 'confirm'
}

export function matchingCaliber(weapon, profile, lot) {
  return [weapon.ammunition, profile?.ammunition].every(value => !key(value) || key(value) === key(lot.caliber))
}

export function transferFuture(character, weaponId, sourceId, rounds, profile, unload = false, ready = false) {
  const block = combatActionBlock(character)
  if (block) return { error: block }
  if (pendingAttack(character)) return { error: 'Finish the pending attack first.' }
  const weapon = character.inventory.find(row => row.id === weaponId)
  const source = character.inventory.find(row => row.id === sourceId)
  const lot = normalizeLot(source?.futureLot)
  if (!weaponId || !sourceId || weaponId === sourceId || weapon?.quantity !== 1 || weapon.carryStatus === 'stored' ||
      !lot || source.stockType !== 'ammunition' || source.name !== lotName(lot) || source.carryStatus === 'stored' ||
      !Number.isSafeInteger(source.quantity) || source.quantity < 0) {
    return { error: 'Select one carried weapon and its carried ammunition lot.' }
  }
  const updated = { ...weapon }
  let quantity
  if (unload) {
    // Even after a catalog revision, the rounds belong to the original lot.
    const load = normalizeLot(weapon.futureLoad)
    if (!load || weapon.futureLoad.sourceId !== sourceId || load.type !== lot.type ||
        load.designation !== lot.designation || key(load.caliber) !== key(lot.caliber) ||
        !Number.isSafeInteger(weapon.loaded) || weapon.loaded < 1) {
      return { error: 'Return unspent rounds to the original lot.' }
    }
    quantity = source.quantity + weapon.loaded
    if (!Number.isSafeInteger(quantity)) return { error: 'The combined ammunition count is too large.' }
    updated.loaded = 0
    delete updated.futureLoad
  } else {
    if (!eligibleWeapon(weapon, profile) || weapon.loaded !== 0 || weapon.futureLoad) {
      return { error: 'Select an empty ballistic firearm with a recorded load.' }
    }
    if (!matchingCaliber(weapon, profile, lot)) {
      return { error: 'Choose a matching caliber.' }
    }
    if (!Number.isSafeInteger(rounds) || rounds < 1 || rounds > weapon.capacity || rounds > source.quantity) {
      return { error: 'Choose whole rounds within the available supply and weapon capacity.' }
    }
    quantity = source.quantity - rounds
    updated.loaded = rounds
    updated.futureLoad = { ...lot, sourceId, weight: unitWeight(source.weight) }
  }
  const action = transferAction(character, profile, unload, ready)
  let changes
  if (actsAsDisabled(character) && action !== 'free') {
    if (action === 'full-round') return { error: 'No full-round reload while disabled.' }
    const move = finishDisabledAction(character, 'move')
    if (move.error) return move
    changes = { abilityUses: move.updated.abilityUses }
  }
  const inventory = character.inventory.map(row => row === weapon ? updated :
    row === source ? { ...source, quantity } : row)
  return { inventory, changes }
}
