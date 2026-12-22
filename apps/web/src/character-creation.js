import { featBenefit, talentBenefit, traitBenefit, withBenefit } from './choice-benefits.js'
import { creditStats, livingAnatomyRanks, passiveStatBonus, professionWealth } from '../../../packages/rules/passives.js'
import { passiveDefenseRows } from '../../../packages/rules/defense.js'
import { reviewAllegiances } from '../../../packages/rules/allegiances.js'
import { startingTalents } from '../../../packages/rules/talent-preview.js'
import { startingLanguages } from '../../../packages/rules/languages.js'
import { startingOccupationOptions } from '../../../packages/rules/occupation-options.js'
import { basicClasses, startingOccupations, startingSpecies, startingBackgrounds, startingFeats, startingTraits } from '../../../packages/compendium/character-creation.js'
import { languageSkills, startingSkillOptions } from '../../../packages/compendium/skills.js'
import { startingTraitOptions } from '../../../packages/compendium/trait-options.js'
import { ABILITY_KEYS, abilityNames, POINT_BUY_BUDGET, pointBuyTotal, deriveLevelOne, startingSkillTerms,
  creationScores, invalidSkillPurchase, mutantIntelligenceResults, originModifiers, startingTraitSkillModifiers } from '../../../packages/rules/character-creation.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'
import { parseStartingFeat, startingFeatOption, startingFeatProblem } from '../../../packages/rules/starting-feats.js'
import { resolveStartingEquipment } from '../../../packages/rules/starting-equipment.js'
import { carriedWeight, restoreInventory } from './character-inventory.js'

export { abilityNames }
export const steps = ['Identity & origin', 'Ability scores', 'First class', 'Occupation', 'Starting choices', 'Review']
export const initialDraft = {
  name: '', gender: '', player: '', age: '', appearance: '', origin: '', species: 'Human', background: '',
  method: 'buy', buy: Object.fromEntries(ABILITY_KEYS.map(key => [key, 8])), rolled: {},
  mutantIntelligence: '', className: '', talent: '', talentOption: '', occupation: '', occupationSkills: [],
  occupationFeat: '', occupationLanguages: {}, traits: [], featOne: '', featTwo: '', featThree: '', ranks: {}, reaverSkill: '',
  groundTransport: false, membershipConfirmed: false,
  goodNaturedFeat: '', techWizardSkill: '',
  nativeLanguage: 'English', languageTraining: [], gear: '', startingGear: null, startingGearDraft: null, wealthRoll: '', allegiance: '', notes: '',
}

const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
const lines = value => [...new Set(value.split('\n').map(line => line.trim()).filter(Boolean))]

function originCreation(record) {
  return record?.creation ?? startingBackgrounds.find(background => background.id === record?.inherits)?.creation
}

function matchesOption(restriction, option) {
  const base = slug(restriction.replace(/ and related$/, ''))
  return slug(option) === base || (restriction.endsWith('.*') && slug(option).startsWith(base + '-'))
}

