import { basicClasses, startingSpecies, startingBackgrounds, startingTraits, startingFeats, startingOccupations } from './character-creation.js'
import pilot from '../../rules/core-pilot.json' with { type: 'json' }
import heroes from '../../rules/converted/core-basic-class-features.json' with { type: 'json' }
import fallout from '../../rules/converted/fallout-player-perks-classes.json' with { type: 'json' }
import core1 from '../../rules/converted/core-advanced-classes-part-1.json' with { type: 'json' }
import core2 from '../../rules/converted/core-advanced-classes-part-2.json' with { type: 'json' }
import core3 from '../../rules/converted/core-advanced-classes-part-3.json' with { type: 'json' }
import core4 from '../../rules/converted/core-advanced-classes-part-4.json' with { type: 'json' }
import techie from '../../rules/converted/core-techie.json' with { type: 'json' }
import future1 from '../../rules/converted/future-player-classes-part-1.json' with { type: 'json' }
import future2 from '../../rules/converted/future-player-classes-part-2.json' with { type: 'json' }
import apocalypse from '../../rules/converted/apocalypse-player-characters.json' with { type: 'json' }
import sunrise from '../../rules/converted/apocalypse-player-atomic-sunrise.json' with { type: 'json' }
import plague from '../../rules/converted/apocalypse-player-plague-world.json' with { type: 'json' }
import mutations from '../../rules/converted/apocalypse-player-hazards-mutations.json' with { type: 'json' }
import futureMutations from '../../rules/converted/future-player-mutations.json' with { type: 'json' }
import powers from '../../rules/converted/core-player-fx-powers.json' with { type: 'json' }
import fx from '../../rules/converted/core-player-fx-procedures.json' with { type: 'json' }
import past from '../../rules/converted/past-player-options.json' with { type: 'json' }
import skills from '../../rules/converted/core-skill-table.json' with { type: 'json' }
import skills1 from '../../rules/converted/core-skills-part-1.json' with { type: 'json' }
import skills2 from '../../rules/converted/core-skills-part-2.json' with { type: 'json' }
import skills3 from '../../rules/converted/core-skills-part-3.json' with { type: 'json' }

// Eligibility follows docs/fallout-ruleset.md, Character options. Publish only
// display data. The conversions also contain pre-adjudication mechanical effects.
function entry(record, kind, eligibility, description, notes = [], rulings = []) {
  const { id, name, source, sourcePdf } = record
  return { id, name, kind, eligibility, description, notes, rulings, source: { file: sourcePdf, ...source } }
}

function rows(kind, ...books) {
  return books.flatMap(({ sourcePdf, records }) => records.filter(record => record.kind === kind)
    .map(record => ({ ...record, sourcePdf })))
}

function label(id) {
  if (id === 'read-write-language' || id === 'read-write-language.*') return 'Read/Write Language'
  const [family, specialty] = id.split('.')
  if (specialty && specialty !== '*') return label(family) + ' (' + specialty.replaceAll('-', ' ') + ')'
  return id.replace(/\.\*$/, '').replaceAll('-', ' ').replaceAll('.', ' ').replace(/\b\w/g, c => c.toUpperCase())
}

const origins = {
  Human: 'Choose Paramilitary, Outsider, Vault Dweller, Reaver, Beastlord or Tribal. Use the starting package and local stock for that background.',
  Ghoul: 'Str −2, Dex −2, Int +2, Wis +2. Gain Toughness, immunity to mild through moderate radiation, +10 Fortitude against radiation and +5 against electrical damage. Knowledge (arcane lore) is barred.',
  Deathclaw: 'Large, level adjustment +3. Str +4, Dex +3, Con +2, Int −3, Cha −3. Gain Toughness and two eligible starting feat choices. Use a d10 Hit Die, +3 natural Defense and +3 Fortitude against radiation. Fire deals an extra 1d6 damage. No occupations or weapons. Start without literacy.',
  'Super Mutant': 'Large, level adjustment +2. Str +3, Dex −2, Con +2, Cha −2. Gain +2 Fortitude against radiation or poison. Roll d100 for Intelligence. On 1–10 replace it with 1d6, on 11–20 subtract 1d4, on 21–85 subtract 2 and on 86–100 add 1d4.',
  Paramilitary: 'Gain Personal Firearms Proficiency. Use the approved local or faction stock for starting gear.',
  Outsider: 'Gain 3 Survival ranks.',
  'Vault Dweller': 'Gain 3 Computer Use ranks.',
  Reaver: 'Gain 3 ranks in one Intelligence skill. Handle Animal is always cross-class. Halve the Animal Affinity bonus.',
  Beastlord: 'Gain 3 Handle Animal ranks. Companions can have up to twice your level in total Hit Dice. Teach three tricks per point of companion Intelligence. Double the Animal Affinity bonus.',
  Tribal: 'Gain 3 Survival ranks in place of the Beastlord grant. You know your home terrain and do not get lost there. No animal companion.',
}

