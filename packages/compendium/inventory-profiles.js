import drugs from '../../rules/converted/drugs.json' with { type: 'json' }
import equipment from '../../rules/converted/fallout-player-equipment.json' with { type: 'json' }

const longarms = equipment.records.find(record => record.id === 'fallout.table.approved-campaign-longarms')
const armorTables = [['5-17', 'light'], ['5-18', 'medium'], ['5-19', 'powered']]
// Campaign access groups, Fallout campaign ruleset, Armor and protective equipment.
function armorAccess(name) {
  if (/^(Leather|Metal)/.test(name)) return [4, 'Community workshops, local trade or salvage. Finished metal suits and higher-quality work are less common than basic leather.']
  if (/^(Combat|Brotherhood)/.test(name)) return [5, 'Faction issue or military salvage. Specialist dealers may have standard Combat Armor. Combat Armor Mk II is scarce. Brotherhood Armor usually comes from Brotherhood issue or salvage.']
  if (name === 'Environmental Armor') return [5, 'Industrial, emergency-service or vault stock and salvage']
  if (/^(Environmental|Tesla)/.test(name)) return [6, 'Specialist factions, vaults or rare research and industrial salvage']
  return [6, 'Faction issue, vault stock or rare military salvage. The Brotherhood can field preserved suits. Manufacture requires suitable facilities. Hardened and Advanced suits are scarcer than standard Power Armor.']
}

const armor = armorTables.flatMap(([tableId, category]) => {
  const table = equipment.records.find(record => record.id === 'fallout.table.' + tableId)
  return table.rows.map(({ armor: name, ...row }) => {
    const [progressLevel, access] = armorAccess(name)
    return {
      ...row,
      id: 'fallout.armor.' + name.toLowerCase().replaceAll(' ', '-'),
      name, category, kind: 'armor', stockUnit: 'armor', progressLevel, stockSources: [access],
      proficiency: `Armor Proficiency (${category})`,
      strengthBonus: category === 'powered' ? (name.startsWith('Advanced') ? 6 : 4) : 0,
      moveSilentlyPenalty: /^(Environmental|Tesla) Armor/.test(name) ? -5 : 0,
      source: { file: equipment.sourcePdf, ...table.source },
    }
  })
})
const drugRecords = new Map(drugs.records.map(record => [record.id, record]))
const stimpakId = 'drugs.drug.stimpack'
const clinic = 'Clinics, specialist traders, faction medics or medical salvage'
const advancedClinic = 'Faction medical stores, vault clinics or rare medical salvage'
const specialists = 'Specialist traders, equipped settlements, faction stores or prewar salvage'
const localChems = 'Specialist chem traders, producers or salvage caches'
const brewers = 'Local brewers, healers or traveling specialists'

