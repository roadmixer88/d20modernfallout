import drugs from '../../rules/converted/drugs.json' with { type: 'json' }
import equipment from '../../rules/converted/fallout-player-equipment.json' with { type: 'json' }

const longarms = equipment.records.find(record => record.id === 'fallout.table.approved-campaign-longarms')
const armorTables = [['5-17', 'light'], ['5-18', 'medium'], ['5-19', 'powered']]
const armor = armorTables.flatMap(([tableId, category]) => {
  const table = equipment.records.find(record => record.id === 'fallout.table.' + tableId)
  return table.rows.map(({ armor: name, ...row }) => ({
    ...row,
    id: 'fallout.armor.' + name.toLowerCase().replaceAll(' ', '-'),
    name, category, kind: 'armor', stockUnit: 'armor',
    proficiency: `Armor Proficiency (${category})`,
    strengthBonus: category === 'powered' ? (name.startsWith('Advanced') ? 6 : 4) : 0,
    moveSilentlyPenalty: /^(Environmental|Tesla) Armor/.test(name) ? -5 : 0,
    source: { file: equipment.sourcePdf, ...table.source },
  }))
})
const drugRecords = new Map(drugs.records.map(record => [record.id, record]))
const publishedChemIds = [
  'drugs.drug.chamelion',
  'drugs.drug.med-x',
  'drugs.drug.berry-mentats',
  'drugs.drug.fixer',
  'drugs.drug.addictol',
  'drugs.drug.stimpack',
]

const stimpakId = 'drugs.drug.stimpack'

function effectsFor(record, phase) {
  return (record.effects ?? []).flatMap(({ when, ...effect }) => (
    when?.op === 'eq' && when.args?.[0]?.ref === 'drug.phase' && when.args[1] === phase ? [effect] : []
  ))
}

function publishChem(id) {
  const record = drugRecords.get(id)
  const recipe = drugRecords.get(record.recipeId)
  const stimpak = id === stimpakId
  const withdrawalEffects = effectsFor(record, 'withdrawal')
  const treatment = { 'drugs.drug.fixer': 'suppress-withdrawal', 'drugs.drug.addictol': 'recover' }[id]
  const sideEffectMinutes = stimpak ? withdrawalEffects[0]?.scope?.durationMinutes : undefined
  return {
    id,
    name: stimpak ? 'Stimpak' : record.name,
    kind: 'chem',
    stockUnit: 'finished-dose',
    progressLevel: stimpak ? 5 : record.progressLevel,
    stockSources: stimpak ? ['clinics', 'specialist traders', 'faction medics', 'medical salvage'] : record.stockSources,
    effect: stimpak ? `Restores ${record.effectText}. Causes thirst for ${sideEffectMinutes} minutes.` : record.effectText,
    ...(stimpak && { conditionText: 'Thirst after using a Stimpak.' }),
    durationMinutes: sideEffectMinutes ?? record.activeDurationMinutes,
    addictionChancePercent: record.addictionChancePercent,
    reuseIntervalHours: record.reuseIntervalHours,
    withdrawal: stimpak ? undefined : record.withdrawalText,
    withdrawalDuration: record.withdrawalDuration,
    family: record.chemFamilies?.[0],
    conditionAction: treatment,
    activeEffects: stimpak ? withdrawalEffects : treatment === 'recover' ? [] : effectsFor(record, 'active'),
    withdrawalEffects: stimpak ? [] : withdrawalEffects,
    instantEffects: effectsFor(record, treatment === 'recover' ? 'active' : 'on-use'),
    ...(recipe && {
      recipe: {
        id: recipe.id,
        craftDc: recipe.craftDc,
        setup: recipe.setup,
        inputs: recipe.ingredients,
      },
    }),
    source: { file: drugs.sourcePdf, ...record.source },
  }
}

const catalog = [
  ...longarms.rows.map(row => ({
    ...row,
    kind: 'firearm',
    stockUnit: 'weapon',
    proficiency: 'Personal Firearms Proficiency',
    stockSources: ['local trade', 'salvage'],
    source: { file: equipment.sourcePdf, ...longarms.source },
  })),
  ...armor,
  ...publishedChemIds.map(publishChem),
]
const byId = new Map(catalog.map(item => [item.id, item]))

export function listCampaignEquipment() {
  return structuredClone(catalog)
}

export function findCampaignEquipment(id) {
  return structuredClone(byId.get(id))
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