function origin(record) {
  const background = Boolean(record.species)
  const creation = record.creation ?? startingBackgrounds.find(x => x.id === record.inherits)?.creation
  const restrictions = {
    requiredOccupations: 'Eligible occupations', barredOccupations: 'Barred occupations',
    firstLevelBarredSkills: 'Starting skill exclusions', firstLevelBarredFeats: 'Starting feat exclusions',
    permanentlyBarredSkills: 'Permanent skill exclusions', permanentlyBarredFeats: 'Permanent feat exclusions',
  }
  const notes = Object.entries(restrictions).filter(([key]) => creation?.[key]?.length)
    .map(([key, title]) => title + ' · ' + creation[key].map(label).join(', '))
  if (creation?.alwaysCrossClass) notes.push('Always cross-class · ' + creation.alwaysCrossClass + '.')
  if (record.size === 'large') notes.push('Space 10 × 10 feet, reach 10 feet. Attack −1, Defense −1, grapple +4, Hide −4.')
  if (record.naturalAttacks) notes.push('Natural attacks · ' + record.naturalAttacks
    .map(x => x.form + ' ' + x.damage + ' (threat ' + x.threatRange.join('–') + ')').join(', '))
  const rulings = { Tribal: ['FALLOUT-12'], Ghoul: ['FALLOUT-12'], Deathclaw: ['FALLOUT-13'], 'Super Mutant': ['FALLOUT-09', 'FALLOUT-11'] }
  return entry(record, background ? 'background' : 'species', background ? 'human-only' : 'character-creation',
    origins[record.name], notes, rulings[record.name])
}

// Campaign decisions replace ambiguous printed text, including the early trait
// bundle whose descriptions are recorded only as effects.
const corrections = {
  Bruiser: ['FALLOUT-03', 'Gain +1 Strength in combat. Act after all other combatants. Resolve order among Bruisers by initiative result, then initiative modifier, then reroll ties.'],
  Finesse: ['FALLOUT-04', 'Extend the threat range by one natural result after other modifiers. On confirmation, roll twice the critical damage dice and keep the lowest half. Multiply flat modifiers and apply single-roll extra dice normally.'],
  'Heavy Handed': ['FALLOUT-04', 'Gain +2 melee damage. Confirm a critical twice with the same modifiers. If either roll fails, deal normal damage including the +2.'],
  Jinxed: ['FALLOUT-05', 'You and everyone within 30 feet automatically fail attacks, confirmations and skill checks on a natural 1 or 2. Apply ordinary failure consequences.'],
  'Chemical Reliant': ['FALLOUT-06', 'Double addiction chance up to 100%. Halve timed adverse effects including fixed withdrawal. Round whole rounds down to at least one. Leave beneficial and immediate effects and recovery-based end conditions unchanged.'],
  'Glowing One': ['FALLOUT-07', 'Ghoul only. Gain +2 against radiation. Others within 10 feet count time near you toward their normal 24-hour mild radiation exposure tally.'],
  'Vat Skin': ['FALLOUT-07', 'Super Mutant only. Gain +5 Defense and −2 Charisma. Each other creature starting its turn within 30 feet makes a DC 10 Constitution check or takes −2 on all rolls until its next turn.'],
  Rabid: ['FALLOUT-08', 'Deathclaw only. Each kill can grant another attack at your highest modifier against a foe already in reach. Choose only one bonus attack from Rabid, Cleave or Great Cleave per hit. Chemicals including chemical healing have no effect.'],
  'Fast Metabolism': [null, 'Multiply natural healing by 1.5. Take −4 on Constitution saves against poison and radiation.'],
  Kamikaze: [null, '+2 initiative and −2 Defense.'],
  'Small Frame': [null, '+1 Dexterity. Reduce carrying capacity by 20%.'],
  Flexible: ['FALLOUT-25', 'Stand and move up to 10 feet as one move action, subject to speed and attacks of opportunity.'],
  'Hit the Deck': ['FALLOUT-25', 'On a successful Reflex save that normally halves area damage, take one-quarter damage instead, rounded down.'],
  'Way of the Fruit': ['FALLOUT-26', 'Eat an entire fruit and roll 1d12 once. Apply the corresponding result.'],
  Bonsai: ['FALLOUT-36'],
  'Armor Proficiency (powered)': ['FALLOUT-35'],
  'Aircraft Operation': ['PAST-03', 'Requires 4 Pilot ranks. Choose heavy aircraft, helicopters or jet fighters to remove the −4 penalty on Pilot checks and aircraft attacks for that category. Repeat for another eligible category. Spacecraft remain reference only.'],
  'Weapon Focus': [null, 'Requires base attack bonus +1 and proficiency with the chosen weapon. Gain +1 on attack rolls with that type. Repeat for a different type.'],
  Cleave: ['CORE-11'], Confident: ['CORE-12'], 'Far Shot': ['CORE-14'], Run: ['CORE-14'], 'Dead Aim': ['CORE-17'],
  'Second Wind': ['CORE-04', 'Spend 1 action point to restore up to your Constitution modifier in HP, capped at normal maximum HP. Partial healing is allowed.'],
}

