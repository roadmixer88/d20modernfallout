import { customEquipment } from './custom-equipment.js'
import { armorFits } from '../../../packages/rules/armor-fitting.js'
import { armorPrototype } from '../../../packages/rules/prototype-armor.js'
import { isShield } from '../../../packages/rules/shield.js'
import { restoreLoad } from '../../../packages/rules/apocalypse-load.js'
import { normalizeLot, lotName } from '../../../packages/rules/future-ammo.js'
import { grenadeProfile } from '../../../packages/compendium/future-grenades.js'
import { normalizePl7 } from '../../../packages/compendium/pl7-firearms.js'
import { gravityProfile } from '../../../packages/compendium/gravity-weapons.js'
import { carriedItems, unitWeight, itemWeight, incompleteLoad } from '../../../packages/rules/carrying.js'
export { unitWeight }

const stockTypes = new Set(['ingredient', 'SEC', 'MFC', 'ammunition', 'consumable'])

function wholeNumber(value) {
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) value = Number(value)
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

export function prepareInventoryRow(fields, existing) {
  const input = existing ?? fields
  if (input.pl7Weapon || input.pl7Supply) {
    const result = normalizePl7(fields, existing)
    if (result.row) {
      if ((fields.carryStatus ?? existing?.carryStatus) === 'stored') result.row.carryStatus = 'stored'
      else delete result.row.carryStatus
    }
    return result
  }
  const result = prepareItem(fields, existing)
  const { row } = result
  if (!row) return result
  const source = existing ?? fields
  const lot = normalizeLot(source.futureLot)
  if (lot && row.stockType === 'ammunition' && !row.catalogId && !row.customEquipment && row.capacity == null) {
    row.futureLot = lot
    row.name = lotName(lot)
  }
  if (existing?.futureLoad && (fields.customEquipment || fields.loaded != null)) {
    return { message: 'Unload special rounds before editing the weapon.' }
  }
  const load = normalizeLot(source.futureLoad)
  const sourceId = source.futureLoad?.sourceId
  delete row.futureLoad
  if (load && typeof sourceId === 'string' && sourceId && !source.apocalypse &&
      row.quantity === 1 && row.loaded > 0 && !row.stockType) {
    const weight = source.futureLoad.weight
    row.futureLoad = { ...load, sourceId, weight: Number.isFinite(weight) && weight >= 0 ? weight : null }
  }
  if (existing?.apocalypse && (fields.customEquipment || fields.loaded != null)) {
    return { message: 'Use the ammunition controls for this weapon.' }
  }
  restoreLoad(row, existing ? existing.apocalypse : fields.apocalypse)
  // Keep a scratch suit distinct from legacy equipment with the same display name.
  if (fields.scratchArmor === true || existing?.scratchArmor) row.scratchArmor = true
  // Editing a note or storage location must not turn an unknown load into zero.
  if (existing?.capacity != null && existing.loaded == null && fields.loaded == null) delete row.loaded
  const carry = fields.carryStatus ?? existing?.carryStatus
  delete row.carryStatus
  const clothing = (!existing || existing.name === row.name) && !row.stockUnit && !row.equipment && !row.stockType && !row.customEquipment && !isShield(row)
  if (carry === 'stored' || (carry === 'worn' && clothing && !row.scratchArmor) ||
      (carry === 'in-use' && !row.scratchArmor && /^(backpack|mesh vest)$/i.test(row.name))) row.carryStatus = carry
  const fit = Object.hasOwn(fields, 'armorFit') ? fields.armorFit : existing?.armorFit
  delete row.armorFit
  delete row.shieldHeld
  delete row.shieldProficient
  if (isShield(row) && row.quantity === 1 && (fields.shieldProficient ?? existing?.shieldProficient) === true) row.shieldProficient = true
  if (isShield(row) && row.quantity === 1 && carry !== 'stored' &&
      (fields.shieldHeld ?? existing?.shieldHeld) === true) row.shieldHeld = true
  if (armorFits.includes(fit?.type) && ['Deathclaw', 'Super Mutant'].includes(fit.species) &&
      ['light', 'medium', 'heavy', 'powered'].includes(fit.category) && row.quantity > 0 &&
      (!existing || (row.name === existing.name && !fields.customEquipment))) {
    row.armorFit = { species: fit.species, type: fit.type, category: fit.category, approved: fit.approved === true }
  }
  const helmet = Object.hasOwn(fields, 'matchingHelmet') ? fields.matchingHelmet : existing?.matchingHelmet
  delete row.matchingHelmet
  const stripped = row.armorFit?.type === 'resized' && row.armorFit.category === 'powered'
  const prototype = armorPrototype(Object.hasOwn(fields, 'armorPrototype') ? fields.armorPrototype : existing?.armorPrototype)
  delete row.armorPrototype
  if (prototype && !stripped && row.quantity === 1 && row.stockUnit === 'armor' &&
      (!existing || (row.name === existing.name && !fields.customEquipment))) row.armorPrototype = prototype
  if (helmet === true && row.quantity > 0 && !row.customEquipment && !stripped &&
      (!existing || row.name === existing.name)) row.matchingHelmet = true
  return result
}

