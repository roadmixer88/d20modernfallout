import fallout from '../../rules/converted/fallout-player-equipment.json' with { type: 'json' }
import core from '../../rules/converted/core-equipment-descriptions.json' with { type: 'json' }
import ranged from '../../rules/converted/core-equipment-part-2.json' with { type: 'json' }
import melee from '../../rules/converted/core-equipment-part-3.json' with { type: 'json' }
import past from '../../rules/converted/past-player-equipment-travel.json' with { type: 'json' }
import future from '../../rules/converted/future-tech-player-advanced-gear.json' with { type: 'json' }
import { STARTING_GEAR_ITEMS, STARTING_GEAR_PACKAGES } from './starting-equipment.js'

// Explicit campaign selections from docs/fallout-ruleset.md. A source table can also
// contain excluded, conflicting or reference-only rows. Fail on a renamed selection.
function select(records, field, key) {
  const record = records.find(entry => entry[field] === key)
  if (!record) throw new Error(`Missing campaign equipment record: ${key}`)
  return record
}

function source(bundle, record) {
  return { file: bundle.sourcePdf, ...record.source }
}

function table(number) {
  return select(fallout.records, 'id', 'fallout.table.5-' + number)
}

function profile(name, kind, progressLevel, stock, reference, fields = {}) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
  return {
    id: `campaign.${kind}.${slug}`, name, kind, stockUnit: 'item', progressLevel,
    stockSources: [stock], source: reference, ...fields,
  }
}

const advancedClinic = 'Faction medical stores, vault clinics or rare medical salvage'
const prototype = 'Named research prototype or specific project cache only'
const village = 'Local fabrication, trade or salvage where supplies permit'
const workshop = 'Workshops, industrial settlements, caravans or common salvage'
const specialists = 'Specialist traders, equipped settlements, faction stores or prewar salvage'
const powerStock = 'Specialist faction stock, vaults or rare military and industrial salvage'

const equipmentGroups = [
  ['tool', 5, 'Specialist dealers, locksmith stock or industrial salvage', ['electric-lock-picks', 'electric-lock-picks-mk-ii']],
  ['tool', 5, 'Faction stores, electronics traders, industrial salvage or emergency caches', ['geiger-counter']],
  ['tool', 6, 'Vault or faction stock, or rare prewar salvage', ['3-d-camera', 'motion-tracker', 'robco-pipboy-2000', 'tht-tapes-holotapes']],
  ['tool', 6, 'Limited vault or specialist stock, or rare military or research salvage', ['learning-kit', 'stealth-boy']],
  ['clothing', undefined, 'Issued with the corresponding starting package', ['vault-jumpsuit', 'reaver-clothing']],
  ['clothing', undefined, 'Subject to local protective equipment availability', ['nbc-suit']],
  ['tool', 6, advancedClinic, ['autodoc'], 'reference'],
  ['implant', 6, 'Qualified vault or faction clinics, or rare medical facilities', [
    'dermal-impact-armor', 'dermal-impact-assault-enhancements', 'phoenix-armor-implants', 'phoenix-assault-enhancement',
  ], 'reference'],
]

function equipmentProfiles() {
  return equipmentGroups.flatMap(([kind, pl, stock, names, stockUnit = 'item']) => names.map(key => {
    const record = select(fallout.records, 'id', 'fallout.equipment.' + key)
    return profile(record.name, kind, pl, stock, source(fallout, record), {
      id: record.id, stockUnit, price: record.price, description: record.description,
      ...(key === 'robco-pipboy-2000' && { name: 'RobCo Pip-Boy 2000' }),
      ...(key === 'vault-jumpsuit' && { special: 'Issued as the Vault Dweller’s vault suit.' }),
      ...(key === 'reaver-clothing' && { special: 'Clothing incorporating salvaged electronics. Functioning PL 6 electronics require an established PL 6 source.' }),
    })
  }))
}

