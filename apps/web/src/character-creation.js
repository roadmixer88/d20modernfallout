import { basicClasses, startingOccupations, startingSpecies, startingBackgrounds, startingFeats, startingTraits } from '../../../packages/compendium/character-creation.js'
import { startingSkillOptions } from '../../../packages/compendium/skills.js'
import { ABILITY_KEYS, POINT_BUY_BUDGET, pointBuyTotal, deriveLevelOne } from '../../../packages/rules/character-creation.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'
import { parseStartingFeat, startingFeatProblem } from '../../../packages/rules/starting-feats.js'
import { resolveStartingEquipment } from '../../../packages/rules/starting-equipment.js'
import { carriedWeight, restoreInventory } from './character-inventory.js'

export const abilityNames = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma']
export const steps = ['Identity & origin', 'Ability scores', 'First class', 'Occupation', 'Starting choices', 'Review']
export const initialDraft = {
  name: '', player: '', age: '', appearance: '', origin: '', species: 'Human', background: '',
  method: 'buy', buy: Object.fromEntries(ABILITY_KEYS.map(key => [key, 8])), rolled: {},
  mutantIntelligence: '', className: '', talent: '', talentOption: '', occupation: '', occupationSkills: [],
  occupationFeat: '', traits: [], featOne: '', featTwo: '', featThree: '', ranks: {}, reaverSkill: '',
  groundTransport: false,
  goodNaturedFeat: '', techWizardSkill: '',
  languages: '', literacy: '', gear: '', startingGear: null, startingGearDraft: null, wealthRoll: '', allegiance: '', notes: '',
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
  const allowedTraits = startingTraits.filter(trait => !trait.prerequisites
    || trait.prerequisites.args[1] === slug(draft.species))
  const traits = allowedTraits.filter(trait => draft.traits.includes(trait.name))
  const traitAdjustment = target => traits.flatMap(trait => trait.effects)
    .filter(effect => effect.op === 'add' && effect.target === target && !effect.scope)
    .reduce((total, effect) => total + effect.value, 0)
  const base = draft[draft.method]
  const validScores = ABILITY_KEYS.every(key => Number.isInteger(base[key]) && base[key] >= 3 && base[key] <= 18)
  const speciesStats = {
    abilityAdjustments: Object.fromEntries((species?.effects ?? []).flatMap(effect => {
      const index = abilityNames.findIndex(name => effect.target === 'ability.' + name.toLowerCase() + '.score')
      return index >= 0 ? [[ABILITY_KEYS[index], effect.value]] : []
    })),
    levelAdjustment: species?.effectiveCharacterLevelAdjustment,
    hitDie: species?.hitDieOverride && Number(species.hitDieOverride.split('d')[1]),
    naturalDefense: species?.effects.find(effect => effect.target === 'defense.natural-armor')?.value,
    sizeModifier: species?.sizeConsequences?.attack,
    grappleModifier: species?.sizeConsequences?.grapple,
    speed: species?.speedFeet,
    intelligenceOverride: species?.name === 'Super Mutant' && draft.mutantIntelligence !== ''
      ? Number(draft.mutantIntelligence) : undefined,
  }
  const scores = Object.fromEntries(ABILITY_KEYS.map((key, index) => {
    const adjusted = key === 'INT' && speciesStats.intelligenceOverride !== undefined
      ? speciesStats.intelligenceOverride : base[key] + (speciesStats.abilityAdjustments[key] ?? 0)
    return [key, adjusted + traitAdjustment('ability.' + abilityNames[index].toLowerCase() + '.score')]
  }))
  const skills = startingSkillOptions({
    species: draft.species, background: draft.background, classes: [{ name: draft.className }],
  })
  const banned = origins.flatMap(item => item.barredOccupations ?? [])
  const barredFeats = origins.flatMap(item => [...(item.firstLevelBarredFeats ?? []), ...(item.permanentlyBarredFeats ?? [])])
  const featAllowed = name => !barredFeats.some(restriction => matchesOption(restriction, name))
  const allow = origins.find(item => item.requiredOccupations)?.requiredOccupations
  const occupations = origins.some(item => item.noOccupations) ? [] : startingOccupations.map(item => ({
    ...item, feats: item.feats.filter(name => name && featAllowed(name)
      && !(draft.background === 'Paramilitary' && name === 'Personal Firearms Proficiency')),
  })).filter(item =>
    !banned.includes(item.id) && (!allow || allow.includes(item.id))
    && (item.name !== 'Transporter' || draft.groundTransport)
    && (!item.minimumAge || Number(draft.age) >= item.minimumAge)
    && (!item.minimumAthleteAbility || Math.max(scores.STR, scores.DEX) >= item.minimumAthleteAbility)
    && item.feats.length >= item.featCount
    && skills.filter(skill => !skill.alwaysCrossClass && item.skills.includes(skill.name)).length >= item.skillCount)
  const occupation = occupations.find(item => item.name === draft.occupation)
  const occupationSkills = skills.filter(skill => !skill.alwaysCrossClass && occupation?.skills.includes(skill.name))
  const goodNatured = !origins.some(item => item.noOccupations) && traits.find(trait => trait.name === 'Good Natured')
  const goodNaturedFeats = goodNatured ? startingFeats.filter(feat =>
    goodNatured.choices[0].options.includes(feat.id.split('.').at(-1)) && featAllowed(feat.name)).map(feat => feat.name) : []
  const replacement = goodNaturedFeats.includes(parseStartingFeat(draft.goodNaturedFeat).feat?.name) ? draft.goodNaturedFeat : ''
  const techWizard = traits.find(trait => trait.name === 'Tech Wizard')
  const techWizardSkills = techWizard ? skills.filter(skill =>
    techWizard.choices[0].options.some(option => matchesOption(option, skill.name))).map(skill => skill.name) : []
  const extraFeat = traits.some(trait => trait.name === 'Fear the Reaper')
  const feats = [
    ...(!origins.some(item => item.noOccupations) ? [replacement ? [replacement, 'Good Natured'] : ['Simple Weapons Proficiency', 'Class']] : []),
    ...(species?.bonusFeats ?? []).filter(id => id === 'toughness').map(() => ['Toughness', draft.species]),
    ...(background?.name === 'Paramilitary' ? [['Personal Firearms Proficiency', draft.background]] : []),
    ...(traits.some(trait => trait.name === 'Ham Fisted') ? [['Brawl', 'Ham Fisted']] : []),
    ...(occupation?.feats.includes(draft.occupationFeat) ? [[draft.occupationFeat, draft.occupation]] : []),
    ...[draft.featOne, draft.featTwo, ...(extraFeat ? [draft.featThree] : [])]
      .filter(name => name.trim()).map(name => {
        const { feat, option } = parseStartingFeat(name)
        return [feat ? feat.name + (option ? ' (' + option + ')' : '') : name.trim(), 'Starting feat']
      }),
  ]
  const stats = validScores && heroClass ? deriveLevelOne({
    scores, heroClass, species: {
      ...speciesStats, abilityAdjustments: {}, intelligenceOverride: undefined,
      naturalDefense: (speciesStats.naturalDefense ?? 0) + traitAdjustment('defense.total'),
      speed: (speciesStats.speed ?? 30) + (draft.talent === 'Increased Speed' ? 5 : 0),
    },
    extraHitPoints: feats.filter(([name]) => slug(name) === 'toughness').length * 3 + Number(draft.talent === 'Robust'),
    extraInitiative: traitAdjustment('initiative') + (feats.some(([name]) => slug(name) === 'improved-initiative') ? 4 : 0),
    occupationReputation: occupation?.reputation ?? 0,
    occupationWealth: occupation?.wealth ?? 0,
    wealthRoll: draft.wealthRoll === '' ? null : Number(draft.wealthRoll),
  }) : null
  const granted = {
    Outsider: 'Survival', Tribal: 'Survival', 'Vault Dweller': 'Computer Use', Beastlord: 'Handle Animal',
    Reaver: draft.reaverSkill,
  }[background?.name]
  const purchases = skills.map(skill => {
    const permanent = draft.occupationSkills.includes(skill.name) && occupationSkills.some(option => option.id === skill.id)
    const classSkill = skill.classContext !== 'Cross-class'
    const ranks = Number(draft.ranks[skill.id] ?? 0)
    const grantedRanks = skill.name === granted ? 3 : 0
    return {
      ...skill, ranks, grantedRanks, cost: classSkill || permanent ? 1 : 2,
      cap: classSkill || permanent ? 4 : 2,
      classContext: permanent ? 'Class skill (occupation)' : skill.classContext,
      occupationBonus: permanent && classSkill ? 1 : 0,
    }
  })
  const skillSpent = purchases.reduce((total, skill) => total + skill.ranks * skill.cost, 0)
  const talentChoices = talent?.choices?.[0]
  const talentSkills = talentChoices?.id === 'skill' ? skills
    .filter(skill => !talentChoices.options || talentChoices.options.some(option => matchesOption(option, skill.name))) : []
  const unavailableRanks = startingSkillOptions({}).filter(skill =>
    draft.ranks[skill.id] && !purchases.some(option => option.id === skill.id))
    .map(({ id, name }) => ({ id, name, ranks: draft.ranks[id] }))
  const startingGear = draft.startingGear && resolveStartingEquipment({
    ...draft.startingGear, species: draft.species, background: draft.background,
  })
  return { species, heroClass, occupations, occupation, occupationSkills, purchases, skillSpent, validScores, stats, scores, feats,
    talent, talentSkills, allowedTraits, extraFeat, featAllowed, unavailableRanks, goodNatured, goodNaturedFeats,
    techWizard, techWizardSkills, startingGear }
}