function restoredGrenadeEffect(profile, effect) {
  if (!effect) return
  const { round, damage, target, fortitude, rounds } = effect
  if (profile.damageType) {
    const cloud = profile.model === 'Dissolver grenade'
    const dice = cloud ? 2 : 6
    if (Number.isInteger(round) && round >= 1 && round <= (cloud ? 10 : 1) &&
        Number.isInteger(damage) && damage >= dice && damage <= dice * 6) {
      return { round, damage, half: Math.floor(damage / 2) }
    }
  } else {
    if (target === 'immune' || target === 'passed') return { target }
    if (target === 'failed' && fortitude === 'passed') return { target, fortitude }
    if (target === 'failed' && fortitude === 'failed' && Number.isInteger(rounds) && rounds >= 1 && rounds <= 4)
      return { target, fortitude, rounds }
    return { round: 1 }
  }
}

function prepareItem(fields, existing) {
  const grenade = (existing ?? fields).prototypeGrenade
  if (grenade) {
    const profile = grenadeProfile(grenade)
    if (!profile) return { message: 'Confirm a named grenade prototype with the GM.' }
    const prototypeGrenade = { model: profile.model, designation: grenade.designation.trim(), approved: true }
    const source = existing ?? fields
    const quantity = source.quantity ?? 1
    if (![0, 1].includes(quantity)) return { message: 'Record one grenade per prototype.' }
    const grenadeEffect = quantity === 0 && restoredGrenadeEffect(profile, source.grenadeEffect)
    return { row: { ...existing, prototypeGrenade, name: profile.model, quantity, ...(grenadeEffect && { grenadeEffect }),
      weight: profile.weightLb + ' lb', stockUnit: 'explosive' } }
  }
  const prototype = (existing ?? fields).prototypeWeapon
  const profile = gravityProfile(prototype)
  if (profile) {
    const prototypeWeapon = { model: profile.model, designation: prototype.designation.trim(), approved: true }
    return { row: { ...existing, prototypeWeapon, name: profile.name, quantity: 1,
      weight: profile.weightLb + ' lb', stockUnit: 'weapon' } }
  }
  if (fields.customEquipment || existing?.customEquipment) {
    let profile
    try {
      profile = customEquipment(fields.customEquipment ?? existing.customEquipment, existing?.stockUnit)
    } catch (error) {
      return { message: error.message }
    }
    const capacity = profile.magazineCapacity
    if (capacity == null && existing?.loaded) return { message: 'Set loaded rounds to zero before removing capacity.' }
    const result = prepareStockRow({
      name: profile.name, weight: profile.weightLb == null ? '' : `${profile.weightLb} lb`,
      quantity: fields.quantity ?? existing?.quantity, capacity, ammunition: profile.ammunition,
      loaded: fields.loaded ?? existing?.loaded,
    })
    if (result.row) {
      Object.assign(result.row, { customEquipment: profile, stockUnit: profile.stockUnit })
      if (existing) result.row.id = existing.id
    }
    return result
  }
  return prepareStockRow(fields, existing)
}

