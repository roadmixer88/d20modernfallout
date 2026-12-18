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

// Equipment selection and Weapon Focus use the complete weapon tables,
// including sizes and proficiencies, but no other records from these files.
const weaponReaders = ['starting-equipment.js', 'setting-profiles.js', '../rules/starting-feats.js', '../rules/advanced-focus.js']

// Only these readers can use partial bundles. The catalog and
// manual need the entire source, including reference-only records.
export const sheetInputs = {
  'converted/future-player-gear-pl7-8.json': {
    readers: ['pl7-firearms.js', 'gravity-weapons.js', 'future-grenades.js', 'future-ammunition.js'],
    include: record => /^future\.table\.table-3-1[1234]-/.test(record.id),
    project: ({ id, rows }) => ({ id, rows }),
  },
  // Offline starting weapons and inventory armor use these eight tables.
  // Catalog generation continues to read the full equipment book.
  'converted/fallout-player-equipment.json': {
    readers: ['inventory-profiles.js', 'starting-equipment.js'],
    include: record => /^fallout\.table\.(approved-campaign-longarms|5-(1|2|5|6|17|18|19))$/.test(record.id),
  },
  'core-pilot.json': {
    readers: ['character-creation.js', 'setting-options.js'],
    include: record => ['class', 'occupation', 'feat', 'talent'].includes(record.kind),
  },
  'converted/core-character-generation.json': {
    readers: ['advancement.js'],
    include: record => record.id === 'core.table.experience-and-level-dependent-benefits',
  },
  'converted/core-equipment-part-2.json': {
    readers: weaponReaders,
    include: record => record.id === 'core.table.ranged-weapons',
  },
  'converted/core-equipment-part-3.json': {
    readers: weaponReaders,
    include: record => record.id === 'core.table.melee-weapons',
  },
  'converted/core-skills-part-1.json': skillInput,
  'converted/core-skills-part-2.json': skillInput,
  'converted/core-skills-part-3.json': skillInput,
  'converted/fallout-player-perks-classes.json': {
    readers: ['character-creation.js', 'skills.js'],
    include: record => record.kind === 'feat' || record.kind === 'talent' || record.id === 'fallout.skill.barter',
  },
  'converted/past-player-equipment-travel.json': {
    readers: ['starting-equipment.js'],
    include: record => record.id === 'past.table.table-2-10-melee-weapons',
  },
}

export function sheetRecords(fileName, bundle) {
  const { include, project } = sheetInputs[fileName]
  const records = bundle.records.filter(include)
  return { sourcePdf: bundle.sourcePdf, records: project ? records.map(project) : records }
}
