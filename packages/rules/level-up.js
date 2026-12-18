import { combatStrength } from './passive-combat.js'
import { reviewAllegiances, updateOaths } from './allegiances.js'
import { creditStats, livingAnatomyRanks, passiveStatRows, restorePassives } from './passives.js'
import { applyExchange, exchangeSkillModifiers } from './mutate.js'
import { previewLevel, professionGain, progressionState, recordExperience } from './advancement.js'
import { abilityModifier } from './character-creation.js'
import { maximumHitPoints, maximumHpChange } from './character-totals.js'
import { checkModifier, diceFormula } from './dice.js'
import { levelAwards } from './level-awards.js'
import { levelTraining } from './level-training.js'
import { classEntry } from './class-entry.js'
import { advancedFeatures } from './advanced-features.js'
import { falloutFeatures } from './fallout-features.js'
import { resolveEvolutionary } from './evolutionary.js'
import { signedModifier as signed } from './skill-check.js'

// Core PDF pp. 40–41. Class features precede training, general feats follow it.
// Fallout PDF pp. 20–22. Include the new training benefits in this level's budget.
function trainingCharacter(character, option, draft) {
  const { advancement } = option.hero
  const talent = option.row.feature === 'talent' &&
    advancement.talents.find(item => item.id === draft.talent?.id)
  const bonus = /\bbonus[ -]feats?\b/i.test(option.row.feature) &&
    advancement.bonusFeats?.find(item => item.id === draft.bonus?.id)
  return {
    ...character,
    talents: talent ? [...character.talents, { name: talent.name, option: draft.talent.option }] : character.talents,
    feats: bonus ? [...character.feats, { name: bonus.name }] : character.feats,
  }
}

// Adjust recorded totals by the difference between class rows. Keep personal
// modifiers and legacy breakdowns, including gear and unexplained save bonuses.
function adjusted(stat, changes) {
  const [name, value, rows] = stat
  if (!changes || checkModifier(value) === null) return stat
  const sum = Object.values(changes).reduce((total, n) => total + n, 0)
  const amount = checkModifier(value) + sum
  const result = [name, typeof value === 'number' ? amount : signed(amount)]
  if (rows) {
    const details = rows.slice()
    for (const [label, delta] of Object.entries(changes)) {
      if (!delta) continue
      const i = details.findIndex(([key, current]) => key === label && checkModifier(current) !== null)
      if (i < 0) details.push([label, signed(delta)])
      else details[i] = [label, signed(checkModifier(details[i][1]) + delta)]
    }
    result.push(details)
  }
  return result
}

// Core PDF pp. 24–30, 85–90, Fallout PDF pp. 21–22.
function skillBonuses(character, option, rows, newTalents, windfalls) {
  const modifiers = { ...character.skillModifiers }
  function add(name, source, amount) {
    const id = rows.find(row => row.name === name)?.id
    if (id && amount) modifiers[id] = [...(modifiers[id] ?? []), { source, amount }]
  }
  if (option.hero.name === 'Smart') {
    for (const talent of character.talents.filter(t => t.name === 'Savant')) {
      const id = rows.find(row => row.name === talent.option)?.id
      if (id && modifiers[id]) modifiers[id] = modifiers[id].map(entry =>
        entry.source === 'Savant' ? { ...entry, amount: option.levels } : entry)
    }
  }
  for (const talent of newTalents) {
    if (talent.name === 'Savant') add(talent.option, talent.name, option.levels)
    if (talent.name === 'Skill Emphasis') add(talent.option, talent.name, 3)
    if (/^Wheel and Deal [12]$/.test(talent.name)) add('Barter', talent.name, 1)
  }
  add('Profession', 'Windfall', windfalls)
  return modifiers
}

function smartDefense(character) {
  if (!character.classes.some(c => c.name === 'Field Scientist')) return 0
  return Math.max(0, checkModifier(character.abilities.find(a => a.key === 'INT').mod))
}