function prepareStockRow(fields, existing) {
  const name = existing?.catalogId || existing?.equipment ? existing.name : fields.name ?? existing?.name
  const quantity = wholeNumber(fields.quantity ?? existing?.quantity ?? 1)
  const capacity = existing?.capacity ?? wholeNumber(fields.capacity)
  const loaded = capacity === undefined ? undefined : wholeNumber(fields.loaded ?? existing?.loaded ?? 0)
  if (typeof name !== 'string' || !name.trim()) return { message: 'Enter an item name.' }
  if (quantity === undefined) return { message: 'Enter a nonnegative whole quantity.' }
  // A saved stack can acquire capacity through a catalog revision. Keep its
  // single inventory ID (and selection) without allowing new capacity stacks.
  const saved = existing ?? fields
  const savedStack = saved.id && typeof saved.catalogId === 'string' && saved.catalogId.startsWith('homebrew.')
  if (capacity !== undefined && quantity !== 1 && !savedStack) {
    return { message: 'Track firearms with a magazine one per row.' }
  }
  if (capacity !== undefined && (loaded === undefined || loaded > capacity)) {
    return { message: `Enter a whole loaded count from 0 to ${capacity}.` }
  }

  const row = { ...existing, name: name.trim(), quantity }
  for (const key of ['weight', 'note']) {
    if (typeof fields[key] === 'string') row[key] = fields[key].trim()
  }
  if (!existing && typeof fields.catalogId === 'string' && fields.catalogId) row.catalogId = fields.catalogId
  if (row.catalogId && fields.localWeight === true) row.localWeight = true
  if (!existing && row.catalogId && ['finished-dose', 'weapon', 'armor', 'consumable', 'item'].includes(fields.stockUnit)) {
    row.stockUnit = fields.stockUnit
  }
  if (!existing && (row.catalogId || capacity !== undefined) && typeof fields.ammunition === 'string') {
    row.ammunition = fields.ammunition
  }
  if (!row.catalogId && 'stockType' in fields) {
    delete row.stockType
    if (stockTypes.has(fields.stockType)) row.stockType = fields.stockType
  }
  if (!row.catalogId && 'effectTarget' in fields) {
    delete row.effectTarget
    delete row.effectAmount
    if (row.stockType === 'consumable' && typeof fields.effectTarget === 'string' && fields.effectTarget) {
      const amount = Number(fields.effectAmount)
      if (!Number.isSafeInteger(amount) || amount === 0) return { message: 'Enter a nonzero whole modifier.' }
      Object.assign(row, { effectTarget: fields.effectTarget, effectAmount: amount })
    }
  }
  if (capacity !== undefined) Object.assign(row, { capacity, loaded })
  return { row }
}

function applyCatalogProfile(item, profile) {
  const next = { ...item, name: profile.name }
  if (profile.weightLb != null) {
    next.weight = `${profile.weightLb} lb`
    delete next.localWeight
  } else if (!item.localWeight) delete next.weight
  if (profile.ammunition != null) next.ammunition = profile.ammunition
  else delete next.ammunition
  if (profile.magazineCapacity != null) {
    next.capacity = profile.magazineCapacity
    if (item.loaded != null || item.capacity == null) next.loaded = item.quantity === 0 ? 0 : Math.min(item.loaded ?? 0, next.capacity)
  } else {
    delete next.capacity
    delete next.loaded
  }
  return next
}

export function canLinkEquipment(item, profile) {
  return Boolean(item?.customEquipment && !item.apocalypse && !item.futureLoad && !item.catalogId && !item.stockType &&
    profile?.id?.startsWith('homebrew.') && ['weapon', 'armor'].includes(profile.stockUnit) &&
    item.stockUnit === profile.stockUnit && item.customEquipment.stockUnit === profile.stockUnit)
}

export function linkEquipment(item, profile) {
  if (!canLinkEquipment(item, profile)) return null
  const { customEquipment, ...row } = item
  // A different catalog suit must establish its own fit and GM approval.
  delete row.armorFit
  delete row.matchingHelmet
  row.catalogId = profile.id
  delete row.armorPrototype
  if (profile.weightLb == null && customEquipment.weightLb != null) row.localWeight = true
  return applyCatalogProfile(row, profile)
}

const expandedWattz = 'campaign.firearm.wattz-2000-expanded-capacity'

export function refreshableGear(id) {
  return id === expandedWattz || id?.startsWith('homebrew.')
}