const coreGroups = [
  ['clothing', 'clothing', undefined, village, ['Fatigues', 'Parka', 'Tool belt']],
  ['electronics', 'tool', 5, specialists, ['Basic walkie-talkie', 'Professional walkie-talkie']],
  ['professional-equipment', 'supply', 4, 'Clinics, caravan medics, local trade or salvage', ['First aid kit', 'Medical kit', 'Pharmacist kit']],
  ['professional-equipment', 'tool', 4, workshop, ['Basic electrical tool kit', 'Basic mechanical tool kit', 'Deluxe mechanical tool kit', 'Multipurpose tool', 'Duct tape']],
  ['professional-equipment', 'tool', 5, specialists, ['Deluxe electrical tool kit']],
  ['survival-gear', 'supply', '0–4', village, [
    'Backpack', 'Standard binoculars', 'Climbing gear', 'Compass', 'Penlight', 'Standard flashlight', 'Rope',
    'Sleeping bag', 'Tent', 'Trail rations', 'Portable stove',
  ]],
]

function supplyProfiles() {
  const supplies = coreGroups.flatMap(([group, kind, pl, stock, names]) => {
    const record = select(core.records, 'id', `core.table.${group}-effects`)
    return names.map(name => profile(name, kind, pl, stock, source(core, record), {
      description: select(record.rows, 'item', name).inGameEffect,
    }))
  })
  const travelKit = Object.values(STARTING_GEAR_ITEMS).filter(item => !item.attackType).map(item => item.name)
  const packages = Object.values(STARTING_GEAR_PACKAGES)
  const suppliesByName = [...travelKit, 'Food for one week', 'Rations for one week', 'Scavenged food for one week',
    'Suitable food for one week', 'Flare', 'Worn clothes', 'Clothing', 'Utility knife']
  return [...supplies, ...suppliesByName.map(name => {
    const pages = packages.filter(group => group.supplies.some(item => item.name === name)).flatMap(group => group.sourcePages)
    const reference = { file: fallout.sourcePdf, section: 'Campaign starting packages',
      pdfPages: pages.length ? [...new Set(pages)].sort((a, b) => a - b) : [9, 11, 12, 13] }
    const kind = ['Clothing', 'Worn clothes'].includes(name) ? 'clothing' : name === 'Utility knife' ? 'tool' : 'supply'
    return profile(name, kind, name === 'Flare' ? undefined : '0–4', village, reference)
  })]
}

// Keep the same names, proficiencies and source choices used at character creation.
const starterAliases = {
  'Browning High Power': 'Browning HP', 'S&W M29 revolver': 'S&W M29', 'Casull revolver': 'Casull',
}

function starterProfiles() {
  const profiles = []
  const rangedTable = select(ranged.records, 'id', 'core.table.ranged-weapons')
  const meleeTable = select(melee.records, 'id', 'core.table.melee-weapons')
  const civilian = 'Civilian trade or salvage where stocked'
  for (const [key, item] of Object.entries(STARTING_GEAR_ITEMS)) {
    if (item.catalogId || !item.attackType) continue
    if (item.attackType === 'Melee') {
      const row = key === 'hand-axe'
        ? select(select(past.records, 'id', 'past.table.table-2-10-melee-weapons').rows, 'name', 'Hatchet, hand axe, tomahawk')
        : select(meleeTable.rows, 'name', item.name)
      profiles.push(profile(item.name, 'melee', '0–4', village, item.source, {
        ...item, stockUnit: 'weapon', weightLb: row.weightLb ?? row.weightPounds, rangeIncrementFeet: row.rangeIncrementFeet,
      }))
      continue
    }
    const listedName = starterAliases[item.name] ?? item.name
    const row = item.source.file === fallout.sourcePdf
      ? select([1, 2, 5, 6].flatMap(number => table(number).rows), 'weapon', listedName)
      : rangedTable.rows.find(entry => listedName.startsWith(entry.weaponAsListed.split(' (')[0]))
    const stock = {
      'pipe-rifle': 'Local trade or salvage', 'm1-garand': 'Military surplus, faction issue or caches',
      'thompson-m1928': 'Military surplus, faction issue or caches', 'colt-6520': 'Selected civilian or vault stock',
      ak112: 'Faction issue, established dealers or military salvage',
      'wattz-1000': powerStock, 'wattz-2000': powerStock,
    }[key] ?? civilian
    const { capacity, weight, ...stats } = item
    profiles.push(profile(item.name, 'firearm', item.progressLevel, stock, item.source, {
      ...stats, stockUnit: 'weapon', magazineCapacity: capacity, weightLb: parseFloat(weight),
      size: row.size, rangeIncrementFeet: row.rangeFeet ?? row.rangeIncrementFeet,
      rateOfFire: row.rate ?? row.rateOfFire, price: row.price,
      special: item.progressLevel === 6 ? 'Ignore 3 DR.' : undefined,
    }))
  }
  const pump = select(profiles, 'name', STARTING_GEAR_ITEMS['mossberg-pump'].name)
  const semi = rangedTable.rows.find(row => row.weaponAsListed.startsWith('Beretta M3P ('))
  profiles.push({ ...pump, id: 'campaign.firearm.benelli-m4', name: 'Benelli M4',
    source: { ...pump.source, pdfPages: [...pump.source.pdfPages, 101] }, special: 'CORE-16 · Uses the Mossberg game profile.' })
  profiles.push(profile('Beretta M3P', 'firearm', undefined, 'Subject to local stock', source(ranged, rangedTable), {
    stockUnit: 'weapon', attackType: 'Ranged', proficiency: pump.proficiency, ammunition: '12-gauge',
    rateOfFire: 'S', damage: semi.damage, damageType: semi.damageType, critical: semi.critical, size: semi.size,
    weightLb: semi.loadedWeightLb, magazineCapacity: semi.magazineCapacity, magazineType: semi.magazineType,
    rangeIncrementFeet: semi.rangeIncrementFeet, special: 'CORE-16 · Semiautomatic.',
  }))
  const machete = select(meleeTable.rows, 'name', 'Machete')
  profiles.push(profile(machete.name, 'melee', '0–4', village, source(melee, meleeTable), {
    stockUnit: 'weapon', attackType: 'Melee', proficiency: machete.group + ' Weapons Proficiency',
    damage: machete.damage, damageType: machete.damageType, critical: machete.critical,
    weightLb: machete.weightLb, size: machete.size,
  }))
  return profiles
}

