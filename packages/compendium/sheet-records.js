// Only these compendium readers can use partial bundles. The catalog and
// manual need the entire source, including reference-only records.
export const sheetInputs = {
  'fallout-player-perks-classes.json': {
    readers: ['character-creation.js', 'skills.js'],
    include: record => record.kind === 'feat' || record.kind === 'talent' || record.id === 'fallout.skill.barter',
  },
  'past-player-equipment-travel.json': {
    readers: ['starting-equipment.js'],
    include: record => record.id === 'past.table.table-2-10-melee-weapons',
  },
}

export function sheetRecords(fileName, bundle) {
  const { include } = sheetInputs[fileName]
  return { sourcePdf: bundle.sourcePdf, records: bundle.records.filter(include) }
}