export function refreshCatalogGear(character, profiles, notices = []) {
  let changed = false
  const inventory = character.inventory.map(item => {
    const profile = profiles.get(item.catalogId)
    if (!profile || item.customEquipment || item.stockType || !refreshableGear(item.catalogId)) return item
    // Older Fallout p. 65 entries already recorded the cell and capacity.
    // Only restore eligibility to equip, preserving even an unknown load.
    if (item.catalogId === expandedWattz) {
      if (item.stockUnit !== 'item' || item.quantity !== 1 || item.futureLoad ||
          profile.stockUnit !== 'weapon' || profile.magazineType !== 'cell' ||
          item.ammunition !== 'MFC' || item.ammunition !== profile.ammunition ||
          item.capacity !== 24 || item.capacity !== profile.magazineCapacity) return item
      changed = true
      return { ...item, stockUnit: 'weapon' }
    }
    if (!['weapon', 'armor'].includes(profile.stockUnit)) return item
    if (item.stockUnit && item.stockUnit !== profile.stockUnit) return item

    const next = applyCatalogProfile(item, profile)
    if (item.futureLoad && (next.loaded !== item.loaded || next.ammunition !== item.ammunition)) {
      notices.push(character.name + ' · ' + item.name + ' — unload special rounds before applying changed magazine or ammunition.')
      return item
    }
    if (['name', 'weight', 'localWeight', 'ammunition', 'capacity', 'loaded'].every(key => next[key] === item[key])) {
      return item
    }
    if (item.loaded > (next.loaded ?? 0)) {
      notices.push(`${character.name} · ${next.name} — catalog capacity changed. Loaded count reduced from ${item.loaded} to ${next.loaded ?? 0}.`)
    }
    changed = true
    return next
  })
  return changed ? { ...character, inventory, carriedWeight: carriedWeight(inventory) } : character
}

// A dose stack belongs to one formulation. Never merge by display name.
export function combineDoses(rows) {
  const inventory = []
  const stacks = new Map()
  for (const row of rows) {
    if (row.stockUnit !== 'finished-dose' || !row.catalogId || row.capacity != null || row.stockType) {
      inventory.push(row)
      continue
    }
    const key = row.catalogId + ':' + (row.carryStatus ?? '')
    const index = stacks.get(key)
    if (index === undefined) {
      stacks.set(key, inventory.length)
      inventory.push(row)
      continue
    }
    const existing = inventory[index]
    const quantity = existing.quantity + row.quantity
    if (!Number.isSafeInteger(quantity)) return null
    const merged = { ...existing, quantity }
    if (!existing.weight && row.localWeight) Object.assign(merged, { weight: row.weight, localWeight: true })
    inventory[index] = merged
  }
  return inventory
}

export function restoreInventory(saved, fallback) {
  const rows = Array.isArray(saved) ? saved : fallback
  const ids = new Set()
  const duplicates = new Set()
  const restored = rows.flatMap((entry, index) => {
    if (!entry || typeof entry !== 'object') return []
    const { row } = prepareInventoryRow(entry)
    if (!row) return []
    // Legacy records may specify capacity without ever recording a load (CORE-65).
    if (entry.loaded == null && !row.apocalypse && !row.pl7Weapon) delete row.loaded
    let id = typeof entry.id === 'string' && entry.id.trim() ? entry.id : `legacy-${index}`
    if (ids.has(id)) duplicates.add(id)
    while (ids.has(id)) id += '-copy'
    ids.add(id)
    return [{ ...row, id, ...(typeof entry.equipment === 'string' && { equipment: entry.equipment }) }]
  })
  // A loaded pack or shard lot has exactly one owner and no loose remainder.
  // Keep the serialized reserve and firearm, but never manufacture a second load.
  const loaded = restored.filter(row => row.pl7Weapon && row.loaded > 0)
  for (const weapon of loaded) {
    const source = restored.find(row => row.id === weapon.pl7SourceId)
    if (!source?.pl7Supply || source.pl7Supply.model !== weapon.ammunition || source.quantity !== 0 ||
        duplicates.has(source.id) || loaded.some(other => other !== weapon && other.pl7SourceId === source.id)) {
      weapon.loaded = 0
    }
  }
  for (const weapon of loaded) if (!weapon.loaded) delete weapon.pl7SourceId
  return combineDoses(restored) ?? restored
}

export function weightSummary(inventory) {
  const breakdown = []
  let total = 0
  let unknown = 0
  let known = 0
  for (const item of carriedItems(inventory)) {
    const unit = itemWeight(item)
    if (incompleteLoad(item)) unknown++
    const weight = unit === null ? null : unit * (item.quantity ?? 1)
    if (weight === null || !Number.isFinite(weight)) {
      unknown++
      breakdown.push([item.name, 'Not recorded', item.id])
      continue
    }
    known++
    total += weight
    breakdown.push([item.name, formatWeight(weight), item.id])
  }
  const value = unknown ? (known ? `${formatWeight(total)} known` : 'Not recorded') : formatWeight(total)
  return { value, unknown, breakdown }
}

export function carriedWeight(inventory) {
  const { value, breakdown } = weightSummary(inventory)
  return ['Carried weight', value, breakdown.length ? breakdown : undefined]
}

export function formatWeight(weight) {
  return `${weight.toLocaleString('en-US', { maximumFractionDigits: 6 })} lb`
}