function applyTotals(character, updated, state, option, training, hpGain, wealthGain, featureWealth, exchange, feats) {
  const delta = key => option.projected[key] - state.current[key]
  const ability = key => checkModifier(updated.abilities.find(a => a.key === key).mod) -
    checkModifier(character.abilities.find(a => a.key === key).mod)
  const dex = ability('DEX')
  const strength = combatStrength(updated) - combatStrength(character)
  const talents = updated.talents.slice(character.talents.length)
  const count = name => feats.filter(f => f.name === name).length
  const speed = talents.some(t => /Increased Speed$/.test(t.name)) ? 5 : 0
  // Core PDF pp. 166, 177–178. Fallout PDF pp. 44–45.
  const reaction = option.hero.name === 'Soldier' && option.levels === 7 ? 2 : 0
  const melee = option.row.feature === 'Melee Focus' ? 2 : 0
  const changes = {
    'Max HP': { ['Level ' + updated.level]: hpGain },
    Defense: { 'Class bonus': delta('defense'), Dexterity: dex, 'Smart Defense': smartDefense(updated) - smartDefense(character) },
    Initiative: { Dexterity: dex, 'Improved Initiative': 4 * count('Improved Initiative'), 'Improved Reaction': reaction },
    Fortitude: { 'Base save': delta('fortitude'), Constitution: ability('CON') },
    Reflex: { 'Base save': delta('reflex'), Dexterity: dex },
    Will: { 'Base save': delta('will'), Wisdom: ability('WIS') },
    'Base Attack Bonus': { Classes: delta('attack') },
    Reputation: { Classes: delta('reputation') },
    Wealth: { Profession: wealthGain, 'Class feature': featureWealth },
    Melee: { 'Base Attack Bonus': delta('attack'), Strength: strength, 'Melee Focus': melee },
    Grapple: { 'Base Attack Bonus': delta('attack'), Strength: strength },
    Ranged: { 'Base Attack Bonus': delta('attack'), Dexterity: dex },
  }
  if (exchange) {
    changes.Defense.Mutate = exchange.defense
    changes.Initiative.Mutate = exchange.initiative - (exchange.lost?.name === 'Improved Initiative' ? 4 : 0)
    for (const [stat] of character.saves) {
      for (const [name, amount] of passiveStatRows({ feats: [{ name: exchange.lost?.name }] }, stat)) {
        changes[stat][name] = -amount
      }
    }
  }
  const adjust = stat => adjusted(stat, changes[stat[0]])
  updated.play = character.play.map(stat => stat[0] === 'Speed' && speed
    ? ['Speed', String(stat[1]).replace(/^\d+/, feet => Number(feet) + speed)] : adjust(stat))
  updated.saves = creditStats(character.saves.map(adjust), { feats })
  updated.combat = character.combat.map(adjust)
  updated.hp = character.hp + maximumHpChange(character, updated)
  updated.skills = updated.skills.map(skill => {
    if (checkModifier(skill.abilityMod) === null || !skill.ability) return skill
    const change = ability(skill.ability)
    return { ...skill, abilityMod: signed(checkModifier(skill.abilityMod) + change),
      ...(checkModifier(skill.total) === null ? {} : { total: signed(checkModifier(skill.total) + change) }) }
  })
  updated.skills = livingAnatomyRanks(updated)
  updated.skillModifiers = skillBonuses(character, option, training.rows, talents, count('Windfall'))
  if (exchange) exchangeSkillModifiers(updated.skillModifiers, training.rows, exchange)
}

function raiseScore(abilities, key, amount) {
  if (!amount) return abilities
  return abilities.map(a => a.key === key
    ? { ...a, score: a.score + amount, mod: signed(abilityModifier(a.score + amount)) } : a)
}

function grantFeatures(character, state, option, draft) {
  const empty = { features: [], choices: [], errors: [], feats: [], talents: [], languages: [], replaces: [] }
  if (option.hero.basic) return empty
  const resolve = option.hero.id.startsWith('fallout.') ? falloutFeatures : advancedFeatures
  return { ...empty, ...resolve(character, state, option, draft) }
}