const choiceNames = new Map([...startingFeats, ...rows('talent', pilot, heroes)].map(r => [r.id, r.name]))

// Core feats and talent trees encode alternatives as "not all absent".
function requirement({ op, args }) {
  if (op === 'all') return args.map(requirement).join(', ')
  if (op === 'not' && args[0].op === 'all' && args[0].args.every(term => term.op === 'not')) {
    return 'one of (' + args[0].args.map(term => requirement(term.args[0])).join(' or ') + ')'
  }
  if (op === 'has') return choiceNames.get(args[1]) ?? label(args[1].split('.').at(-1))
  if (op === 'gte') {
    const [target, value] = args
    if (target.ref === 'attack.base') return 'base attack bonus +' + value
    if (target.ref.startsWith('ability.')) return label(target.ref.split('.')[1]) + ' ' + value
    if (target.ref.startsWith('skill.')) return label(target.ref.split('.')[1]) + ' ' + value + ' ranks'
  }
}

function choice(record) {
  const [ruling, replacement] = corrections[record.name] ?? []
  const trait = record.kind === 'trait'
  const notes = []
  if (record.printedPrerequisites && record.printedPrerequisites !== '—') notes.push('Requires ' + record.printedPrerequisites + '.')
  if (trait) notes.push('Choose up to two starting traits at character creation.')
  if (record.id.startsWith('core.') && record.prerequisites?.op && !record.rulesText?.startsWith('Requires')
    && !['Weapon Focus', 'Weapon Finesse'].includes(record.name)) notes.push('Requires ' + requirement(record.prerequisites) + '.')
  if (record.name === 'Heroic Surge') notes.push('Daily uses by level · 1–4 once, 5–8 twice, 9–12 three times, 13–16 four times, 17–20 five times.')
  if (record.name === 'Way of the Fruit') {
    const table = fallout.records.find(x => x.id === 'fallout.table.way-of-the-fruit-outcomes')
    notes.push(...table.rows.map(row => row.roll + ' · ' + row.effect))
  }
  return entry(record, trait ? 'trait' : record.id.startsWith('fallout.') ? 'perk' : 'feat',
    trait ? 'character-creation' : 'selectable', replacement ?? record.rulesText ?? record.description, notes, ruling ? [ruling] : [])
}

function occupation(record) {
  const notes = ['Choose ' + record.skillCount + ' permanent class skills from ' + record.skills.join(', ') + '.']
  if (record.featCount) notes.push('Choose ' + record.featCount + ' eligible bonus feat from ' + record.feats.join(', ') + '.')
  notes.push('Wealth +' + record.wealth + ' · Reputation +' + record.reputation + '.')
  const book = record.sourcePdf.includes('Future') ? 'future' : 'core'
  return entry({ ...record, id: book + '.occupation.' + record.id }, 'occupation', 'character-creation',
    record.prerequisite + '. Choose only if your species and background permit all required choices.', notes)
}

const base = rows('class', pilot, heroes)
const talentOwners = new Map(base.flatMap(hero => hero.featureChoiceLists.talent.options.map(id => [id, hero.name])))
const classNames = new Map([...base, ...rows('class', fallout)].map(record => [record.id, record.name]))

function talent(record) {
  const [ruling, correction] = corrections[record.name] ?? []
  const owner = classNames.get(record.classRef) ?? talentOwners.get(record.id)
  const notes = [owner + ' talent. Later tiers require the preceding talents in the tree.']
  if (record.name.startsWith('Hellfire')) notes.push('Requires membership in a qualifying religion or organization.')
  if (record.requiresTalent) {
    const previous = fallout.records.find(x => x.id === record.requiresTalent)
    const first = fallout.records.find(x => x.id === previous.requiresTalent) ?? previous
    notes.push('Requires ' + previous.name + '. First tier · ' + first.description)
  }
  if (record.name === 'Plan') notes.push('Check result · 9 or less gives no bonus, 10–14 gives +1, 15–24 gives +2 and 25 or more gives +3.')
  if (record.prerequisites?.op && record.id.startsWith('core.') && record.name !== 'Linguist') {
    notes.push('Requires ' + requirement(record.prerequisites) + '.')
  }
  const tier = record.name.startsWith('Advanced') ? 3 : record.name.startsWith('Improved') ? 2 : 1
  let description = correction ?? record.description
  if (record.name.endsWith('Extreme Effort')) description = 'Declare a full-round action before a Strength or Strength-based skill check for +' + (2 * tier) + ' total.'
  if (record.name.endsWith('Ignore Hardness')) description = 'Ignore ' + tier + ' hardness when making a melee attack to break an object.'
  if (record.name.endsWith('Melee Smash')) description = 'Gain +' + tier + ' total melee damage.'
  return entry(record, 'talent', 'class-feature', description, notes, ruling ? [ruling] : [])
}