export function creationContext(draft) {
  const species = startingSpecies.find(item => item.name === draft.species)
  const background = draft.species === 'Human' ? startingBackgrounds.find(item => item.name === draft.background) : undefined
  const origins = [originCreation(species), originCreation(background)].filter(Boolean)
  const heroClass = basicClasses.find(item => item.name === draft.className)
  const talent = heroClass?.talentOptions.find(item => item.name === draft.talent)
  const traitOptions = startingTraitOptions(draft.species)
  const allowedTraits = startingTraits.filter(trait => traitOptions.some(option => option.id === trait.id && option.status === 'available'))
  const traits = [...new Set(draft.traits)].map(name => allowedTraits.find(trait => trait.name === name))
    .filter(Boolean).slice(0, 2)
  const base = draft[draft.method]
  const validScores = ABILITY_KEYS.every(key => Number.isInteger(base[key]) && base[key] >= 3 && base[key] <= 18)
  const speciesStats = originModifiers(species, traits, draft.mutantIntelligence)
  const scores = creationScores(base, speciesStats)
  const skills = startingSkillOptions({
    species: draft.species, background: background?.name, classes: [{ name: draft.className }],
  })
  const barredFeats = origins.flatMap(item => [...(item.firstLevelBarredFeats ?? []), ...(item.permanentlyBarredFeats ?? [])])
  const featAllowed = name => !barredFeats.some(restriction => matchesOption(restriction, name))
  const smartySkill = talent?.name === 'Smarty Pants 1' ? draft.talentOption : undefined
  const occupationOptions = startingOccupationOptions({
    origins, species: draft.species, background: background?.name, age: draft.age, groundTransport: draft.groundTransport,
    heroClass, scores, skills, featAllowed, smartySkill,
  })
  const occupations = occupationOptions.filter(item => item.status === 'available').map(item => ({
    ...startingOccupations.find(record => record.id === item.id), skills: item.skills, feats: item.listedFeats,
  }))
  const occupation = occupations.find(item => item.name === draft.occupation)
  const selected = occupationOptions.find(item => item.name === occupation?.name)
  const occupationSkills = [...skills, ...languageSkills].filter(skill => selected?.skills.includes(skill.name))
  const activeOccupationSkills = [...new Set(draft.occupationSkills.filter(name => selected?.skills.includes(name)))]
  const activeOccupationFeat = selected?.feats.includes(draft.occupationFeat) ? draft.occupationFeat : ''
  // Expose every checked row for correction without granting an excess skill.
  const permanentSkills = activeOccupationSkills.length > occupation?.skillCount ? [] : activeOccupationSkills
  const training = startingLanguages(draft, permanentSkills)
  const talentOptions = startingTalents(heroClass, training.purchases, draft.membershipConfirmed)
  const talentStatus = talentOptions.find(item => item.id === talent?.id)?.status
  const goodNatured = !origins.some(item => item.noOccupations) && traits.find(trait => trait.name === 'Good Natured')
  const goodNaturedFeats = goodNatured ? startingFeats.filter(feat =>
    goodNatured.choices[0].options.includes(feat.id.split('.').at(-1)) && featAllowed(feat.name)).map(feat => feat.name) : []
  // Keep unfinished or inactive secondary choices in the draft only. The full
  // combination (including conflicts with other feat slots) is checked on Continue.
  const exchange = parseStartingFeat(draft.goodNaturedFeat)
  const candidate = goodNaturedFeats.includes(exchange.feat?.name) && startingFeatOption(draft.goodNaturedFeat, {
    feats: [], featAllowed, character: { species: draft.species, className: draft.className, purchases: [] },
  })
  const replacement = candidate?.canApply && (!exchange.option || candidate.details.parameter) ? draft.goodNaturedFeat : ''
  const techWizard = traits.find(trait => trait.name === 'Tech Wizard')
  const techWizardSkills = techWizard ? skills.filter(skill =>
    techWizard.choices[0].options.some(option => matchesOption(option, skill.name))).map(skill => skill.name) : []
  const activeTraits = traits.map(({ name }) => ({
    name,
    option: name === 'Tech Wizard' && techWizardSkills.includes(draft.techWizardSkill) ? draft.techWizardSkill
      : name === 'Good Natured' && replacement ? replacement : undefined,
  }))
  const extraFeat = traits.some(trait => trait.name === 'Fear the Reaper')
  const feats = [
    ...(!origins.some(item => item.noOccupations) ? [replacement ? [replacement, 'Good Natured'] : ['Simple Weapons Proficiency', 'Class']] : []),
    ...(species?.bonusFeats ?? []).filter(id => id === 'toughness').map(() => ['Toughness', draft.species]),
    ...(background?.name === 'Paramilitary' ? [['Personal Firearms Proficiency', draft.background]] : []),
    ...(traits.some(trait => trait.name === 'Ham Fisted') ? [['Brawl', 'Ham Fisted']] : []),
    ...(activeOccupationFeat ? [[activeOccupationFeat, occupation.name]] : []),
    ...[draft.featOne, draft.featTwo, ...(extraFeat ? [draft.featThree] : [])]
      .filter(name => name.trim()).map(name => {
        const { feat, option } = parseStartingFeat(name)
        return [feat ? feat.name + (option ? ' (' + option + ')' : '') : name.trim(), 'Starting feat']
      }),
  ]
  const awards = { feats: feats.map(([name]) => ({ name })) }
  const profession = professionWealth(Number(draft.ranks['core.skill.profession'] ?? 0))
  const defenseBonus = passiveDefenseRows(awards).reduce((sum, [, amount]) => sum + amount, 0)
  const stats = validScores && heroClass && !pendingIntelligence(draft) ? deriveLevelOne({
    scores: base, heroClass, species: {
      ...speciesStats,
      speed: (speciesStats.speed ?? 30) + (draft.talent === 'Increased Speed' ? 5 : 0),
    },
    bigBully: talent?.name === 'Big Bully 1',
    extraHitPoints: feats.filter(([name]) => slug(name) === 'toughness').length * 3 + Number(draft.talent === 'Robust'),
    extraInitiative: feats.some(([name]) => slug(name) === 'improved-initiative') ? 4 : 0,
    extraFortitude: passiveStatBonus(awards, 'Fortitude'),
    extraReflex: passiveStatBonus(awards, 'Reflex'),
    extraWill: passiveStatBonus(awards, 'Will'),
    extraReputation: passiveStatBonus(awards, 'Reputation'),
    extraWealth: passiveStatBonus(awards, 'Wealth') + profession,
    occupationReputation: occupation?.reputation ?? 0,
    occupationWealth: occupation?.wealth ?? 0,
    wealthRoll: draft.wealthRoll === '' ? null : Number(draft.wealthRoll),
  }) : null
  if (stats) stats.defense += defenseBonus
  const granted = {
    Wastelander: 'Survival', Tribal: 'Survival', 'Vault Dweller': 'Computer Use', Beastlord: 'Handle Animal',
    Reaver: draft.reaverSkill,
  }[background?.name]
  const purchases = skills.map(skill => {
    const permanent = permanentSkills.includes(skill.name)
    const ranks = Number(draft.ranks[skill.id] ?? 0)
    const grantedRanks = skill.name === granted ? 3 : 0
    return { ...skill, ranks, grantedRanks, ...startingSkillTerms(skill, smartySkill, permanent) }
  })
  const skillSpent = purchases.reduce((total, skill) => total + skill.ranks * skill.cost, training.spent)
  const talentChoices = talent?.choices?.[0]
  const talentSkills = talentChoices?.id === 'skill' ? skills
    .filter(skill => talent.name !== 'Smarty Pants 1' || !skill.alwaysCrossClass)
    .filter(skill => !talentChoices.options || talentChoices.options.some(option => matchesOption(option, skill.name))) : []
  const unavailableRanks = startingSkillOptions({}).filter(skill =>
    draft.ranks[skill.id] && !purchases.some(option => option.id === skill.id))
    .map(({ id, name }) => ({ id, name, ranks: draft.ranks[id] }))
  const startingGear = draft.startingGear && resolveStartingEquipment({
    ...draft.startingGear, species: draft.species, background: draft.background,
  })
  const pledge = reviewAllegiances(draft.allegiance, stats?.scores)
  return { pledge, awards, profession, defenseBonus, species, heroClass, occupations, occupation, occupationSkills, smartySkill, purchases, skillSpent, training, validScores, stats, scores, feats,
    occupationOptions, activeOccupationSkills, activeOccupationFeat,
    talent, talentOptions, talentStatus, talentSkills, allowedTraits, extraFeat, featAllowed, unavailableRanks, goodNatured, goodNaturedFeats,
    traitOptions, activeTraits, techWizard, techWizardSkills, startingGear }
}

