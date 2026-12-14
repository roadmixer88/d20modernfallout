import { basicClasses } from './character-creation.js'

// Keep the source catalog's structured prerequisites. Supply equivalent rules
// for the classes published with printed requirements only.
const attack = amount => ({ kind: 'attack', amount })
const skill = (amount, ...names) => ({ kind: 'skill', amount, names })
const feat = name => ({ kind: 'feats', name })
const talent = name => ({ kind: 'talents', name })
const species = name => ({ kind: 'species', name })
const sex = name => ({ kind: 'sex', name })
const firearms = feat('Personal Firearms Proficiency')
const advancedFirearms = feat('Advanced Firearms Proficiency')
const security = [attack(4), skill(3, 'Diplomacy'), skill(3, 'Gather Information'), skill(4, 'Investigate'), firearms]
const reaver = { kind: 'background', name: 'Reaver' }
const engineering = amount => skill(amount, 'Craft (electronic)', 'Craft (mechanical)')
const technology = amount => skill(amount, 'Knowledge (technology)')
const tactics = amount => skill(amount, 'Knowledge (tactics)')
const theology = amount => skill(amount, 'Knowledge (theology and philosophy)')
const crafts = skill(4, 'Craft (chemical)', 'Craft (electronic)', 'Craft (mechanical)')

const printed = {
  // D20 Modern Core Rulebook PDF pp. 176–180.
  'core.class.field-scientist': [
    skill(6, 'Craft (chemical)', 'Craft (electronic)'),
    skill(6, 'Knowledge (earth and life sciences)', 'Knowledge (physical sciences)', 'Knowledge (technology)'),
    skill(6, 'Research'),
  ],
  'core.class.techie': [skill(6, 'Computer Use'), skill(6, 'Disable Device'), engineering(6)],

  // Fallout d20 Rules PDF pp. 23–45. Require only the printed backgrounds
  // and species. A class's narrative affiliation is not an additional gate.
  'fallout.class.knight': [attack(3), tactics(3), technology(3)],
  'fallout.class.paladin': [attack(6), tactics(6), technology(4), firearms, advancedFirearms],
  'fallout.class.scribe': [skill(3, 'Computer Use'), engineering(3), skill(3, 'Disable Device'), technology(5)],
  'fallout.class.overseer': [skill(3, 'Computer Use'), skill(4, 'Diplomacy'), skill(4, 'Knowledge (civics)')],
  'fallout.class.vault-security-officer': security,
  'fallout.class.old-ass-ghoul': [species('Ghoul'), attack(2), skill(4, 'Bluff'), skill(3, 'Knowledge (history)'),
    skill(3, 'Knowledge (streetwise)'), { kind: 'specialAbilities', name: 'Fear the Reaper' }],
  'fallout.class.glowing-one': [species('Ghoul'), attack(2), feat('Rad Child')],
  'fallout.class.scourge-of-the-wastes': [species('Super Mutant'), attack(6), skill(6, 'Demolitions'),
    skill(6, 'Intimidate'), skill(6, 'Jump'), firearms, advancedFirearms],
  'fallout.class.commander': [species('Super Mutant'), attack(4), skill(6, 'Demolitions'), skill(6, 'Diplomacy'),
    skill(6, 'Intimidate'), firearms, advancedFirearms],
  'fallout.class.cult-of-tech': [reaver, skill(2, 'Bluff'), skill(3, 'Computer Use'), crafts, technology(4)],
  'fallout.class.warlord': [reaver, attack(4), skill(2, 'Intimidate'), tactics(6), technology(6), firearms],
  'fallout.class.master-tech': [reaver, skill(3, 'Computer Use'), crafts, skill(3, 'Disable Device'),
    technology(2), theology(2), feat('Educated')],
  'fallout.class.raider-ringleader': [attack(4), skill(3, 'Bluff'), skill(4, 'Intimidate'),
    skill(3, 'Knowledge (popular culture)', 'Knowledge (streetwise)'), feat('Confident')],
  'fallout.class.shaman': [attack(2), skill(4, 'Craft (pharmaceutical)'), skill(2, 'Diplomacy'),
    skill(3, 'Knowledge (earth and life sciences)'), theology(3)],
  'fallout.class.chieftain': [skill(4, 'Diplomacy'), skill(3, 'Knowledge (current events)'), skill(2, 'Knowledge (history)')],
  'fallout.class.hunter-warrior': [attack(4), skill(2, 'Hide'), skill(3, 'Move Silently'), skill(2, 'Navigate'),
    skill(2, 'Listen'), skill(2, 'Spot'), skill(3, 'Survival'), feat('Alertness'), feat('Weapon Focus')],
  'fallout.class.wanderer': [attack(3), { kind: 'totalRanks', amount: 12 }],
  'fallout.class.den-mother': [species('Deathclaw'), sex('Female'), attack(4), skill(6, 'Diplomacy'), skill(6, 'Intimidate')],
  'fallout.class.alpha-male': [species('Deathclaw'), sex('Male'), attack(4), skill(6, 'Move Silently'), skill(6, 'Spot')],
  'fallout.class.enclave-enhanced-deathclaw': [species('Deathclaw'), attack(6)],
  'fallout.class.peacekeeper': security,

  // d20 Apocalypse PDF pp. 60–63, 84–85, 95–96. APOCALYPSE-06 sets
  // Search 8 as the effective minimum via Expert Scrounger.
  'apocalypse.class.road-warrior': [attack(2), skill(4, 'Craft (mechanical)'), skill(6, 'Drive')],
  'apocalypse.class.salvager': [skill(6, 'Disable Device'), skill(6, 'Repair'), skill(8, 'Search'), feat('Expert Scrounger')],
  'apocalypse.class.lawbringer': [attack(6), skill(10, 'Gather Information'), skill(6, 'Survival'),
    feat('Weapon Focus'), feat('Track'), { kind: 'allegiance', name: 'a settlement or approved Enforcers equivalent' },
    { kind: 'localCode' }],
  'apocalypse.class.evolutionary': [attack(2), skill(6, 'Concentration'), { kind: 'mutationCount' }, { kind: 'mutationCost' }],

  // D20 Future PDF pp. 17–21, 30–35.
  'future.class.ambassador': [skill(6, 'Diplomacy'), skill(6, 'Knowledge (civics)'), theology(6),
    talent('Charm'), talent('Favor'), { kind: 'allegiance', name: 'the represented government or faction' }],
  'future.class.dreadnought': [skill(6, 'Intimidate'), feat('Improved Damage Threshold'),
    { kind: 'talentCount', amount: 2, name: 'Tough Hero talents',
      names: basicClasses.find(item => item.name === 'Tough').advancement.talents.map(t => t.name) }],
  'future.class.swindler': [skill(6, 'Bluff'), skill(4, 'Disguise'), skill(6, 'Gamble'),
    { kind: 'talentCount', amount: 2, name: 'of Charm, Coordinate and Fast-Talk', names: ['Charm', 'Coordinate', 'Fast-Talk'] }],
  'future.class.technosavant': [skill(6, 'Computer Use'), engineering(6), skill(6, 'Disable Device'), technology(6)],
  'future.class.tracer': [attack(2), skill(6, 'Investigate'), skill(6, 'Knowledge (behavioral sciences)', 'Knowledge (streetwise)'),
    skill(6, 'Survival'), feat('Track')],
}

