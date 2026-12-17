import { diceFormula } from '../rules/dice.js'

const format = 'd20-modern-fallout/equipment'

export const equipmentNameKey = name => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

export function equipmentName(item) {
  return item.id === 'fallout.equipment.bolt-action-hunting-rifle'
    ? `Large ${item.name}`
    : item.name
}

// Only portable game stats belong in a definition. Inventory IDs, quantity,
// loaded count, catalog provenance and equipped state stay on the character.
export function customEquipment(input, expectedUnit) {
  const unit = input?.stockUnit
  const armor = unit === 'armor'
  if (!(armor ? input.kind === 'armor' : unit === 'weapon' && ['firearm', 'melee'].includes(input.kind))) {
    throw new Error('Choose a weapon or armor definition.')
  }
  if (expectedUnit && unit !== expectedUnit) throw new Error(`This section accepts only ${expectedUnit} files.`)
  const profile = { stockUnit: unit, kind: input.kind }
  const textFields = ['name', 'description', 'proficiency', ...(armor ? ['category', 'type']
    : ['damage', 'damageType', 'critical', 'size', 'action', 'rateOfFire', 'magazineType', 'ammunition', 'special'])]
  for (const key of textFields) {
    let value = input[key]
    if (value == null) continue
    if (key === 'critical' && Number.isSafeInteger(value)) value = String(value)
    if (typeof value !== 'string') throw new Error(`Enter text for ${key}.`)
    if (value.trim()) profile[key] = value.trim()
  }
  if (!profile.name) throw new Error('Enter an item name.')
  const level = input.progressLevel
  if (level != null && level !== '') {
    if (!['number', 'string'].includes(typeof level) || !/^\d+(?:[-–]\d+)?$/.test(level)) {
      throw new Error('Enter a progress level or range such as 0–4.')
    }
    profile.progressLevel = /^\d+$/.test(level) ? Number(level) : level
    if (typeof profile.progressLevel === 'number' && !Number.isSafeInteger(profile.progressLevel)) {
      throw new Error('Invalid progress level.')
    }
  }
  const numbers = ['weightLb', 'price', ...(armor
    ? ['equipmentBonus', 'nonproficientBonus', 'maxDexBonus', 'armorPenalty', 'speedFeet', 'dr', 'strengthBonus', 'moveSilentlyPenalty']
    : ['rangeIncrementFeet', 'magazineCapacity'])]
  for (const key of numbers) {
    const value = input[key]
    if (value == null || value === '') continue
    const penalty = key.endsWith('Penalty')
    if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER ||
        (!['weightLb', 'price'].includes(key) && !Number.isInteger(value)) ||
        (penalty ? value > 0 : value < 0) || (key === 'magazineCapacity' && !value)) {
      throw new Error(`Invalid value for ${key}.`)
    }
    profile[key] = value
  }
  if (armor) {
    if (!['light', 'medium', 'heavy', 'powered'].includes(profile.category)) throw new Error('Choose an armor category.')
    profile.proficiency ??= `Armor Proficiency (${profile.category})`
    if (['equipmentBonus', 'nonproficientBonus', 'dr', 'armorPenalty'].some(key => profile[key] == null)) {
      throw new Error('Enter both Defense bonuses, damage reduction and armor penalty.')
    }
  } else {
    if (!diceFormula(profile.damage)) throw new Error('Enter damage dice such as 1d6 or 2d4+1.')
    profile.attackType = profile.kind === 'melee' ? 'Melee' : 'Ranged'
    if (profile.kind === 'firearm' && input.weaponGroup != null && input.weaponGroup !== '') {
      if (!['handgun', 'longarm', 'shotgun'].includes(input.weaponGroup)) throw new Error('Invalid weapon group.')
      profile.weaponGroup = input.weaponGroup
    }
  }
  if (new TextEncoder().encode(envelope(profile)).length > 65536) throw new Error('Shorten the item to fit a 64 KB file.')
  return profile
}

export function parseEquipment(text, unit, { strict = false } = {}) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON. Choose an exported equipment file.')
  }
  if (data?.format !== format || data.version !== 1) throw new Error('Unsupported equipment file or version.')
  if (!strict) return customEquipment(data.item, unit)
  const extra = Object.keys(data).filter(key => !['format', 'version', 'item'].includes(key))
  return reviewedEquipment(data.item, unit, extra)
}

// Reviewers need to know if player import would silently discard fields.
export function reviewedEquipment(item, unit, extra = []) {
  const profile = customEquipment(item, unit)
  const unexpected = [...extra, ...Object.keys(item).filter(key => !Object.hasOwn(profile, key)).map(key => 'item.' + key)]
  if (unexpected.length) throw new Error('Unexpected or empty fields: ' + unexpected.map(key => JSON.stringify(key)).join(', '))
  if (Object.hasOwn(item, 'attackType') && item.attackType !== profile.attackType) {
    throw new Error('Attack type conflicts with the weapon kind.')
  }
  return profile
}

function envelope(item) {
  return JSON.stringify({ format, version: 1, item }, null, 2)
}

export function serializeEquipment(profile) {
  return envelope(customEquipment(profile))
}