export function occupationFeatOptions(draft, { occupation, feats, featAllowed, stats, purchases }) {
  const rules = {
    feats, featAllowed, occupation: occupation.name,
    excludeIndex: feats.findIndex(([, source]) => source === occupation.name),
    character: { species: draft.species, className: draft.className, stats, purchases },
  }
  return occupation.feats.map(name => {
    const option = startingFeatOption(name, rules)
    if (option.status !== 'owned') return option
    // Returning from Review must not lock the wizard if a later choice already
    // occupies this feat. Keep mandatory grants and defer the conflict to Starting choices.
    const prior = feats.filter(([, source]) => ![occupation.name, 'Starting feat', 'Good Natured', 'Ham Fisted'].includes(source))
    const earlier = startingFeatOption(name, { ...rules, feats: prior, excludeIndex: undefined })
    if (!earlier.canApply) return option
    return { ...option, status: 'conditional', canApply: true,
      reason: 'Already chosen in Starting choices. Change that choice before saving.' }
  })
}

export function featWarnings(draft, next) {
  const warnings = []
  const rules = {
    feats: next.feats, occupation: next.occupation?.name, featAllowed: next.featAllowed,
    slotCount: next.extraFeat ? 3 : 2,
    character: { species: draft.species, className: draft.className, stats: next.stats, purchases: next.purchases },
  }
  next.feats.forEach(([name, source], excludeIndex) => {
    if (!['Starting feat', 'Good Natured', rules.occupation].includes(source)) return
    const option = startingFeatOption(name, { ...rules, excludeIndex })
    if (!option || option.status !== 'available' || !option.canApply) {
      warnings.push(name + ' · ' + (option?.reason || 'Check this feat in Starting choices.'))
    }
  })
  return warnings
}

