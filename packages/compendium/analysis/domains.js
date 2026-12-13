// One primary browsing subject per record. Detailed effects and relationships
// can put the same record in other groups without changing this classification.
const kinds = {
  class: 'classes/class-progression', talent: 'character-options/talents',
  feat: 'character-options/feats', perk: 'character-options/perks',
  occupation: 'character-creation/occupations', background: 'character-creation/backgrounds',
  species: 'character-creation/species', trait: 'character-options/traits',
  mutation: 'character-options/mutations', drawback: 'character-options/drawbacks',
  skill: 'skills/skill-checks', condition: 'health/conditions',
  spell: 'special-abilities/spells', power: 'special-abilities/psionics',
  'psionic-power': 'special-abilities/psionics', armor: 'equipment/armor',
  drug: 'health/chems', chem: 'health/chems', 'crafting-recipe': 'skills/crafting',
  availability: 'campaign/equipment-access', 'starting-equipment': 'character-creation/starting-equipment',
  'character-creation': 'character-creation/creation-procedure', setting: 'campaign/setting-rules',
}

// Ordered patterns operate on the name and section, never the entire body.
const subjects = [
  [/bonus feats?\b/, 'advancement/bonus-feats'],
  [/modifier types|stacking/, 'core-mechanics/stacking'],
  [/take (10|20)|ability check/, 'core-mechanics/checks'],
  [/saving throw/, 'statistics/saving-throws'],
  [/trait selection/, 'character-options/traits'],
  [/class availability|advanced class|prestige class/, 'classes/class-requirements'],
  [/addiction|withdrawal symptoms/, 'health/chems'],
  [/action point/, 'statistics/action-points'],
  [/experience point|level advancement|multiclass/, 'advancement/level-progression'],
  [/occupation/, 'character-creation/occupations'],
  [/allegiance|reputation/, 'statistics/reputation'],
  [/healing|hit points|injury|stabiliz|field treatment|recovery/, 'health/injury-and-recovery'],
  [/poison|radiation|disease|starvation|exposure|suffocation|drowning/, 'health/hazards'],
  [/carrying|encumbrance|lifting and dragging/, 'exploration/carrying-capacity'],
  [/creatures|animal companions|sidekicks|followers/, 'creatures/encounters'],
  [/psionic/, 'special-abilities/psionics'],
  [/mutations?\b/, 'character-options/mutations'],
  [/\bfeats?\b/, 'character-options/feats'],
  [/\bskills?\b|languages|retraining/, 'skills/training'],
  [/purchase|requisition|wealth|barter|trade goods/, 'equipment/economy'],
  [/spacecraft|starship/, 'technology/starships'],
  [/mecha\b/, 'technology/mecha'],
  [/vehicles?|chases|collisions/, 'technology/vehicles'],
  [/terrain|travel|scouting|ruins|road conditions|highway|sailing|road realities/, 'exploration/travel'],
  [/\bcover\b|attack roll|defense|concealment/, 'combat/attack-and-defense'],
  [/damage|critical hits/, 'combat/damage'],
  [/initiative|readied actions|turns/, 'combat/action-order'],
  [/maneuvers|grappling|mounted/, 'combat/maneuvers'],
  [/visibility|special senses|detection/, 'exploration/senses'],
  [/\barmor\b/, 'equipment/armor'],
  [/weapon|ammunition|firearms/, 'equipment/armaments'],
  [/checks|retries/, 'core-mechanics/checks'],
]