const featureDecisions = {
  'fallout.rule.scribe-level-2': ['FALLOUT-27', 'Choose one upgrade for an existing item. Use the table time, original value fraction and Craft DC. The GM selects the specialty. Success grants the upgrade with its drawbacks. Only one upgrade applies at a time. Range upgrades require a range increment.'],
  'fallout.rule.vault-security-officer-level-5': ['FALLOUT-28', 'Gain Weapon Focus again for a different eligible choice.'],
  'fallout.rule.glowing-one-level-4': ['FALLOUT-29', 'Ignore Radiation now prevents severe radiation damage too. Track exposure and buildup normally.'],
  'fallout.rule.master-tech-level-8': ['FALLOUT-30', 'Creation unlocks at level 8 with a 2,000 value limit, rising to 5,000 at level 10. A relevant tool kit increases the limit by 25%.'],
  'fallout.rule.hunter-warrior-level-5': [null, 'Set a single-target snare or a damage trap dealing 1d6.'],
  'fallout.rule.hunter-warrior-level-8': ['FALLOUT-33', 'Single-target damage traps deal 3d6. Group damage traps deal 1d6 per creature.'],
}

function feature(record) {
  const [ruling, description] = featureDecisions[record.id] ?? []
  const notes = record.options && typeof record.options === 'string' ? ['Eligible choices · ' + record.options] : []
  if (record.id === 'fallout.rule.scribe-level-2') {
    const table = fallout.records.find(x => x.id === 'fallout.table.scribe-modify-item')
    notes.push(...table.rows.map(row => [row.category, row.improvement, row.valueFraction + ' value', row.hours + ' h', 'DC ' + row.craftDC].join(' · ')), ...table.notes)
  }
  const name = record.name + ' · ' + classNames.get(record.classRef) + ' level ' + record.classLevel
  return entry({ ...record, name }, 'rule', 'class-feature', description ?? record.description, notes, ruling ? [ruling] : [])
}

const classDecisions = {
  Engineer: ['FUTURE-09'],
  'Strong Hero': ['CORE-01'], 'Fast Hero': ['CORE-02'], 'Dedicated Hero': ['CORE-03'],
  'Martial Artist': ['CORE-25', 'At level 10, spend 1 action point after an unarmed hit to apply Improved Iron Fist damage to it and all later hits this round, armed or unarmed.'],
  Investigator: ['CORE-26', 'Nonlethal Force removes the penalty only on melee attacks, including improvised melee attacks. Disable Device normally uses Intelligence.'],
  Negotiator: ['CORE-27', 'At level 10, Talk Down reaches opponents within 30 feet of you or your voice relay. They must hear and understand and receive the normal Will save.'],
  Lawbringer: ['APOCALYPSE-02', 'Community Support grants goods worth 10 TU at level 1 and 5 × the new class level in TU at later levels.'],
  Evolutionary: ['APOCALYPSE-03', 'Requires mutation options enabled. At level 10 gain Development and 4 MP from Additional Mutation.'],
  'Road Warrior': ['APOCALYPSE-05'], Salvager: ['APOCALYPSE-06', 'Expert Scrounger requires 8 Search ranks, the effective entry minimum.'],
  Swindler: ['FUTURE-19', 'Fortune’s Favor suspends the Dodge feat bonus for its full duration. Other dodge bonuses still apply.'],
}

const specialEntry = {
  Ambassador: 'Diplomacy, Knowledge (civics) and Knowledge (theology and philosophy) 6 ranks each, Charm, Favor and primary allegiance representing a government or faction.',
  Dreadnought: 'Intimidate 6 ranks, Improved Damage Threshold and two Tough Hero talents.',
  Swindler: 'Bluff 6, Disguise 4, Gamble 6 ranks and two of Charm, Coordinate and Fast Talk.',
  Technosavant: 'Computer Use, Craft (electronic or mechanical), Disable Device and Knowledge (technology) 6 ranks each.',
  Tracer: 'BAB +2, Investigate 6, Knowledge (behavioral sciences or streetwise) 6, Survival 6 ranks and Track.',
  Techie: 'Computer Use, Disable Device and Craft (electronic or mechanical) 6 ranks each.',
  'Field Scientist': 'Craft (chemical or electronic), Knowledge (earth and life sciences, physical sciences or technology) and Research 6 ranks each.',
}

const advancedBooks = [core1, core2, core3, core4, techie, fallout, apocalypse, sunrise, plague]
const featNames = new Map(startingFeats.map(x => [x.id.split('.').at(-1), x.name]))
const supportedClassFeats = new Set(['action-boost', 'nerve-pinch', 'oathbound', 'craft-cybernetics', 'cybernetic-surgery',
  'cybertaker', 'mastercrafter', 'salvage', 'ultra-immune-system'])
const eligibleFuture = new Set(['Ambassador', 'Dreadnought', 'Engineer', 'Field Officer', 'Swindler', 'Technosavant', 'Tracer'])
const classes = [...base, ...rows('class', ...advancedBooks), ...rows('class', future1, future2).filter(x => eligibleFuture.has(x.name))]
const classTables = new Map(rows('table', ...advancedBooks).map(x => [x.id, x.rows]))