export function pendingIntelligence(draft) {
  return draft.species === 'Super Mutant' && (!/^\d+$/.test(draft.mutantIntelligence)
    || !mutantIntelligenceResults(draft[draft.method].INT).includes(Number(draft.mutantIntelligence)))
}

export function firstInvalidStep(destination, draft, context) {
  // Later choices can change earlier eligibility, so check the whole prefix.
  for (let index = 0; index < destination; index++) {
    if (stepProblem(index, draft, context)) return index
  }
  return -1
}

export function stepProblem(index, draft, context) {
  return Object.values(stepProblems(index, draft, context))[0] ?? ''
}

export function stepProblems(index, draft, context) {
  const { validScores, heroClass, occupations, occupation, activeOccupationSkills, activeOccupationFeat } = context
  const problems = {}
  switch (index) {
    case 0:
      if (!draft.name.trim()) problems.name = 'Enter a character name.'
      if (!/^\d+$/.test(draft.age) || Number(draft.age) < 1) problems.age = 'Enter a valid age.'
      if (draft.species === 'Human' && !draft.background) problems.background = 'Choose a Human background.'
      break
    case 1: {
      if (draft.method === 'buy') {
        const spent = pointBuyTotal(draft.buy)
        if (spent === null) problems.abilities = 'Choose scores from 8 to 18.'
        else if (spent !== POINT_BUY_BUDGET) problems.abilities = budgetProblem('ability', spent, POINT_BUY_BUDGET)
      } else if (!validScores) problems.abilities = 'Enter all six rolled scores from 3 to 18.'
      if (pendingIntelligence(draft)) {
        const results = mutantIntelligenceResults(draft[draft.method].INT)
        problems.mutantIntelligence = 'Enter Intelligence after applying the Super Mutant roll.' +
          (results.length ? ' Possible scores are ' + results.join(', ') + '.' : '')
      }
      if (validScores && ABILITY_KEYS.some(key => !(key === 'INT' && problems.mutantIntelligence) && context.scores[key] < 1)) {
        problems.adjustedScores = 'Each adjusted ability score must be at least 1.'
      }
      break
    }
    case 2:
      if (!heroClass) problems.class = 'Choose a basic class.'
      break
    case 3:
      if (!occupations.length) {
        if (draft.species !== 'Deathclaw') problems.occupation = 'Enter an eligible age or review your origin and ability scores.'
        break
      }
      if (!occupation) {
        problems.occupation = 'Choose an eligible starting occupation.'
        break
      }
      if (activeOccupationSkills.length !== occupation.skillCount
        || draft.occupationSkills.filter(name => activeOccupationSkills.includes(name)).length !== occupation.skillCount) {
        problems.occupationSkills = 'Choose ' + occupation.skillCount + ' distinct eligible occupation ' + (occupation.skillCount === 1 ? 'skill.' : 'skills.')
      } else if (context.training.grantProblem) problems.occupationSkills = context.training.grantProblem
      if (occupation.featCount && !activeOccupationFeat) problems.occupationFeat = 'Choose an eligible occupation feat.'
      break
    case 4:
      return Object.fromEntries(Object.entries(startingChoiceProblems(draft, context)).filter(([, message]) => message))
  }
  return problems
}

function startingTalentProblems(draft, context) {
  if (!context.talent || !['available', 'conditional'].includes(context.talentStatus)) {
    return { talent: 'Choose a starting talent for your class.' }
  }
  if (draft.talent === 'Hellfire and Brimstone 1' && !draft.membershipConfirmed) {
    return { membershipConfirmed: 'Confirm qualifying membership with your GM for Hellfire and Brimstone 1.' }
  }
  const choice = context.talent.choices?.[0]
  if (choice?.id === 'gender' && !draft.talentOption.trim()) {
    return { talentOption: 'Enter the gender affected by ' + draft.talent + '.' }
  }
  if (choice?.id === 'skill' && !context.talentSkills.some(skill => skill.name === draft.talentOption)) {
    return { talentOption: 'Choose an eligible skill for ' + draft.talent + '.' }
  }
  return {}
}