// Non-starter profiles with special attacks or proficiency requirements are
// recorded as carried items. The sheet must not silently grant a standard attack.
const gameGroups = [
  [1, undefined, 'Subject to local stock', ['Sig Sauer 14mm']],
  [3, 5, 'Military stock or rare military salvage', ['Rockwell CZ 53', 'Avenger']],
  [3, 6, 'Specialist faction stock or rare depot salvage', ['Vindicator', 'HK L30']],
  [3, 7, prototype, ['MEC Gatling']],
  [4, 4, 'Military surplus, faction armories or legacy caches', ['B.A.R. (MMG)', 'Bren Gun (MMG)']],
  [4, 5, 'Faction armories, specialist dealers or military salvage', ['M249 SAW (LMG)', 'Bozar (LMG)']],
  [5, 6, powerStock, ['Magneto', 'Glock 86', 'Glock 86 Expanded Capacity', 'PPK 12']],
  [5, 6, 'Rare experimental salvage with a named source', ['Solar Scorcher']],
  [5, 7, prototype, ['YK32', 'Spasm Gun']],
  [6, 6, powerStock, ['Wattz 2000 Expanded Capacity', 'P94', 'Turbo', 'M72']],
  [6, 7, prototype, ['YK42B']],
  [8, 4, workshop, ['Clawed Glove', 'Lacerators', 'Mace Glove', 'Sapper', 'Shredders', 'Tiger Claw']],
  [9, 4, workshop, ['Micro Sledge']],
  [9, 6, powerStock, ['Deco Filament', 'Super Sledge']],
  [10, 5, 'Industrial, ranch, security or specialist stock, or salvage', ['Cattle Prod', 'Super Cattle Prod', 'Impact Glove', 'Punch Gun']],
  [10, 6, powerStock, ['Power Fist', 'Enhanced Power Fist', 'Ripper']],
  [11, 4, 'Local specialist stock or salvage', ['Acid', 'Boom Bugs', 'Incendiary', 'Powder Bag']],
  [11, 5, 'Military or specialist faction stock, or recovered caches', ['40mm Grenade']],
  [11, 6, powerStock, ['Plasma', 'Pulse']],
  [12, 4, 'Local specialist stock or salvage', ['Explosive Trap', 'Gas Trap']],
  [12, 5, 'Military or specialist faction stock, or recovered caches', ['Claymore', 'T06 Acid', 'T45SE']],
  [12, 6, powerStock, ['EMP Trap']],
]