function classEntry(record, existing) {
  const name = record.id === 'core.class.techie' ? 'Techie' : record.name
  const hero = basicClasses.find(x => x.id === record.id)
  const [ruling, clarification] = classDecisions[name] ?? []
  const requirements = record.printedPrerequisites ?? specialEntry[name] ?? (record.id.startsWith('apocalypse.') ? record.notes[0] : '')
  const table = classTables.get(record.sourceTable ?? record.id.replace('.class.', '.table.') + '-progression')
  const notes = []
  if (requirements) notes.push('Entry requirements · ' + requirements)
  if (clarification) notes.push(clarification)
  if (name === 'Peacekeeper') notes.push('Use Vault Security Officer features for residents of the protected town.')
  const classSkills = record.classSkills.filter(x => x !== 'knowledge.arcane-lore')
  notes.push('Class skills · ' + classSkills.map(label).join(', '))
  if (record.bonusFeatOptions) notes.push('Bonus feat options subject to prerequisites and campaign access · ' + record.bonusFeatOptions)
  const bonus = record.featureChoiceLists?.bonusFeat ?? record.featureChoiceLists?.['bonus-feat']
  const options = bonus?.options ?? record.bonusFeats?.choices?.map(choice => choice.featKey)
  if (options) {
    const choices = options.map(x => x.split('.').at(-1))
      .filter(x => featNames.has(x) || supportedClassFeats.has(x))
      .map(x => featNames.get(x) ?? label(x))
    if (choices.length) notes.push('Eligible bonus feats subject to prerequisites · ' + choices.join(', '))
  }
  const skillBase = hero?.skillPoints ?? record.baseSkillPoints
    ?? record.onGainLevel?.find(effect => effect.target === 'skill-points.available')?.value.args?.[1]?.args?.[0]
  const description = (hero ? 'Basic class' : 'Advanced class') + ' · Hit Die ' + record.hitDie
    + (Number.isInteger(skillBase) ? ' · Base skill points ' + skillBase : '')
  const eligibility = name === 'Evolutionary' ? 'mutation-enabled' : name === 'Lawbringer' ? 'faction-required' : 'selectable'
  const rulings = ruling ? [ruling] : []
  if (name === 'Salvager') rulings.push('APOCALYPSE-04')
  const progression = structuredClone(record.progression)
  for (const row of progression.rows) {
    const source = table?.find(x => x.level === row.level)
    row.featureChoice = source?.special ?? source?.feature ?? row.featureChoice?.replaceAll('bonus-feat', 'Bonus feat')
    if (name === 'Fast Hero' && row.level === 7) row.effects.find(x => x.target === 'defense.class').value = 6
    if (name === 'Road Warrior' && row.level >= 8) row.printedAttack = row.level === 10 ? [7, 2] : [6, 1]
    if (name === 'Evolutionary' && row.level === 10) row.featureChoice = 'Development, Additional Mutation (4 MP)'
    if (name === 'Salvager') {
      const approved = existing.find(x => x.id === 'apocalypse.table.salvager')?.rows[row.level - 1]
      if (approved) row.effects = row.effects.map(effect => {
        if (effect.target === 'defense.class') return { target: effect.target, value: approved.defense }
        if (effect.target === 'reputation.base') return { target: effect.target, value: approved.reputation }
        return effect
      })
    }
  }
  return { ...entry({ ...record, name }, 'class', eligibility, description, notes, rulings),
    hitDie: record.hitDie, progression, prerequisites: requirements ? undefined : record.prerequisites }
}

const skillDecisions = {
  'Escape Artist': ['CORE-06', 'Escaping ropes has a DC equal to the binder’s Dexterity check result +10.'],
  Forgery: ['CORE-07', 'Short simple work takes 1 minute. Other simple work takes 10 minutes.'],
  Jump: ['CORE-08', 'A 30-foot long jump is DC 35 with a straight 20-foot running start, DC 70 without it.'],
  Pilot: ['CORE-09', 'Specialized aircraft impose −4 on Pilot checks and aircraft attacks without the matching Aircraft Operation feat.'],
  Ride: ['CORE-10', 'Apply the armor check penalty only to fast mounting or dismounting.'],
  'Sleight of Hand': ['CORE-10', 'Apply the armor check penalty to all checks.'],
  'Disable Device': ['CORE-26', 'Use Intelligence by default. The GM can allow Dexterity for manual precision.'],
}