export function stepProblem(index, draft, context) {
  const { validScores, heroClass, occupations, occupation, occupationSkills } = context
  switch (index) {
    case 0:
      if (!draft.name.trim()) return 'Enter a character name.'
      if (draft.age && (!/^\d+$/.test(draft.age) || Number(draft.age) < 1)) return 'Enter a valid age.'
      if (draft.species === 'Human' && !draft.background) return 'Choose a Human background.'
      return ''
    case 1: {
      if (draft.method === 'buy') {
        const spent = pointBuyTotal(draft.buy)
        if (spent === null) return 'Choose scores from 8 to 18.'
        if (spent !== POINT_BUY_BUDGET) return budgetProblem('ability', spent, POINT_BUY_BUDGET)
      } else if (!validScores) return 'Enter all six rolled scores from 3 to 18.'
      if (draft.species === 'Super Mutant' && (!/^\d+$/.test(draft.mutantIntelligence)
        || Number(draft.mutantIntelligence) < 1 || Number(draft.mutantIntelligence) > 22)) {
        return 'Enter Intelligence after applying the Super Mutant roll.'
      }
      if (Object.values(context.scores).some(score => score < 1)) return 'Each adjusted ability score must be at least 1.'
      return ''
    }
    case 2:
      if (!heroClass?.talents.includes(draft.talent)) return 'Choose a basic class and one of its starting talents.'
      if (context.talent?.choices?.length && !draft.talentOption.trim()) return 'Complete the starting talent choice.'
      if (context.talent?.choices?.[0]?.id === 'skill' && !context.talentSkills.some(skill => skill.name === draft.talentOption)) {
        return 'Choose an eligible skill for the starting talent.'
      }
      return ''
    case 3:
      if (!occupations.length) return draft.species === 'Deathclaw' ? '' : 'Enter an eligible age or review your origin and ability scores.'
      if (!occupation) return 'Choose an eligible starting occupation.'
      if (draft.occupationSkills.length !== occupation.skillCount
        || draft.occupationSkills.some(name => !occupationSkills.some(skill => skill.name === name))) return 'Choose the required eligible occupation skills.'
      if (occupation.featCount && !occupation.feats.includes(draft.occupationFeat)) return 'Choose an occupation feat.'
      return ''
    case 4: return Object.values(startingChoiceProblems(draft, context)).find(Boolean) ?? ''
    default: return ''
  }
}