export function startingChoiceProblems(draft, context) {
  const { occupation, purchases, skillSpent, stats, unavailableRanks } = context
  const problems = {}
  const picked = draft.traits.filter(Boolean)
  const barredTrait = picked.find(name => !context.allowedTraits.some(trait => trait.name === name))
  if (picked.length > 2) problems.traits = 'Choose no more than two traits.'
  else if (new Set(picked).size !== picked.length) problems.traits = 'Choose each trait only once.'
  else if (barredTrait) problems.traits = barredTrait + ' is unavailable to your species. Remove or replace it.'
  else if (context.techWizard && !context.techWizardSkills.includes(draft.techWizardSkill)) {
    problems.traits = 'Choose the skill improved by Tech Wizard.'
  } else if (context.goodNatured && draft.goodNaturedFeat
    && !context.activeTraits.some(trait => trait.name === 'Good Natured' && trait.option)) {
    problems.traits = 'Complete the Good Natured feat choice or keep Simple Weapons Proficiency.'
  }
  Object.assign(problems, startingTalentProblems(draft, context))
  const invalidRank = purchases.find(invalidSkillPurchase)
  if (unavailableRanks.length) problems.skills = 'Remove assigned ranks from skills unavailable to this origin.'
  else if (invalidRank) problems.skills = 'Adjust purchased ranks for ' + invalidRank.name + ' to fit its current cap and cost.'
  else if (draft.species === 'Human' && draft.background === 'Reaver'
    && !purchases.some(skill => skill.name === draft.reaverSkill && skill.ability === 'INT')) {
    problems.skills = 'Choose the Intelligence skill granted by Reaver.'
  } else if (context.training.problem) problems.skills = context.training.problem
  else if (draft.talent === 'Linguist' && context.talentStatus !== 'available') {
    problems.skills = 'Linguist requires ' + context.talentOptions.find(item => item.id === context.talent.id).requirements + '.'
  } else if (stats && skillSpent !== stats.skillPoints) problems.skills = budgetProblem('skill', skillSpent, stats.skillPoints)
  if (!draft.featOne.trim() || !draft.featTwo.trim()) problems.feats = 'Record both starting feats.'
  else if (context.extraFeat && !draft.featThree.trim()) problems.feats = 'Record the additional feat from Fear the Reaper.'
  else if (stats) {
    problems.feats = startingFeatProblem({
      feats: context.feats, occupation: occupation?.name, featAllowed: context.featAllowed,
      character: { species: draft.species, className: draft.className, stats, purchases },
    })
  }
  if (draft.startingGear && context.startingGear.packageName !== draft.startingGear.packageName) {
    problems.details = 'Your origin changed. Open Starting Gear to apply the current package or remove the previous package.'
  } else if (context.startingGear?.problems.length) problems.details = context.startingGear.problems.join(' ')
  if (draft.wealthRoll !== '' && !/^[2-8]$/.test(draft.wealthRoll)) problems.wealthRoll = 'Enter a 2d4 Wealth roll from 2 to 8.'
  if (context.pledge.error) problems.allegiance = context.pledge.error
  return problems
}

function budgetProblem(kind, spent, budget) {
  const difference = Math.abs(spent - budget)
  const points = difference + ' ' + kind + (difference === 1 ? ' point' : ' points')
  return spent < budget ? 'Spend the remaining ' + points + ' before continuing.'
    : 'Remove ' + points + ' to reach the ' + budget + '-point budget.'
}

export function creationSkillModifiers(draft, context) {
  const { purchases } = context
  const skillModifiers = Object.fromEntries(purchases.filter(skill => skill.occupationBonus)
    .map(skill => [skill.id, [{ source: 'Occupation competence bonus', amount: skill.occupationBonus }]]))
  const specialized = context.talentSkills.find(skill => skill.name === draft.talentOption)
  if (specialized && ['Savant', 'Skill Emphasis'].includes(draft.talent)) {
    const amount = draft.talent === 'Savant' ? 1 : 3
    skillModifiers[specialized.id] = [...(skillModifiers[specialized.id] ?? []), { source: draft.talent, amount }]
  }
  if (draft.talent === 'Wheel and Deal 1') {
    const barter = 'fallout.skill.barter'
    skillModifiers[barter] = [...(skillModifiers[barter] ?? []), { source: draft.talent, amount: 1 }]
  }
  for (const skill of purchases) {
    const modifiers = startingTraitSkillModifiers(context.activeTraits, skill)
    if (modifiers.length) skillModifiers[skill.id] = [...(skillModifiers[skill.id] ?? []), ...modifiers]
  }
  return skillModifiers
}