const skillRecords = new Map(rows('skill', skills1, skills2, skills3).map(record => [record.id, record]))
function skill(row) {
  const [family, specialty] = row.skill.split(': ')
  const name = specialty ? family + ' (' + specialty.toLowerCase() + ')' : family
  const id = 'core.skill.' + name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')
  const record = skillRecords.get(id) ?? skillRecords.get(id + '-opening') ?? skillRecords.get('core.skill.' + family.toLowerCase())
  const [ruling, summary] = skillDecisions[name] ?? []
  const notes = []
  if (row.classSkills.length) notes.push('Basic class skill for ' + row.classSkills.map(label).join(', ') + '.')
  if (row.armorPenaltyMarker) notes.push('Subject to the applicable armor check penalty.')
  if (summary) notes.push(summary)
  if (record?.description && !specialty) notes.push(record.description)
  const description = row.ability
    ? [row.ability.toUpperCase(), row.untrained ? 'Usable untrained' : 'Training normally required', row.action].filter(Boolean).join(' · ')
    : 'Track speech and literacy separately. Apply your species and background restrictions before native language grants.'
  return entry({ ...record, id, name, source: record?.source ?? skills.records[0].source, sourcePdf: skills.sourcePdf },
    'skill', 'selectable', description, notes, ruling ? [ruling] : [])
}

function mutation(record) {
  const ruling = { Elasticity: 'FUTURE-90', 'Neutrad Dependency': 'FUTURE-91', 'Ability Decay': 'FUTURE-92',
    'Thick Hide': 'APOCALYPSE-08', 'Psionic Talent, Minor': 'APOCALYPSE-08' }[record.name]
  const description = record.notes.join(' ').replace(/ Description MP .+$/, '')
  const notes = ['Requires enabled mutation options and an approved origin or progression grant of Mutation Points.']
  if (record.name.startsWith('Psionic Talent')) notes.push('Requires a progression unlock for the selected power.')
  return entry(record, description.startsWith('Drawback') ? 'drawback' : 'mutation', 'mutation-enabled', description, notes, ruling ? [ruling] : [])
}

function power(record) {
  const ruling = { 'Sensitivity to Psychic Impressions': 'CORE-42', 'Power Resistance': 'CORE-43', 'Inflict Pain': 'CORE-44' }[record.name]
  const duration = ruling === 'CORE-44' ? 'instantaneous, once per manifestation' : record.duration
  return entry(record, 'psionic-power', 'progression-gated', record.description, [
    'Requires a feat or feature that unlocks this power.',
    Object.entries(record.classLevels).map(([key, level]) => label(key) + ' level ' + level).join(' · '),
    'Action · ' + record.action + ' · Range ' + record.range + ' · Power resistance ' + record.resistance,
    record.pointCost + ' PP · Duration ' + duration + ' · Save ' + record.savingThrow,
  ], ruling ? [ruling] : [])
}