// Core PDF pp. 71, 74. Speaking and literacy can be learned independently.
function languageAwards(character, grants, training, draft, errors) {
  const languages = new Map()
  const key = name => name.trim().toLowerCase()
  for (const record of character.languages ?? []) {
    const item = typeof record === 'string' ? { name: record } : record
    const native = grants.nativeLiteracy && key(item.name) === 'deathclaw'
    languages.set(key(item.name), { ...item, ...(native && { literate: true }) })
  }
  for (const item of grants.languages) {
    const previous = languages.get(key(item.name))
    languages.set(key(item.name), { ...item, spoken: true, literate: !!(previous?.literate || item.literate),
      trained: previous ? previous.trained !== false : false })
  }
  training.knownLanguages = [...languages.values()]
  for (const row of training.rows.filter(row => row.language && !row.invalid)) {
    const writing = row.mode === 'literate'
    const count = Math.floor(row.ranks) - Math.floor(row.before)
    const selections = draft.languages?.filter(item => item[row.mode])
    for (let i = 0; i < count; i++) {
      const name = (selections ? selections[i]?.name : draft.features?.[row.id + '-' + i])?.trim() ?? ''
      const existing = languages.get(key(name))
      if (!name || (existing && (writing ? existing.literate : existing.spoken !== false))) {
        errors.push('Choose a new language for ' + row.name + '.')
        continue
      }
      const updated = { name, literate: false, spoken: !!existing, ...existing, [row.mode]: true, trained: true }
      languages.set(key(name), updated)
      grants.languagePurchases.push([row.name, name])
    }
  }
  return [...languages.values()]
}

