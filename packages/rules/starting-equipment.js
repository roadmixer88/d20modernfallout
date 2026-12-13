import {
  STARTING_GEAR_ITEMS,
  STARTING_GEAR_PACKAGES,
  STARTING_GEAR_POOLS,
} from '../compendium/starting-equipment.js'

function loadoutGroup(id, label, pool, reloads = 0, requiresStock = false) {
  return {
    id, label, reloads, requiresStock,
    options: STARTING_GEAR_POOLS[pool].map(itemId => ({
      ...STARTING_GEAR_ITEMS[itemId],
      id: itemId,
    })),
  }
}

function assignedGear(group, item, loaded) {
  const { name, capacity, ammunition, weight, catalogId } = item
  const id = 'starting-gear-' + group.id
  const row = { id, name, quantity: 1, weight }
  if (catalogId) Object.assign(row, { catalogId, stockUnit: 'weapon' })
  if (ammunition !== undefined) row.ammunition = ammunition
  if (capacity !== undefined) Object.assign(row, { capacity, loaded })
  if (!group.reloads) return [row]

  const energyCell = ammunition === 'SEC' || ammunition === 'MFC'
  const fullCapacity = Number.isInteger(capacity) && Boolean(ammunition)
  const spareLabel = group.reloads === 1 ? '1 spare reload' : group.reloads + ' spare reloads'
  const reserve = {
    id: id + '-reserve',
    name: fullCapacity && !energyCell ? ammunition + ' reserve rounds' : 'Spare reloads for ' + name,
    quantity: fullCapacity && !energyCell ? capacity * group.reloads : group.reloads,
    stockType: energyCell ? ammunition : 'ammunition',
    note: spareLabel + ' for ' + name + (fullCapacity ? ' (' + capacity + (energyCell ? ' charges' : ' rounds') + ' per reload).' : '.'),
  }
  if (energyCell) reserve.name = ammunition + ' reserve cells'
  return [row, reserve]
}

export function resolveStartingEquipment({
  species, background, hasLocalFirearms, hasPl6Source,
  rolls = {}, selections = {}, loaded = {},
} = {}) {
  const nonhumanSpecies = ['Ghoul', 'Super Mutant', 'Deathclaw']
  const packageKey = species === 'Human' && !nonhumanSpecies.includes(background) ? background
    : nonhumanSpecies.includes(species) ? species : undefined
  const entry = Object.hasOwn(STARTING_GEAR_PACKAGES, packageKey) ? STARTING_GEAR_PACKAGES[packageKey] : undefined
  const supplies = entry?.supplies ?? []
  const packageName = entry?.name ?? ''
  const sourcePages = entry?.sourcePages ?? []
  const stockLabel = entry?.stockLabel ?? ''
  const groups = []
  const problems = []
  const requiredRolls = []
  let stockGate

  function roll(id, label, threshold, low, high) {
    const value = rolls[id]
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      requiredRolls.push({ id, label })
      problems.push('Roll d100 for ' + label.toLowerCase() + '.')
      return undefined
    }
    const lowResult = value <= threshold
    requiredRolls.push({ id, label, result: value, outcome: lowResult ? low : high })
    return lowResult
  }

  function stockChoice(id, label, value) {
    stockGate = { id, label }
    if (typeof value !== 'boolean') {
      problems.push('Confirm whether the required stock is available.')
      return undefined
    }
    return value
  }

  const add = (...args) => groups.push(loadoutGroup(...args))

  // Approved campaign packages consolidate the Fallout PDF pp. 9–14 tables
  // and the adjudicated choices in docs/design/fallout-starting-equipment.md.
  switch (packageKey) {
    case 'Paramilitary': {
      add('sidearm', 'Sidearm', 'sidearm', 3, true)
      const conventional = roll('longarmCategory', 'Paramilitary longarm category', 70, 'Conventional longarm', 'Automatic longarm')
      if (conventional !== undefined) add('longarm', 'Longarm', conventional ? 'paramilitaryConventional' : 'paramilitaryAutomatic', 3, true)
      break
    }
    case 'Wastelander':
      add('weapon', 'Firearm', 'wastelander', 2, true)
      add('water', 'Water container', 'wastelanderWater')
      break
    case 'Vault Dweller':
      add('weapon', 'Firearm', 'vault', 3, true)
      break
    case 'Reaver': {
      const source = stockChoice('hasPl6Source', 'An established PL 6 source is available', hasPl6Source)
      const energy = source === true
        ? roll('energyWeapon', 'Reaver weapon category', 45, 'Energy weapon', 'Conventional firearm')
        : source
      if (energy === true) {
        const pistol = roll('energyCategory', 'Reaver energy weapon', 75, 'Wattz 1000', 'Wattz 2000')
        if (pistol !== undefined) add('weapon', 'Energy weapon', pistol ? 'reaverEnergyPistol' : 'reaverEnergyRifle', 2, true)
      } else if (energy === false) {
        add('weapon', 'Firearm', 'wastelander', 3, true)
      }
      break
    }
    case 'Beastlord':
    case 'Tribal': {
      const stocked = stockChoice('hasLocalFirearms', 'An eligible firearm is available locally', hasLocalFirearms)
      const firearm = stocked === true
        ? roll('localFirearm', 'Local firearm availability', 40, 'Firearm', 'Melee weapon')
        : stocked
      const poolPrefix = packageKey === 'Tribal' ? 'tribal' : 'beastlord'
      if (firearm === true) add('weapon', 'Firearm', poolPrefix + 'Firearm', 2, true)
      else if (firearm === false) add('weapon', 'Melee weapon', poolPrefix + 'Melee')
      add('water', 'Water or milk', 'milkOrWater')
      break
    }
    case 'Ghoul':
      add('weapon', 'Nonautomatic firearm', 'vault', 2, true)
      break
    case 'Super Mutant':
      add('weapon', 'Large firearm', 'superMutant', 1)
      break
    case 'Deathclaw':
      add('carry', 'Carrying gear', 'deathclawCarry')
      break
    default:
      problems.push('Choose a playable species and, for a Human, a background to see its starting package.')
  }

  const inventory = supplies.map((item, index) => ({ ...item, id: 'starting-gear-supply-' + index }))
  for (const group of groups) {
    const item = group.options.find(option => option.id === selections[group.id])
    if (!item) {
      problems.push('Choose ' + group.label.toLowerCase() + (group.requiresStock ? ' from confirmed stock.' : ' for this package.'))
      continue
    }
    const count = loaded[group.id] ?? 0
    if (item.capacity !== undefined && (!Number.isInteger(count) || count < 0 || count > item.capacity)) {
      problems.push('Enter a loaded count from 0 to ' + item.capacity + ' for ' + item.name + '.')
      continue
    }
    inventory.push(...assignedGear(group, item, count))
  }

  return { packageName, sourcePages, stockLabel, stockGate, supplies, requiredRolls, groups, inventory, problems }
}