export function buildCharacter(draft, context) {
  const { stats, feats, occupation, purchases } = context
  const pledge = reviewAllegiances(draft.allegiance, stats.scores)
  if (pledge.error) throw new Error(pledge.error)
  const mod = signedModifier
  const inventory = restoreInventory([
    ...(context.startingGear?.inventory ?? []), ...lines(draft.gear).map(name => ({ name })),
  ], [])
  const skillModifiers = creationSkillModifiers(draft, context)
  const character = {
    passiveVersion: 1, created: true, id: globalThis.crypto.randomUUID(), name: draft.name.trim(), gender: draft.gender?.trim() ?? '', player: draft.player.trim(), appearance: draft.appearance.trim(),
    age: draft.age ? Number(draft.age) : null, origin: draft.origin.trim(), species: draft.species,
    background: draft.species === 'Human' ? draft.background : null, effectiveLevel: stats.effectiveLevel, level: 1, xp: 0,
    occupation: occupation?.name ?? '', occupationOptions: occupation ? [occupation.name] : [],
    classes: [{ name: draft.className, levels: 1 }], campaign: 'Atomic Sunrise',
    abilities: ABILITY_KEYS.map((key, index) => ({
      key, name: abilityNames[index], score: stats.scores[key], mod: mod(stats.modifiers[key]),
    })),
    hp: stats.hp, actionPoints: stats.actionPoints, temporary: {},
    play: [
      ['Max HP', stats.maxHP, [['Starting Hit Die', stats.hitDie], ['Constitution', mod(stats.modifiers.CON)]]],
      ['Defense', stats.defense - context.defenseBonus], ['Initiative', mod(stats.initiative)], ['Speed', stats.speed + ' ft'],
    ],
    saves: creditStats([
      ['Fortitude', mod(stats.fortitude)], ['Reflex', mod(stats.reflex)], ['Will', mod(stats.will)],
      ['Base Attack Bonus', mod(stats.bab)], ['Reputation', mod(stats.reputation)],
      ['Wealth', stats.wealth == null ? null : mod(stats.wealth)],
    ], context.awards, context.profession, true),
    combat: [['Melee', mod(stats.melee)], ['Ranged', mod(stats.ranged)], ['Grapple', mod(stats.grapple)]],
    skills: purchases.filter(skill => skill.ranks || skill.grantedRanks || skill.permanent
      || (draft.talent === 'Smarty Pants 1' && skill.name === draft.talentOption))
      .map(({ id, name, ability, classContext, ranks, grantedRanks }) => ({
        id, name, ability, classContext, ranks: ranks + grantedRanks, purchasedRanks: ranks, grantedRanks,
      })).concat(context.training.purchases.filter(row => row.ranks).map(({ id, name, ranks }) => ({
        id, name, ranks, purchasedRanks: ranks, grantedRanks: 0, classContext: 'Class skill',
      }))),
    skillModifiers, rankCaps: stats.rankCaps, inventory, carriedWeight: carriedWeight(inventory),
    startingGear: draft.startingGear,
    attacks: [], armor: [],
    feats: [...new Set(feats.map(([name]) => name))].map(name => ({
      name, details: withBenefit([['Source', feats.filter(entry => entry[0] === name).map(entry => entry[1]).join(', ')]], featBenefit(name)),
    })),
    talents: [{ name: draft.talent, option: draft.talentOption || undefined, details: withBenefit([
      ['Class', draft.className],
      ...(draft.talent === 'Hellfire and Brimstone 1' ? [['Membership', 'Confirmed by GM']] : []),
    ], talentBenefit(draft.talent)) }],
    specialAbilities: context.activeTraits.map(({ name, option }) => ({
      name, option: name === 'Fear the Reaper' ? feats.filter(([, source]) => source === 'Starting feat').at(-1)?.[0] : option,
      details: withBenefit([['Source', 'Fallout starting trait']], traitBenefit(name)),
    })),
    fx: [], notes: draft.notes,
    allegiances: pledge.names,
    languages: context.training.languages,
  }
  character.skills = livingAnatomyRanks(character)
  return character
}