// Core PDF pp. 19, 40–42. Rebuild the preview from the saved character on every
// attempt. Never apply a partial award, even if a previous draft was valid.
export function levelUp(character, catalog, draft) {
  character = restorePassives(character)
  const state = progressionState(character, catalog)
  const { next, effective, remaining, issue } = state
  const option = state.options.find(o => o.hero.id === draft.classId)
  if (!option) return { errors: [issue ?? 'Choose a class to advance.'], character: null, hpGain: null }
  const { hero, levels } = option
  const errors = []
  if (remaining !== 0) errors.push('Reach the next XP threshold before advancing.')
  if (!hero.basic) {
    const entry = classEntry(character, state, option, draft.facts)
    if (!entry.eligible) errors.push(...entry.checks.filter(check => !check.met).map(check => check.label))
  }
  const increase = next.abilityIncreaseNumber ? draft.increase : undefined
  if (next.abilityIncreaseNumber && !character.abilities.some(a => a.key === increase && Number.isInteger(a.score))) {
    errors.push('Choose an ability to increase.')
  }
  if (!Number.isSafeInteger(character.hp) || !Number.isSafeInteger(character.actionPoints) ||
    maximumHitPoints(character).base === null) errors.push('Check the recorded HP and action points.')
  const { hp, actionPoints, feature } = previewLevel(character, catalog, state, option, increase)
  const sides = hp && diceFormula(hp.hitDie)?.sides
  if (!sides || !Number.isInteger(actionPoints)) errors.push('Hit Die or action point award unavailable.')
  const roll = draft.hpRoll
  const validRoll = sides && Number.isInteger(roll) && roll >= 1 && roll <= sides
  if (sides && !validRoll) errors.push('Enter a Hit Die result from 1 to ' + sides + '.')
  const grants = grantFeatures(character, state, option, draft)
  const evolution = resolveEvolutionary(character, grants, draft, catalog)
  errors.push(...grants.errors)
  const specialAbilities = [
    ...character.specialAbilities.filter(f => !grants.replaces.includes(f.id)),
    ...grants.features.map(f => ({ ...f, classId: hero.id, classLevel: levels })),
  ]
  const promoted = {
    ...character, ...evolution, specialAbilities,
    feats: [...character.feats, ...grants.feats],
    talents: [...character.talents, ...grants.talents],
    abilities: raiseScore(character.abilities, 'INT', grants.intelligenceGain),
  }
  const student = trainingCharacter(promoted, option, draft)
  const { skillPoints: basePoints, skillRates } = previewLevel(student, catalog, state, option, increase)
  const skillPoints = skillRates && ['human', 'other'].includes(draft.skillRate)
    ? skillRates[draft.skillRate] : basePoints
  const training = levelTraining(student, state, option, skillPoints, draft.purchases)
  grants.languagePurchases = []
  promoted.languages = languageAwards(character, grants, training, draft, errors)
  // Class feature gains precede the Profession check (Core PDF pp. 40–42, 178, 185 and Future PDF p. 18).
  const featureWealth = /^(Royalty|Stipend)$/i.test(feature) ? 4 : /^(Minor|Major) breakthrough$/i.test(feature) ? 3 : 0
  const previousWealth = checkModifier(character.saves.find(([name]) => name === 'Wealth')?.[1])
  const wealth = previousWealth == null ? null : previousWealth + featureWealth
  const wealthGain = wealth === null ? 0 : professionGain(wealth, draft.profession, training.skills)
  if (!Number.isSafeInteger(wealthGain) || wealthGain < 0) errors.push('Resolve the Profession check for Wealth.')
  const abilities = raiseScore(promoted.abilities, increase, increase ? 1 : 0)
  if (draft.allegiance !== undefined) {
    const scores = Object.fromEntries(abilities.map(({ key, score }) => [key, score]))
    const pledge = reviewAllegiances(draft.allegiance, scores, character.allegiances ?? [])
    if (pledge.error) errors.push(pledge.error)
    else Object.assign(promoted, updateOaths(promoted, pledge.names))
  }
  const awards = levelAwards({ ...promoted, skills: training.skills }, state, option, draft, training.rows)
  const { exchange } = awards
  const awarded = { ...promoted, skills: training.skills, abilities, feats: awards.feats, talents: awards.talents }
  const final = exchange?.replacement ? applyExchange(awarded, exchange) : awarded
  if (exchange?.replacement) {
    if (final.abilities.some(a => a.score < 1)) errors.push('Each adjusted ability score must be at least 1.')
    if (draft.allegiance !== undefined && !errors.length) {
      const scores = Object.fromEntries(final.abilities.map(({ key, score }) => [key, score]))
      const pledge = reviewAllegiances(draft.allegiance, scores, character.allegiances ?? [])
      if (pledge.error) errors.push(pledge.error)
    }
  }
  errors.push(...training.errors, ...awards.errors)
  const robust = awards.talents.slice(character.talents.length).some(t => t.name === 'Robust') ? levels : hp?.robust
  const feats = awards.feats.slice(character.feats.length)
  const toughness = feats.filter(f => f.name === 'Toughness').length -
    Number(exchange?.lost?.name === 'Toughness')
  const hpGain = validRoll ? Math.max(1, roll * (hp.dieMultiplier ?? 1) + hp.con) + hp.retroactive + robust + 3 * toughness : null
  const review = { errors, hpGain, budget: skillPoints, student, training, slots: awards.slots, wealth, wealthGain, grants, exchange }
  if (errors.length) return { ...review, character: null }

  const classes = character.classes.map((item, i) =>
    state.held[i].hero.id === hero.id ? { ...item, levels } : item)
  if (!option.continuing) classes.push({ id: hero.id, name: hero.name, levels })
  const { xp } = recordExperience(character, catalog, character.xp, false)
  const updated = {
    ...final, classes, classBonuses: option.projected, xp, level: next.level, effectiveLevel: effective + 1,
    actionPoints: character.actionPoints + actionPoints,
    rankCaps: { class: next.classSkillMaxRanks, crossClass: next.crossClassSkillMaxRanks },
    advancementHistory: [...(character.advancementHistory ?? []), {
      level: next.level, className: hero.name, classLevel: levels, increase,
      hpRoll: roll, hpGain, actionPoints, skillPoints, wealthGain, xp,
      ...(!hero.basic && { features: grants.features.map(f => f.name), facts: draft.facts }),
    }],
  }
  applyTotals(character, updated, state, option, training, hpGain, wealthGain, featureWealth, exchange, feats)
  if (!Number.isSafeInteger(updated.actionPoints) || !Number.isSafeInteger(updated.hp)) {
    return { ...review, errors: ['Check current HP and action points. The new total is too large to save.'], character: null }
  }
  return { ...review, character: updateOaths(updated, updated.allegiances) }
}