// Section defaults handle prose and tables whose titles have no mechanical cue.
const sections = [
  [/ability-foundations/, 'statistics/ability-scores'],
  [/advancement-multiclass/, 'advancement/level-progression'],
  [/character-generation|character-creation/, 'character-creation/creation-procedure'],
  [/vital-statistics/, 'statistics/physical-details'],
  [/class-tables|classes-part|basic-class|perks-classes|techie/, 'classes/class-features'],
  [/skills?-|web-enhancement-craft/, 'skills/skill-checks'],
  [/feats-/, 'character-options/feats'],
  [/vehicle-combat|maneuvers-vehicle/, 'combat/vehicle-combat'],
  [/combat|special-attacks/, 'combat/combat-procedures'],
  [/equipment-purchasing|ruins-trade/, 'equipment/economy'],
  [/friends-and-foes|bestiary/, 'creatures/creature-abilities'],
  [/hazards|environments|radiation/, 'health/environmental-hazards'],
  [/drugs/, 'health/chems'],
  [/armor/, 'equipment/armor'],
  [/equipment|gear|page-016|future-tech-player-opening/, 'equipment/gear'],
  [/fx-/, 'special-abilities/magic-and-psionics'],
  [/progress-levels/, 'technology/progress-levels'],
  [/mutations/, 'character-options/mutations'],
  [/xenobiology/, 'creatures/xenobiology'],
  [/traveler-science/, 'exploration/space-travel'],
  [/player-systems/, 'technology/infrastructure'],
  [/player-opening/, 'skills/skill-checks'],
  [/player-characters/, 'skills/skill-checks'],
  [/campaign|plague-world|atomic-sunrise|player-options|player-pulp|shadow-options|age-options/, 'campaign/setting-options'],
  [/sheet-reference/, 'character-creation/sheet-reference'],
]

const systems = [
  [/starship/, 'technology/starships'], [/mecha/, 'technology/mecha'],
  [/robotics/, 'technology/robotics'], [/cybernetics/, 'technology/cybernetics'],
  [/scientific-engineering/, 'technology/scientific-engineering'],
  [/player-vehicles/, 'technology/vehicles'], [/fx-items/, 'special-abilities/magic-items'],
]

function domain(path, basis) {
  const [topic, subject] = path.split('/')
  return { topic, subject, basis }
}

export function classify(record, file) {
  const { id, name, kind, source } = record
  const section = file.split('/').pop().replace(/\.json$/, '')
  const title = (name + ' ' + (source?.section ?? '')).toLowerCase()
  if (kind === 'trait') {
    if (id.includes('.trait.species-')) return domain(kinds.species, 'id')
    if (id.includes('.trait.background-')) return domain(kinds.background, 'id')
    if (record.mutationType === 'drawback') return domain(kinds.drawback, 'mutation')
    if (record.mutationType || /mutations/.test(section)) return domain(kinds.mutation, 'mutation')
    if (/friends-and-foes|xenobiology/.test(section)) return domain('creatures/creature-traits', 'section')
  }
  if (kind === 'feat' && id.startsWith('fallout.')) return domain(kinds.perk, 'id')
  if (kinds[kind]) return domain(kinds[kind], 'kind')
  if (id.includes('.rule.bestiary-')) return domain('creatures/creature-abilities', 'id')
  if (id.startsWith('core.rule.fx-psionic-')) return domain('special-abilities/psionics', 'id')
  if (kind === 'rule' && /bonus feats?\b/.test(title)) return domain('advancement/bonus-feats', 'title')
  if (/qualifying for an advanced class/.test(title)) return domain('classes/class-requirements', 'title')
  if (record.classRef || record.classId || record.eligibility === 'class-feature' ||
      (kind === 'rule' && section === 'core-player-campaign-options' && !id.endsWith('-player-options')) ||
      (kind === 'rule' && /classes-part|perks-classes|techie|player-(age-options|shadow-options)/.test(section)) ||
      /\.rule\.(road-warrior|salvager|lawbringer|evolutionary|explorer|gangster|flying-ace|scientist|mecha-jockey)-/.test(id)) {
    return domain('classes/class-features', 'class-context')
  }
  if (record.modificationType) return domain('equipment/modifications', 'modification-type')
  for (const [match, path] of systems) if (match.test(section)) return domain(path, 'section')
  if (kind === 'vehicle') return domain('technology/vehicles', 'kind')
  if (file === 'campaign/equipment') return domain('equipment/' + kind, 'kind')
  if (record.component?.damageType) return domain('equipment/armaments', 'component')
  for (const [match, path] of subjects) if (match.test(title)) return domain(path, 'title')
  if (kind === 'equipment') return domain('equipment/gear', 'kind')
  if (kind === 'encounter') return domain('campaign/encounter-procedures', 'kind')
  if (kind === 'character-options') return domain('character-options/campaign-options', 'kind')
  for (const [match, path] of sections) if (match.test(section)) return domain(path, 'section')
  return domain('core-mechanics/general-procedures', 'fallback')
}