function title(key) {
  return key.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase())
    .replace(/\b(And|Of)\b/g, word => word.toLowerCase())
}

function skillName(ref) {
  const [, base, specialty] = ref.split('.')
  return title(base) + (specialty === 'ranks' ? '' : ' (' + specialty.replaceAll('-', ' ') + ')')
}

// Core PDF pp. 165–188, Past pp. 35–36, Future pp. 21–27. Translate
// only the expressions used by published classes. Unknown rules fail closed.
function requirement({ op, args }) {
  const [target, amount] = args
  if (op === 'gte') {
    if (target.ref === 'attack.base') return attack(amount)
    if (target.ref === 'skill.perform.highest-specialty-ranks') return { kind: 'perform', amount }
    if (target.ref.startsWith('skill.') && target.ref.endsWith('.ranks')) return skill(amount, skillName(target.ref))
  }
  if (op === 'has' && target.ref === 'character.feats') return feat(title(amount))
  if (op === 'has' && target.ref === 'character.talents') return talent(title(amount))
  // Ruins Explorer requires any one of three Knowledge specialties.
  if (op === 'not' && target.op === 'all' && target.args.every(item =>
    item.op === 'lt' && item.args[0].ref.startsWith('skill.') && item.args[1] === target.args[0].args[1])) {
    return skill(target.args[0].args[1], ...target.args.map(item => skillName(item.args[0].ref)))
  }
  return { kind: 'unknown' }
}

export function classRequirements(hero) {
  if (Object.hasOwn(printed, hero.id)) return printed[hero.id]
  if (hero.prerequisites?.op === 'all') return hero.prerequisites.args.map(requirement)
  return [{ kind: 'unknown' }]
}