function specialRule(name, damage) {
  const special = {
    'Sig Sauer 14mm': 'FALLOUT-21 · Use 2d8−1. With the printed AP round, ignore 2 Defense and 2 DR.',
    Magneto: 'Ignore 5 DR.', 'Wattz 2000 Expanded Capacity': 'FALLOUT-19 · Ignore 3 DR.',
    'Spasm Gun': 'FALLOUT-20 · Fortitude DC 15 or paralysis for 1d6 rounds.',
    'Solar Scorcher': 'Ignore 3 DR. Recharge in 30 seconds of game sunlight.',
    'Deco Filament': 'Masterwork, +1 on attacks.', Ripper: 'One charge per swing.',
    Acid: 'Add 1d6 per round for 1d6 rounds or until removed.',
    Incendiary: 'FALLOUT-20 · After initial damage, 1d6 each round until a DC 15 Reflex save succeeds.',
    'Powder Bag': 'Fortitude DC 15 or stunned for 1d4 rounds.', Pulse: 'Electronics only.',
    Claymore: 'Reflex halves damage. 2d6 outside the cone within the burst.',
    'EMP Trap': 'Deal 1d6 to living targets.', 'Gas Trap': 'Resolve the selected game payload separately.',
    'T06 Acid': 'Add 1d6 for 1d6 rounds or until removed.', T45SE: 'Ignore 5 hardness or DR.',
  }
  if (damage?.startsWith('+')) {
    const bonus = name === 'Tiger Claw' ? ' +1 circumstance on checks to climb walls.' : ''
    return 'Add to unarmed damage.' + (name === 'Sapper' ? ' Nonlethal only.' : bonus)
  }
  if (['Glock 86', 'Glock 86 Expanded Capacity', 'P94', 'Turbo'].includes(name)) return 'Ignore 6 DR.'
  if (['YK32', 'YK42B'].includes(name)) return 'Against electronics, threat 18–20 and one extra damage die.'
  if (['PPK 12', 'M72', 'MEC Gatling'].includes(name)) return '+1 against natural, medium, heavy or powered armor. Ignore 7 DR.'
  return special[name]
}

function magazine(value) {
  if (!value) return {}
  const [, count, type, ammo] = value.match(/^(\d+) ?(\w+)?(?: ?\(([^)]+)\))?$/)
  return {
    magazineCapacity: Number(count), magazineType: ({ box: 'box', int: 'internal' })[type] ?? 'charge',
    ammunition: ammo === 'EC 2mm' ? '2mm EC' : ammo ?? type,
  }
}

function gameProfiles() {
  const groups = gameGroups.flatMap(([number, pl, stock, names]) => names.map(name => {
    const record = table(number)
    const { weapon, magazine: capacity, rate, rangeFeet, ...row } = select(record.rows, 'weapon', name)
    const kind = number <= 6 ? 'firearm' : number <= 10 ? 'melee' : 'explosive'
    const label = number === 11 && !name.endsWith('Grenade') ? name + ' grenade' : name
    const item = profile(label, kind, pl, stock, source(fallout, record), {
      ...row, ...magazine(capacity), rateOfFire: rate, rangeIncrementFeet: rangeFeet,
      special: specialRule(name, row.damage),
    })
    if (name === '40mm Grenade') {
      item.price = select(table(13).rows, 'ammunition', '40mm grenade').price
      item.source = { ...item.source, pdfPages: [...record.source.pdfPages, ...table(13).source.pdfPages] }
    }
    return item
  }))
  const approved = select(fallout.records, 'id', 'fallout.table.approved-campaign-equipment')
  return [...groups, ...approved.rows.map(row => profile(row.name, 'explosive', row.name === 'T45LE' ? 5 : 6,
    row.name === 'T45LE' ? 'Military or specialist faction stock, or recovered caches' : powerStock, source(fallout, approved),
    { ...row, special: [row.singleUse && 'Single use.', row.save, row.special].filter(Boolean).join(' ') }))]
}

