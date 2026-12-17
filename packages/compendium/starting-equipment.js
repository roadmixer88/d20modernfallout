import fallout from '../../rules/converted/fallout-player-equipment.json' with { type: 'json' }
import core from '../../rules/converted/core-equipment-part-2.json' with { type: 'json' }
import coreMelee from '../../rules/converted/core-equipment-part-3.json' with { type: 'json' }
import pastEquipment from '../../rules/converted/past-player-equipment-travel.json' with { type: 'json' }

function table(bundle, id) {
  return bundle.records.find(record => record.id === id)
}

const coreWeapons = table(core, 'core.table.ranged-weapons')
const meleeWeapons = table(coreMelee, 'core.table.melee-weapons')
const pastMeleeWeapons = table(pastEquipment, 'past.table.table-2-10-melee-weapons')
const falloutWeapons = ['5-1', '5-2', '5-5', '5-6'].map(id => table(fallout, 'fallout.table.' + id))
const longarms = table(fallout, 'fallout.table.approved-campaign-longarms')

function source(bundle, record) {
  return { file: bundle.sourcePdf, ...record.source }
}

function coreWeapon(listedName, name, ammunition) {
  const row = coreWeapons.rows.find(item => item.weaponAsListed.startsWith(listedName + ' ('))
  return {
    name, capacity: row.magazineCapacity, ammunition, magazineType: row.magazineType,
    progressLevel: 4, weight: row.loadedWeightLb + ' lb', source: source(core, coreWeapons),
    weaponGroup: /shotgun/i.test(row.weaponAsListed) ? 'shotgun' : row.group.toLowerCase(),
    rangeIncrementFeet: row.rangeIncrementFeet, rateOfFire: row.rateOfFire, size: row.size,
    damage: row.damage, damageType: row.damageType, critical: row.critical,
    attackType: 'Ranged', proficiency: 'Personal Firearms Proficiency',
  }
}

function falloutWeapon(listedName, name, progressLevel) {
  const record = falloutWeapons.find(group => group.rows.some(item => item.weapon === listedName))
  const row = record.rows.find(item => item.weapon === listedName)
  const [, count, feed, caliber] = row.magazine.match(/^(\d+) (box|int|cyl|SEC|MFC)(?: \(([^)]+)\))?$/)
  return {
    name, progressLevel, capacity: Number(count), ammunition: caliber ?? feed,
    magazineType: { box: 'box', int: 'internal', cyl: 'cylinder', SEC: 'cell', MFC: 'cell' }[feed],
    weight: row.weightLb + ' lb', source: source(fallout, record),
    weaponGroup: ['fallout.table.5-2', 'fallout.table.5-6'].includes(record.id) ? 'longarm' : 'handgun',
    rangeIncrementFeet: row.rangeFeet, rateOfFire: row.rate, size: row.size, price: row.price,
    damage: row.damage, damageType: row.damageType, critical: row.critical,
    attackType: 'Ranged', proficiency: progressLevel === 6
      ? 'Exotic Weapon Proficiency (Energy Weapons)' : 'Personal Firearms Proficiency',
  }
}

function campaignLongarm(slug, name) {
  const row = longarms.rows.find(record => record.id === 'fallout.equipment.' + slug)
  return {
    name, capacity: row.magazineCapacity, ammunition: row.ammunition, magazineType: row.magazineType,
    progressLevel: row.progressLevel, weight: row.weightLb + ' lb', catalogId: row.id,
    source: source(fallout, longarms),
    weaponGroup: 'longarm', rangeIncrementFeet: row.rangeIncrementFeet, rateOfFire: row.rateOfFire, size: row.size,
    damage: row.damage, damageType: row.damageType, critical: row.critical,
    attackType: 'Ranged', proficiency: 'Personal Firearms Proficiency',
  }
}

function meleeWeapon(name, record = meleeWeapons, bundle = coreMelee, listedName = name) {
  const row = record.rows.find(item => item.name === listedName)
  return {
    name, source: source(bundle, record),
    damage: row.damage, damageType: row.damageType, critical: row.critical, size: row.size, attackType: 'Melee',
    proficiency: `${row.group ?? row.proficiency} Weapons Proficiency`,
  }
}

