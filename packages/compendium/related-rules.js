// Only the already published catalog is needed here.
// Navigation is independent of a character's prerequisites and unlocks.
const guides = {
  species: 'playable-species-and-backgrounds', background: 'playable-species-and-backgrounds',
  feat: 'feats-perks-and-starting-traits', perk: 'feats-perks-and-starting-traits', trait: 'feats-perks-and-starting-traits',
  talent: 'talents-and-action-point-features', occupation: 'basic-classes-and-starting-occupations',
  mutation: 'mutations-and-psionic-progression', drawback: 'mutations-and-psionic-progression',
  'psionic-power': 'mutations-and-psionic-progression', skill: 'skills-languages-and-training',
  encounter: 'encounter-setup-and-scene-transitions', availability: 'campaign-technology-and-faction-access',
  'starting-equipment': 'starting-resources-personal-purchases-and-requisitions',
}

// The first entry in each row is the hub. Short keys identify campaign chapters.
const groups = [
  ['character-creation-at-a-glance', 'playable-species-and-backgrounds', 'basic-classes-and-starting-occupations',
    'feats-perks-and-starting-traits', 'age-physical-details-and-carrying-capacity', 'starting-packages',
    'skills-languages-and-training', 'experience-level-advancement-and-multiclassing'],
  ['experience-level-advancement-and-multiclassing', 'advanced-and-prestige-classes', 'talents-and-action-point-features',
    'downtime-training-projects-and-retraining', 'encounter-outcomes-rewards-and-aftermath'],
  ['campaign-technology-and-faction-access', 'allegiances-reputation-and-faction-standing',
    'starting-resources-personal-purchases-and-requisitions', 'progress-level-and-access'],
  ['companions-sidekicks-and-followers', 'allied-support-orders-and-communication', 'creatures-npcs-and-encounter-composition'],
  ['rules-precedence-and-encounter-exceptions', 'encounter-setup-and-scene-transitions', 'encounter-checks-retries-and-time-pressure'],
  ['attack-rolls-defense-cover-and-concealment', 'fallout.table.attack-roll-modifiers', 'fallout.table.defense-modifiers',
    'core.rule.two-weapon-penalties', 'damage-critical-hits-and-follow-up-attacks'],
  ['core.rule.two-weapon-penalties', 'core.table.two-weapon-fighting-penalties'],
  ['core.table.fast-hero-progression', 'core.class.fast-hero'],
  ['apocalypse.table.salvager', 'apocalypse.class.salvager'],
  ['fallout.rule.bestiary-rad-scorpion-squeeze', 'creatures-npcs-and-encounter-composition'],
  ['injury-recovery-and-persistent-character-effects', 'field-treatment-stabilization-and-evacuation',
    'core.talent.second-wind', 'future.trait.mutation-second-wind', 'fallout.feat.faster-healing', 'core.skill.treat-injury'],
  ['core.talent.second-wind', 'core.class.tough-hero', 'future.trait.mutation-second-wind'],
  ['core.skill.treat-injury', 'fallout.rule.shaman-level-5'],
  ['core.skill.repair', 'core.rule.techie-jury-rig', 'apocalypse.rule.salvager-jury-rig',
    'fallout.rule.knight-level-2', 'fallout.rule.scribe-level-1', 'fallout.rule.scribe-level-7'],
  ['core.feat.confident', 'core.skill.gamble', 'core.skill.intimidate'],
  ['core.feat.run', 'core.skill.jump'],
  ['core.feat.windfall', 'core.skill.profession'],
  ['visibility-special-senses-and-detection', 'core.power.darkvision', 'future.trait.mutation-darkvision'],
  ['core.power.darkvision', 'future.trait.mutation-darkvision'],
  ['core.rule.fx-psionic-manifestation', 'mutations-and-psionic-progression', 'psionic-effects-and-countermeasures'],
]

const key = id => id.includes('.') ? id : 'campaign.guide.' + id

export function relatedRules(items) {
  const records = new Map(items.map(item => [item.id, item]))
  const links = new Map(items.map(item => [item.id, new Set()]))
  const classes = items.filter(item => item.kind === 'class')
  const owners = classes.map(item => [item.id.replace('.class.', '.rule.') + '-', item.id])
    .sort(([a], [b]) => b.length - a.length)
  function connect(id, other) {
    if (id === other || !records.has(id) || !records.has(other)) return
    links.get(id).add(other)
    links.get(other).add(id)
  }

  for (const { id, kind, classRef, source, featureChoiceLists } of items) {
    connect(id, classRef)
    if (kind === 'rule') connect(id, owners.find(([prefix]) => id.startsWith(prefix))?.[1])
    if (kind === 'talent') {
      const hero = source?.section?.split(' / ')[0]
      connect(id, classes.find(c => c.name === hero && c.id.startsWith('core.class.'))?.id)
    }
    for (const choice of featureChoiceLists?.bonusFeat?.options ?? []) {
      connect(id, records.has(choice) ? choice : 'core.feat.' + choice)
    }
  }
  for (const [hub, ...neighbors] of groups) {
    for (const neighbor of neighbors) connect(key(hub), key(neighbor))
  }
  // Keep broad chapter links after direct links.
  for (const { id, kind } of items) {
    const guide = kind === 'class'
      ? (id.endsWith('-hero') ? 'basic-classes-and-starting-occupations' : 'advanced-and-prestige-classes')
      : guides[kind]
    if (guide) connect(id, 'campaign.guide.' + guide)
  }
  return new Map([...links].map(([id, ids]) => [id, [...ids].map(key => records.get(key))]))
}