function ammoProfiles() {
  const record = table(13)
  // A cell or tank is already one stock unit. The printed quantity for those rows
  // is capacity, not a count of separate cells. Table 5-11 supplies the grenade.
  return record.rows.filter(row => row.ammunition !== '40mm grenade').map(row => {
    const single = /\(1 (cell|tank)\)/.test(row.ammunition)
    const unit = row.ammunition.startsWith('Small Energy Cell') ? 'SEC'
      : row.ammunition.startsWith('Micro Fusion Cell') ? 'MFC' : undefined
    const name = [row.ammunition, row.variant, unit].filter(Boolean).join(' ')
    const packQuantity = single ? 1 : row.quantity
    return profile(name, 'ammunition', undefined, 'Independent trade or salvage stock where available',
      source(fallout, record), {
        packQuantity, price: row.price, weightLb: row.weightLb,
        description: single ? `One container. Listed quantity per container: ${row.quantity}.`
          : packQuantity === 1 ? 'One unit.' : `Each inventory unit is a pack of ${packQuantity}. Price and weight are per pack.`,
      })
  })
}

function vehicleProfiles() {
  const record = table(21)
  return record.rows.map(row => {
    const pl = ['Buggy', 'Scouter'].includes(row.name) ? 4 : ['Highwayman', 'Vertibird'].includes(row.name) ? 6 : 5
    const stock = pl === 4 ? 'Salvage workshops, industrial settlements or faction motor pools'
      : pl === 5 ? 'Faction motor pools or military salvage' : 'Faction stock, vaults, depots or rare prewar salvage'
    const passengers = row.passengerRequiresReplacingCargo ? '1 passenger in place of cargo' : `Passengers ${row.passengers}`
    return profile(row.name, 'vehicle', pl, stock, source(fallout, record), {
      ...row, stockUnit: 'reference',
      description: `Crew ${row.crew} · ${passengers} · Cargo ${row.cargo} lb · Initiative ${row.initiative} · Maneuver ${row.maneuver} · Top speed ${row.topSpeed} · Defense ${row.defense} · HP ${row.hp} · Cover ${row.cover}`,
    })
  })
}

function futureProfiles() {
  const gauss = select(future.records, 'id', 'future-tech.equipment.gauss-rifle')
  const gaussTable = select(future.records, 'id', 'future-tech.table.table-1-7-progress-level-7-ranged-weapons')
  const row = select(gaussTable.rows, 'weapon', gauss.name)
  const plasma = select(future.records, 'id', 'future-tech.equipment.plasma-grenade')
  const blast = select(future.records, 'id', 'future-tech.table.table-1-10-progress-level-7-explosives-and-splash-weapons').rows[0]
  return [
    profile('Gauss rifle (Future Tech)', 'firearm', 7, prototype, {
      ...source(future, gauss), pdfPages: [...gauss.source.pdfPages, ...gaussTable.source.pdfPages],
    }, {
      id: gauss.id, damage: '2d6', damageType: row.damageType, critical: row.critical, size: row.size,
      weightLb: row.weightLb, magazineCapacity: 20, magazineType: 'internal', rangeIncrementFeet: row.rangeIncrementFeet,
      rateOfFire: row.rateOfFire,
      special: 'FUTURE-28 · Ranged touch attack. Powered armor, robots and mecha become nonfunctional for 1d3 rounds unless they make a DC 13 Fortitude save. Robots and mecha take double damage even on a successful save.',
    }),
    profile('Plasma grenade (Future Tech)', 'explosive', 7, prototype, source(future, plasma), {
      id: plasma.id, damage: blast.damage, damageType: blast.damageType, areaFeet: 5,
      rangeIncrementFeet: blast.rangeIncrementFeet, reflexDC: blast.reflexDC, size: blast.size,
      weightLb: blast.weightLb, special: 'FUTURE-27 · Campaign burst radius of 5 feet.',
    }),
  ]
}

export function settingProfiles(existing) {
  const ids = new Set(existing.map(item => item.id))
  const names = new Set(existing.map(item => item.name.toLowerCase()))
  const profiles = [
    ...equipmentProfiles(), ...supplyProfiles(), ...starterProfiles(), ...gameProfiles(),
    ...ammoProfiles(), ...vehicleProfiles(), ...futureProfiles(),
  ]
  for (const item of profiles) {
    const name = item.name.toLowerCase()
    if (ids.has(item.id) || names.has(name)) throw new Error(`Duplicate equipment profile: ${item.id}`)
    ids.add(item.id)
    names.add(name)
  }
  return profiles
}
