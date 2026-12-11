import drugs from '../../rules/converted/drugs.json' with { type: 'json' }
import equipment from '../../rules/converted/fallout-player-equipment.json' with { type: 'json' }

const longarms = equipment.records.find(record => record.id === 'fallout.table.approved-campaign-longarms')
const drugRecords = new Map(drugs.records.map(record => [record.id, record]))
const publishedChemIds = [
  'drugs.drug.chamelion',
  'drugs.drug.med-x',
  'drugs.drug.berry-mentats',
  'drugs.drug.fixer',
  'drugs.drug.addictol',
]

function publishChem(id) {
  const record = drugRecords.get(id)
  const recipe = drugRecords.get(record.recipeId)
  return {
    id,
    name: record.name,
    kind: 'chem',
    stockUnit: 'finished-dose',
    progressLevel: record.progressLevel,
    stockSources: record.stockSources,
    effect: record.effectText,
    durationMinutes: record.activeDurationMinutes,
    addictionChancePercent: record.addictionChancePercent,
    reuseIntervalHours: record.reuseIntervalHours,
    withdrawal: record.withdrawalText,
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
  ...publishedChemIds.map(publishChem),
]
const byId = new Map(catalog.map(item => [item.id, item]))

export function listCampaignEquipment() {
  return structuredClone(catalog)
}

export function findCampaignEquipment(id) {
  return structuredClone(byId.get(id))
}