// The Core second advanced-class bundle and Techie use structured effects
// instead of descriptions. These summaries follow the reviewed companion
// Markdown and retain each record's own PDF pages.
const featureDescriptions = {
  'daredevil-fearless': 'Gain +4 morale on Will saves against fear and level checks opposing Intimidate.',
  'daredevil-nip-up': 'Stand from prone as a free action.',
  'daredevil-action-boost': 'Spend up to two action points per round. Choose the second after seeing the first die but before the GM announces the outcome.',
  'daredevil-adrenaline-rush': 'Spend one action point for +1d4+1 to Strength, Dexterity or Constitution for class level rounds, followed by 1d4+1 rounds of fatigue. At level 8 select two physical abilities and take 1d6+2 rounds of fatigue.',
  'daredevil-delay-damage': 'Once per day delay all damage from a single attack or effect for your class level in rounds.',
  'daredevil-damage-threshold': 'Add 3 to massive damage threshold. This stacks with Improved Damage Threshold.',
  'bodyguard-harms-way': 'Choose one ally before combat or just after initiative. Once per round while adjacent, redirect a direct attack against that ally to yourself before the roll. Area effects are excluded.',
  'bodyguard-combat-sense': 'Designate an opponent on your action. Gain +1 competence on attacks against that opponent, increasing to +2 at level 8. Change opponents on any action.',
  'bodyguard-sudden-action': 'Once per day at the start of a round before any action, increase initiative by up to your Bodyguard level.',
  'bodyguard-improved-charge': 'You can change direction during a charge to go around obstacles. Other charge rules still apply.',
  'bodyguard-defensive-strike': 'If a melee attack misses you during total defense, gain +4 on an attack action against the attacker on your next turn.',
  'bodyguard-blanket-protection': 'Spend one action point and a full-round action to give up to six allies other than yourself +1 insight to Defense for three rounds.',
  'field-scientist-smart-defense': 'Add your Intelligence bonus to Defense while you retain your Dexterity bonus.',
  'field-scientist-scientific-improvisation': 'Spend one action point and a full-round action to improvise a reusable game item. Roll Craft against 5 + the nearest analogue’s purchase DC. The item lasts class level rounds from first use or until the encounter ends, whichever comes first.',
  'field-scientist-skill-mastery': 'Select 3 + Intelligence modifier class skills. Take 10 on the selected skills even under stress or distraction.',
  'field-scientist-minor-breakthrough': 'Choose Knowledge (behavioral sciences, earth and life sciences, physical sciences or technology). Gain +2 Reputation with anyone trained in that specialty and +3 Wealth once.',
  'field-scientist-smart-survival': 'Spend one action point to reduce the damage of one attack or effect by 5.',
  'field-scientist-smart-weapon': 'Choose one proficient one-handed weapon. Its attack rolls may use Intelligence instead of Strength or Dexterity.',
  'field-scientist-major-breakthrough': 'Gain +2 Reputation with anyone trained in a specialty listed under Minor Breakthrough. Both bonuses stack. Gain +3 Wealth once.',
  'techie-jury-rig': 'Gain +2 competence on temporary or jury-rigged Repair checks, increasing to +4 at level 7.',
  'techie-extreme-machine': 'Spend one action point and one hour on an eligible improvement. Roll Craft without taking 10 or 20. On success the benefit lasts Techie level minutes from first use, then the item reverts and a percentile roll determines whether repair is needed.',
  'techie-build-robot': 'Maintain one active, controlled robot. Choose Computer Use, Demolitions, Disable Device, Listen, Repair or Spot. The robot cannot exceed your trained ranks in that skill. Programming takes an hour and a Computer Use check against DC 20 + ranks.',
  'techie-mastercraft': 'Choose Craft (electronic or mechanical). Double the usual time. Add the bonus to component purchase DC. Pay 25 × Techie level × bonus XP without losing a level. Increase Craft DC by 3, 5 or 10 for +1, +2 or +3. At level 8 add a second specialty at +1 or improve the first to +2. At 10 improve one chosen specialty again.',
  'martial-artist-living-weapon-1d8': 'Living Weapon increases base unarmed damage to 1d8.',
  'martial-artist-living-weapon-1d10': 'Living Weapon increases base unarmed damage to 1d10.',
  'martial-artist-iron-fist-all-attacks': classDecisions['Martial Artist'][1],
  'investigator-nonlethal-force': 'Waive the −4 penalty for dealing nonlethal damage with a lethal weapon on melee attacks only, including ranged weapons used as improvised melee weapons.',
  'negotiator-talk-down-all-opponents': classDecisions.Negotiator[1],
  'lawbringer-community-support': classDecisions.Lawbringer[1] + ' Losing the required allegiance ends the benefit.',
  'ambassador-open-arms': 'Add half your Ambassador level, rounded down, as a competence bonus to Diplomacy. Recognition and maintained allegiance govern the privilege.',
  'engineer-reconfigure-weapon': 'Apply −1 to attack rolls for each active reconfiguration. Undoing a reconfiguration removes its benefit and its penalty.',
  'swindler-fortunes-favor': 'Spend one action point on your turn for +2 luck to Defense against every attack until just before your next turn. Gain +4 instead at level 7 or +6 at level 10. ' + classDecisions.Swindler[1],
  'explorer-sweep': 'Gain Sweep once at level 1. At encounter start inspect terrain and objects within 30 feet in front or to either side. Gain +4 circumstance on Spot against DC 10 for obvious targets or the Hide result for concealed ones.',
}

const featureRulings = {
  'martial-artist-iron-fist-all-attacks': 'CORE-25', 'investigator-nonlethal-force': 'CORE-26',
  'negotiator-talk-down-all-opponents': 'CORE-27', 'ambassador-open-arms': 'FUTURE-08',
  'engineer-reconfigure-weapon': 'FUTURE-10', 'explorer-explorer-lore': 'FUTURE-11',
  'swindler-fortunes-favor': 'FUTURE-19', 'lawbringer-community-support': 'APOCALYPSE-02',
  'evolutionary-additional-mutation': 'APOCALYPSE-03', 'explorer-sweep': 'PAST-01', 'explorer-trailblazing': 'PAST-01',
}

const explorerLevels = {
  track: 1, sweep: 1, trailblazing: 2, endurance: 3, 'bonus-language': '3, 6, 9',
  'uncanny-dodge': 5, 'skill-mastery': 7, sidekick: 10,
}