export const STARTING_GEAR_ITEMS = {
  'browning-high-power': falloutWeapon('Browning HP', 'Browning High Power', 4),
  'colt-6520': falloutWeapon('Colt 6520', 'Colt 6520', 5),
  'colt-python': coreWeapon('Colt Python', 'Colt Python revolver', '.357'),
  pathfinder: coreWeapon('Pathfinder', 'Pathfinder revolver', '.22'),
  'ruger-service-six': coreWeapon('Ruger Service-Six', 'Ruger Service-Six revolver', '.38S'),
  's-and-w-m29': falloutWeapon('S&W M29', 'S&W M29 revolver', 4),
  casull: falloutWeapon('Casull', 'Casull revolver', 4),
  'pipe-rifle': falloutWeapon('Pipe Rifle', 'Pipe Rifle', 4),
  'winchester-94': coreWeapon('Winchester 94', 'Winchester 94', '.444'),
  'mossberg-pump': coreWeapon('Mossberg', 'Mossberg pump shotgun', '12-gauge'),
  'sawed-off-shotgun': coreWeapon('Sawed-off shotgun', 'Sawed-off shotgun', '12-gauge'),
  'm1-garand': falloutWeapon('M1 Garand', 'M1 Garand', 4),
  'thompson-m1928': falloutWeapon('Thompson M1928', 'Thompson M1928', 4),
  ak112: falloutWeapon('AK112', 'AK112', 5),
  'wattz-1000': falloutWeapon('Wattz 1000', 'Wattz 1000', 6),
  'wattz-2000': falloutWeapon('Wattz 2000', 'Wattz 2000', 6),
  'medium-bolt-action-hunting-rifle': campaignLongarm('medium-bolt-action-hunting-rifle', 'Medium Bolt-Action Hunting Rifle'),
  'pipe-automatic-rifle': campaignLongarm('pipe-automatic-rifle', 'Large Pipe Automatic Rifle'),
  'bolt-action-hunting-rifle': campaignLongarm('bolt-action-hunting-rifle', 'Large Bolt-Action Hunting Rifle'),
  club: meleeWeapon('Club'),
  knife: meleeWeapon('Knife'),
  spear: meleeWeapon('Spear'),
  'hand-axe': meleeWeapon('Hand axe', pastMeleeWeapons, pastEquipment, 'Hatchet, hand axe, tomahawk'),
  canteen: { name: 'Canteen of water' },
  'water-flask': { name: 'Water flask' },
  'water-skin': { name: 'Skin of water' },
  'milk-skin': { name: 'Skin of milk' },
  harness: { name: 'Carrying harness' },
  sling: { name: 'Carrying sling' },
}

const revolvers = ['colt-python', 'pathfinder', 'ruger-service-six', 's-and-w-m29', 'casull']
const sidearm = ['browning-high-power', ...revolvers, 'colt-6520']
const huntingRifle = 'medium-bolt-action-hunting-rifle'
const shotguns = ['mossberg-pump', 'sawed-off-shotgun']
const tribalFirearm = [...revolvers, 'pipe-rifle', huntingRifle, 'winchester-94', ...shotguns]

export const STARTING_GEAR_POOLS = {
  sidearm,
  paramilitaryConventional: [huntingRifle, 'm1-garand', 'mossberg-pump'],
  paramilitaryAutomatic: ['thompson-m1928', 'ak112'],
  wastelander: [...sidearm, 'pipe-rifle', huntingRifle, 'winchester-94', ...shotguns],
  vault: [...sidearm, huntingRifle, 'm1-garand', 'mossberg-pump'],
  beastlordFirearm: [...revolvers, 'pipe-rifle', huntingRifle, ...shotguns],
  tribalFirearm,
  beastlordMelee: ['club', 'knife', 'spear'],
  tribalMelee: ['club', 'spear', 'hand-axe'],
  superMutant: ['pipe-automatic-rifle', 'bolt-action-hunting-rifle'],
  deathclawCarry: ['harness', 'sling'],
  wastelanderWater: ['canteen', 'water-flask'],
  milkOrWater: ['water-skin', 'milk-skin'],
  reaverEnergyPistol: ['wattz-1000'],
  reaverEnergyRifle: ['wattz-2000'],
}

const item = (name, quantity = 1) => ({ name, quantity })
const weekFood = item('Food for one week')
const weekRations = item('Rations for one week')
const water = item('Canteen of water')
const utilityKnife = item('Utility knife')
const wornClothes = item('Worn clothes')
const stimpaks = item('Stimpak', 2)
const scavengedFood = item('Scavenged food for one week')

export const STARTING_GEAR_PACKAGES = {
  Paramilitary: {
    name: 'Paramilitary', sourcePages: [11], stockLabel: 'Faction stock',
    supplies: [item('Leather Armor'), item('Fatigues'), utilityKnife, water, weekFood],
  },
  Wastelander: {
    name: 'Wastelander', sourcePages: [11], stockLabel: 'Local stock',
    supplies: [wornClothes, utilityKnife, weekFood],
  },
  'Vault Dweller': {
    name: 'Vault Dweller', sourcePages: [11, 12], stockLabel: 'Vault stock',
    supplies: [item('Vault suit'), item('Pip-Boy'), item('Flare', 2), stimpaks, water, weekRations],
  },
  Reaver: {
    name: 'Reaver', sourcePages: [12], stockLabel: 'Local stock or an established PL 6 source',
    supplies: [item('Clothing incorporating salvaged electronics'), stimpaks, water, weekFood],
  },
  Beastlord: {
    name: 'Beastlord', sourcePages: [12, 13], stockLabel: 'Local trade or salvage',
    supplies: [item('Clothing'), scavengedFood],
  },
  Tribal: {
    name: 'Tribal', sourcePages: [13], stockLabel: 'Local trade or salvage',
    supplies: [item('Clothing'), scavengedFood],
  },
  Ghoul: {
    name: 'Ghoul', sourcePages: [10], stockLabel: 'Local trade or salvage',
    supplies: [wornClothes, water, weekFood, utilityKnife],
  },
  'Super Mutant': {
    name: 'Super Mutant', sourcePages: [13, 14], stockLabel: 'Local trade or salvage',
    supplies: [water, weekRations, item('Stimpak')],
  },
  Deathclaw: {
    name: 'Deathclaw', sourcePages: [9], supplies: [item('Water skin'), item('Suitable food for one week')],
  },
}