// Keep campaign access separate from the dose effects in drugs.pdf, pp. 1–2.
// Omitted access values already have a reviewed source in the conversion.
const doses = {
  chamelion: {},
  'med-x': {},
  'berry-mentats': {},
  fixer: {},
  addictol: {},
  stimpack: { name: 'Stimpak', progressLevel: 5, stockSources: ['clinics', 'specialist traders', 'faction medics', 'medical salvage'] },
  voodoo: {
    progressLevel: 3, stockSources: [brewers],
    effect: '+2 Dexterity, +2 on d20 rolls and 1d8 temporary HP for 1 hour.',
    repeatUse: 'Taking another dose restarts the hour and replaces remaining temporary HP with a fresh roll. A new dose ends an ongoing Voodoo crash.',
  },
  'after-burner': { progressLevel: 4, stockSources: [localChems] },
  buffout: { progressLevel: 5, stockSources: [specialists] },
  'healing-powder': {
    progressLevel: '0–4', stockSources: ['Local fabrication, trade or salvage where supplies permit'],
    effect: 'Restore 1d8 HP. Apply −1 to attack rolls and skill checks for 1 hour.',
  },
  jet: { progressLevel: 4, stockSources: [localChems] },
  mentats: { progressLevel: 5, stockSources: [specialists] },
  'orange-mentats': { progressLevel: 5, stockSources: [specialists] },
  'cherry-mentats': { progressLevel: 5, stockSources: [specialists] },
  mutie: {
    progressLevel: 6, stockSources: ['Restricted vault or faction research stock, or rare research salvage'],
    effect: '+4 Strength and Constitution, −4 Charisma and Intelligence for 12 hours. When it wears off, make a DC 15 Fortitude save or take 2d6 damage once.',
  },
  psycho: {
    progressLevel: 4, stockSources: [localChems],
    effect: '+3 Strength and Dexterity, −3 Intelligence for 6 hours. Reduce each instance of HP damage by 5, minimum 0. Use only the highest applicable flat reduction.',
  },
  psychobuff: { progressLevel: 5, stockSources: [specialists] },
  radaway: { name: 'RadAway', progressLevel: 5, stockSources: [clinic], withdrawalDuration: '2d6 hours' },
  'rad-x': {
    name: 'Rad-X', progressLevel: 5, stockSources: [clinic], durationMinutes: 60,
    effect: '+2 Fortitude against radiation for 1 hour. Stack to +10 and expire each dose separately.',
  },
  'super-stimpack': {
    progressLevel: 6, stockSources: [advancedClinic],
    effect: 'Restore 2d8+2 HP immediately. Lose 1d4−1 HP after 1 hour.',
  },
  'trama-pack': {
    name: 'Trauma Pack', progressLevel: 6, stockSources: [advancedClinic],
    effect: 'Restore 3d8+3 HP immediately. Lose 2d4−1 HP after 1 hour.',
  },
  'ultra-stimpack': {
    progressLevel: 7, stockSources: ['Named research prototype or specific project cache only'],
    effect: 'Restore full HP. After 1d6 hours, make a DC 15 Fortitude save. Lose the healed HP on failure, or half on success.',
  },
  'voodoo-plus': {
    progressLevel: 3, stockSources: [brewers],
    repeatUse: 'Each Plus dose has a separate timer and crash. Use the highest active Voodoo or Voodoo Plus bonus per statistic and the highest remaining temporary HP.',
    effect: '+3 Dexterity, +2 on d20 rolls and 2d8 temporary HP for 30 minutes. No addiction or reuse requirement.',
  },
}

function normalizeEffect(record, effect) {
  if (effect.target === 'skill.check' && effect.scope?.skill) {
    const { scope, ...rest } = effect
    // Preserve the situational Spot check on Berry Mentats. A skill name alone
    // is not situational and is already represented in the sheet target.
    return {
      ...rest, target: `skill.${scope.skill}.check`,
      ...(Object.keys(scope).length > 1 && { scope }),
    }
  }
  if (record.id === 'drugs.drug.cherry-mentats' && effect.target === 'ability.charisma.score' && effect.value > 0) {
    return { ...effect, bonusType: 'enhancement' } // FALLOUT-01
  }
  return effect
}

function effectsFor(record, phase) {
  return (record.effects ?? []).flatMap(({ when, ...effect }) => (
    when?.op === 'eq' && when.args?.[0]?.ref === 'drug.phase' && when.args[1] === phase
      ? [normalizeEffect(record, effect)] : []
  ))
}

function fixedMinutes(duration) {
  const match = /^(\d+) (hour|minute)s?$/.exec(duration)
  if (match) return Number(match[1]) * (match[2] === 'hour' ? 60 : 1)
}