function advancedFeatures(existing) {
  const approved = [...classes, ...existing.filter(x => x.id === 'past.class.explorer' || x.id === 'future.class.explorer')]
  const books = [core1, core2, core3, core4, techie, future1, future2, apocalypse, sunrise, plague, past]
  const features = []
  for (const record of rows('rule', ...books)) {
    // Match an approved class and its own book. Other source variants,
    // setting-wide replacements and excluded classes are not class features.
    const owner = approved.find(x => record.id.startsWith(x.id.replace('.class.', '.rule.') + '-'))
    if (!owner) continue
    const key = record.id.split('.').at(-1)
    const level = record.levels?.join(', ') ?? record.classLevels?.join(', ') ?? record.requiresClassLevel
      ?? record.minimumClassLevel ?? record.appliesWhen?.args?.[1] ?? explorerLevels[key.slice('explorer-'.length)]
    const title = owner.id === 'core.class.techie' ? 'Techie' : owner.name
    const name = record.name + ' · ' + title + (level ? ' level ' + level : '')
    const description = featureDescriptions[key] ?? record.description ?? record.rulesText ?? record.notes?.[0]
    const notes = []
    if (key === 'personality-unlimited-access') {
      const table = core4.records.find(r => r.id === 'core.table.personality-access-upgrades')
      notes.push(...table.rows.map(r => r.upgrade + ' · Diplomacy DC ' + r.diplomacyDC))
    }
    if (key === 'salvager-master-scavenger') {
      const table = apocalypse.records.find(r => r.id === 'apocalypse.table.master-scavenger')
      notes.push('Apply local stock and campaign availability to rolled finds.', ...table.rows.map(r => r.roll + ' · ' + r.item))
    }
    if (key === 'ambassador-diplomatic-immunity') {
      const table = future1.records.find(r => r.id === 'future.table.diplomatic-immunity')
      notes.push(...table.rows.map(r => 'Class ' + r.crimeClass + ' · Diplomacy DC ' + r.dc + ' · ' + r.successEffect))
    }
    if (key === 'explorer-explorer-lore') {
      const table = future1.records.find(r => r.id === 'future.table.explorer-lore')
      notes.push(...table.rows.map(r => 'DC ' + r.dc + ' · ' + r.knowledgeRarity))
    }
    if (key === 'engineer-superior-repair') {
      const table = future1.records.find(r => r.id === 'future.table.superior-repair')
      notes.push(...table.rows.map(r => (r.checkMin ?? 0) + (r.checkMax ? '–' + r.checkMax : '+') + ' · ' + r.damageRepaired))
    }
    const rulings = featureRulings[key] ? [featureRulings[key]] : []
    if (key === 'explorer-explorer-lore') notes.push('Take 10 under normal conditions except for magic or psionic item Lore checks. Never take 20.')
    if (/^future\.rule\.(field-officer|technosavant)-/.test(record.id) && /half |halve /i.test(description)) {
      rulings.push('FUTURE-20')
      notes.push('Round half levels down. Halve elapsed times exactly when possible. For whole units round down to at least one.')
    }
    if (/bonus-feat$/.test(key)) notes.push('Choose only campaign-eligible feats and meet all prerequisites.')
    if (/starship|spacecraft/i.test(description)) notes.push('Spacecraft uses are reference only in this campaign.')
    features.push(entry({ ...record, name }, 'rule', 'class-feature', description, notes, rulings))
  }
  return features
}

function manifestation() {
  const record = rows('rule', fx).find(x => x.id === 'core.rule.fx-psionic-manifestation')
  return entry(record, 'rule', 'progression-gated', record.description, [
    'A progression unlock enables only the specified options. The psionic advanced classes remain reference only.',
    'Required key ability score 10 + power level. Save DC 10 + power level + key ability modifier.',
    'Recover power points after 8 hours of rest and 15 minutes of meditation, at most once per 24 hours.',
    'For a separately authorized psionic class, share 3 + class level free manifestations per day across all known level-zero powers. Later uses cost 1 PP. Wild Talent tracks its three free uses per 24 hours separately.',
  ], ['CORE-34'])
}

export function settingOptions(existing) {
  const published = new Set(existing.map(item => item.id))
  const barter = rows('skill', fallout).find(x => x.id === 'fallout.skill.barter')
  const scrounger = rows('feat', apocalypse).find(x => x.id === 'apocalypse.feat.expert-scrounger')
  return [
    ...startingSpecies.map(origin), ...startingBackgrounds.map(origin), ...startingTraits.map(choice),
    ...startingFeats.map(choice), ...startingOccupations.map(occupation),
    entry(scrounger, 'feat', 'selectable', scrounger.notes[0], [], ['APOCALYPSE-06']),
    ...rows('talent', pilot, heroes, fallout).map(talent),
    ...classes.map(record => classEntry(record, existing)),
    ...advancedFeatures(existing), manifestation(),
    ...rows('rule', fallout).filter(x => x.classRef).map(feature),
    ...skills.records[0].rows.filter(row => row.skill !== 'Knowledge: Arcane lore').map(skill),
    entry(barter, 'skill', 'selectable', 'CHA · Usable untrained. Oppose the merchant’s Barter for 20 minutes. You may retry but cannot take 10 or 20.',
      ['Adjust the price in the winner’s favor by 10% for a margin of 1–9, 15% for 10–19, 20% for 20–29, 25% for 30–39 and 30% for 40 or more.', ...barter.notes], ['APOCALYPSE-11', 'FUTURE-21']),
    ...rows('trait', futureMutations, mutations).map(mutation),
    entry({ id: 'apocalypse.trait.trip-attack', name: 'Trip Attack', sourcePdf: mutations.sourcePdf, source: { pdfPages: [41, 43, 44] } },
      'mutation', 'mutation-enabled', 'Minor, 3 MP. Once per round after hitting with a natural weapon, immediately try to trip that target. The hit replaces the touch attack. The attempt does not provoke. Apply normal opposed checks, size limits and counter-trip rules.', [], ['APOCALYPSE-08']),
    ...rows('power', powers).filter(x => x.name !== 'Aura Sight').map(power),
  ].filter(item => !published.has(item.id))
}