export function startingChoiceProblems(draft, context) {
  const { occupation, purchases, skillSpent, stats, unavailableRanks } = context
  const problems = {}
  const barredTrait = draft.traits.find(name => name && !context.allowedTraits.some(trait => trait.name === name))
  if (barredTrait) problems.traits = barredTrait + ' is unavailable to your species. Remove or replace it.'
  else if (context.techWizard && !context.techWizardSkills.includes(draft.techWizardSkill)) {
    problems.traits = 'Choose the skill improved by Tech Wizard.'
  } else if (context.goodNatured && draft.goodNaturedFeat
    && !context.goodNaturedFeats.includes(parseStartingFeat(draft.goodNaturedFeat).feat?.name)) {
    problems.traits = 'Choose an eligible Good Natured feat or keep Simple Weapons Proficiency.'
  }
  const invalidRank = purchases.find(skill => !Number.isInteger(skill.ranks * skill.cost) || skill.ranks < 0
    || skill.ranks > Math.max(0, skill.cap - skill.grantedRanks))
  if (unavailableRanks.length) problems.skills = 'Remove assigned ranks from skills unavailable to this origin.'
  else if (invalidRank) problems.skills = 'Adjust purchased ranks for ' + invalidRank.name + ' to fit its current cap and cost.'
  else if (draft.species === 'Human' && draft.background === 'Reaver'
    && !purchases.some(skill => skill.name === draft.reaverSkill && skill.ability === 'INT')) {
    problems.skills = 'Choose the Intelligence skill granted by Reaver.'
  } else if (draft.talent === 'Linguist' && new Set([...lines(draft.languages), ...lines(draft.literacy)]).size < 3) {
    problems.skills = 'Linguist requires training in three different languages.'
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
  } else if (context.startingGear?.problems.length) problems.details = context.startingGear.problems[0]
  else if (draft.wealthRoll !== '' && !/^[2-8]$/.test(draft.wealthRoll)) problems.details = 'Enter a 2d4 Wealth roll from 2 to 8.'
  return problems
}