function publishChem([key, overrides]) {
  const id = 'drugs.drug.' + key
  const record = drugRecords.get(id)
  const recipe = drugRecords.get(record.recipeId ?? 'drugs.craft.' + key)
  const rawWithdrawal = effectsFor(record, 'withdrawal')
  const treatment = { fixer: 'suppress-withdrawal', addictol: 'recover' }[key]
  const addicted = record.addictionChancePercent > 0
  const withdrawalDuration = record.phaseDurations?.withdrawal ?? record.withdrawalDuration
  const withdrawalDurationMinutes = fixedMinutes(withdrawalDuration)
  const profile = {
    id, name: record.name, kind: 'chem', stockUnit: 'finished-dose',
    progressLevel: record.progressLevel, stockSources: record.stockSources,
    effect: record.effectText,
    durationMinutes: fixedMinutes(record.phaseDurations?.active) ?? record.activeDurationMinutes,
    addictionChancePercent: record.addictionChancePercent, reuseIntervalHours: record.reuseIntervalHours,
    withdrawal: addicted || treatment === 'recover' ? record.withdrawalText : undefined,
    ...(addicted && (withdrawalDurationMinutes ? { withdrawalDurationMinutes } : { withdrawalDuration })),
    family: record.chemFamilies?.[0], families: record.chemFamilies ?? [],
    conditionAction: treatment,
    activeEffects: treatment === 'recover' ? [] : effectsFor(record, 'active'),
    withdrawalEffects: addicted ? rawWithdrawal : [],
    instantEffects: effectsFor(record, treatment === 'recover' ? 'active' : 'on-use'),
    ...(recipe && {
      recipe: {
        id: recipe.id,
        source: { file: drugs.sourcePdf, ...recipe.source },
        craftDc: recipe.craftDc, setup: recipe.setup,
        inputs: key === 'voodoo' ? ['Rad Stag Heart', 'minced hubflower', 'brain fungus', 'vodka'] : recipe.ingredients ?? [],
      },
    }),
    source: { file: drugs.sourcePdf, ...record.source },
    ...overrides,
  }

  // The PDF's withdrawal column also contains nonaddictive aftereffects.
  // FALLOUT-01, DRUGS-03: use the actual phase and let each dose own its temporary HP.
  if (id === stimpakId) {
    profile.durationMinutes = rawWithdrawal[0].scope.durationMinutes
    profile.effect = `Restores ${record.effectText}. Causes thirst for ${profile.durationMinutes} minutes.`
    profile.conditionText = 'Thirst after using a Stimpak.'
    profile.activeEffects = rawWithdrawal
  } else if (key === 'healing-powder') {
    profile.durationMinutes = withdrawalDurationMinutes
    profile.activeEffects = rawWithdrawal
  } else if (key === 'voodoo' || key === 'voodoo-plus') {
    profile.family = 'voodoo'
    profile.families = ['voodoo']
    profile.crash = {
      durationMinutes: withdrawalDurationMinutes,
      description: key === 'voodoo' ? '−2 Dexterity and −2 on d20 rolls for 1 hour.' : '−3 Dexterity and −2 on d20 rolls for 1 hour.',
      effects: rawWithdrawal.filter(effect => effect.target !== 'hp.temporary'),
    }
  } else if (key === 'radaway') {
    profile.addictedEffects = effectsFor(record, 'addicted')
  } else if (key === 'rad-x') {
    // FALLOUT-23: each dose expires independently. The +10 cap applies to the sum.
    profile.activeEffects = profile.activeEffects.filter(effect => effect.op === 'add')
      .map(effect => ({ ...effect, target: 'save.fortitude', scope: { against: 'radiation' } }))
  }
  return profile
}

const catalog = [
  ...longarms.rows.map(row => ({
    ...row,
    weaponGroup: 'longarm',
    kind: 'firearm',
    stockUnit: 'weapon',
    proficiency: 'Personal Firearms Proficiency',
    stockSources: ['local trade', 'salvage'],
    source: { file: equipment.sourcePdf, ...longarms.source },
  })),
  ...armor,
  ...Object.entries(doses).map(publishChem),
]
const byId = new Map(catalog.map(item => [item.id, item]))

export function inventoryProfiles() {
  return structuredClone(catalog)
}

const supplyNames = new Set([
  'food for one week', 'rations for one week', 'scavenged food for one week', 'suitable food for one week',
  'field rations', 'canteen of water', 'water flask', 'skin of water', 'skin of milk',
])

export function findCampaignConsumable(item, catalogItems = []) {
  if (!item || item.stockType) return null
  if (item.catalogId) {
    const record = catalogItems.find(record => record.id === item.catalogId) ?? byId.get(item.catalogId)
    return record?.stockUnit === 'finished-dose' ? structuredClone(record) : null
  }

  const name = item.name?.trim().toLowerCase()
  const chem = name === 'stimpack' ? byId.get(stimpakId) : catalog.find(record => (
    record.stockUnit === 'finished-dose' && record.name.toLowerCase() === name
  ))
  if (chem) return structuredClone(chem)
  if (!supplyNames.has(name)) return null
  return {
    name: item.name, kind: 'supply', stockUnit: 'supply', conditionAction: 'tracking-only',
    activeEffects: [], withdrawalEffects: [], instantEffects: [],
  }
}
