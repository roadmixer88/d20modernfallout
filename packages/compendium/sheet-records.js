// skills.js derives training, armor penalties and citations from these fields.
// The language table supplies the individual examples used in character creation.
const skillInput = {
  readers: ['skills.js'],
  include: record => record.kind === 'skill' || record.id === 'core.table.language-groups',
  project(record) {
    if (record.kind !== 'skill') return record
    const { id, kind, name, source, trainedOnly, untrainedException, armorPenalty, effects } = record
    return { id, kind, name, source, trainedOnly, untrainedException, armorPenalty, effects }
  },
}

// Only these compendium readers can use partial bundles. The catalog and
// manual need the entire source, including reference-only records.
export const sheetInputs = {
  'core-skills-part-1.json': skillInput,
  'core-skills-part-2.json': skillInput,
  'core-skills-part-3.json': skillInput,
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
  const { include, project } = sheetInputs[fileName]
  const records = bundle.records.filter(include)
  return { sourcePdf: bundle.sourcePdf, records: project ? records.map(project) : records }
}