function budgetProblem(kind, spent, budget) {
  const difference = Math.abs(spent - budget)
  const points = difference + ' ' + kind + (difference === 1 ? ' point' : ' points')
  return spent < budget ? 'Spend the remaining ' + points + ' before continuing.'
    : 'Remove ' + points + ' to reach the ' + budget + '-point budget.'
}

export function buildCharacter(draft, context) {
  const { stats, feats, occupation, purchases } = context
  const mod = signedModifier
  const inventory = restoreInventory([
    ...(context.startingGear?.inventory ?? []), ...lines(draft.gear).map(name => ({ name })),
  ], [])
  const skillModifiers = Object.fromEntries(purchases.filter(skill => skill.occupationBonus)
    .map(skill => [skill.id, [{ source: 'Occupation competence bonus', amount: skill.occupationBonus }]]))
  const specialized = context.talentSkills.find(skill => skill.name === draft.talentOption)
  if (specialized) {
    const amount = draft.talent === 'Savant' ? 1 : 3
    skillModifiers[specialized.id] = [...(skillModifiers[specialized.id] ?? []), { source: draft.talent, amount }]
  }
  const technicalSkill = context.techWizard && purchases.find(skill => skill.name === draft.techWizardSkill)
  if (technicalSkill) {
    skillModifiers[technicalSkill.id] = [...(skillModifiers[technicalSkill.id] ?? []), { source: 'Tech Wizard', amount: 2 }]
  }
  return {
    created: true, id: globalThis.crypto.randomUUID(), name: draft.name.trim(), player: draft.player.trim(), appearance: draft.appearance.trim(),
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
      ['Defense', stats.defense], ['Initiative', mod(stats.initiative)], ['Speed', stats.speed + ' ft'],
    ],
    saves: [
      ['Fortitude', mod(stats.fortitude)], ['Reflex', mod(stats.reflex)], ['Will', mod(stats.will)],
      ['Base Attack Bonus', mod(stats.bab)], ['Reputation', mod(stats.reputation)],
      ['Wealth', stats.wealth == null ? null : mod(stats.wealth)],
    ],
    combat: [['Melee', mod(stats.melee)], ['Ranged', mod(stats.ranged)], ['Grapple', mod(stats.grapple)]],
    skills: purchases.filter(skill => skill.ranks || skill.grantedRanks || draft.occupationSkills.includes(skill.name))
      .map(({ id, name, ability, classContext, ranks, grantedRanks }) => ({
        id, name, ability, classContext, ranks: ranks + grantedRanks, purchasedRanks: ranks, grantedRanks,
      })),
    skillModifiers, rankCaps: stats.rankCaps, inventory, carriedWeight: carriedWeight(inventory),
    startingGear: draft.startingGear,
    attacks: [], armor: [],
    feats: [...new Set(feats.map(([name]) => name))].map(name => ({
      name, details: [['Source', feats.filter(entry => entry[0] === name).map(entry => entry[1]).join(', ')]],
    })),
    talents: [{ name: draft.talent, option: draft.talentOption || undefined, details: [['Class', draft.className]] }],
    specialAbilities: draft.traits.filter(Boolean).map(name => ({
      name, option: name === 'Tech Wizard' ? draft.techWizardSkill : name === 'Good Natured' ? draft.goodNaturedFeat : undefined,
      details: [['Source', 'Fallout starting trait']],
    })),
    fx: [], notes: draft.notes,
    allegiances: lines(draft.allegiance),
    languages: lines(draft.languages || (draft.species === 'Deathclaw' ? 'Deathclaw' : ''))
      .map(name => ({ name, literate: lines(draft.literacy).includes(name) })),
  }
}
