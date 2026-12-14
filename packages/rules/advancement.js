import { featCount } from './passives.js'
import { abilityModifier } from './character-creation.js'
import { checkModifier } from './dice.js'

// Core PDF pp. 19, 40–42. Each level row contains the whole class contribution.
const targets = {
  attack: ['attack.base'], fortitude: ['save.fortitude.base', 'save.fortitude'],
  reflex: ['save.reflex.base', 'save.reflex'], will: ['save.will.base', 'save.will'],
  defense: ['defense.class'], reputation: ['reputation.base', 'reputation.bonus'],
}

function contribution(hero, levels) {
  const row = hero?.progression.rows.find(row => row.level === levels)
  if (!row) return null
  const values = {}
  for (const [stat, keys] of Object.entries(targets)) {
    const value = row.effects.find(effect => keys.includes(effect.target))?.value
    if (!Number.isInteger(value)) return null
    values[stat] = value
  }
  return { values, feature: row.featureChoice }
}

function combine(rows) {
  if (!rows.length || rows.some(row => !row)) return null
  return Object.fromEntries(Object.keys(targets).map(stat => [
    stat, rows.reduce((sum, row) => sum + row.values[stat], 0),
  ]))
}

export function attackSequence(bonus) {
  const sequence = [bonus]
  for (let next = bonus - 5; next > 0; next -= 5) sequence.push(next)
  return sequence
}

// Core PDF p. 40 limits one award to one level, retaining excess XP up to the next threshold.
export function recordExperience(character, catalog, value, add) {
  const { effective, threshold } = progressionState(character, catalog)
  if (threshold == null) return { error: 'No XP threshold is available.' }
  const total = add ? character.xp + value : value
  if (!Number.isSafeInteger(value) || value < 0 || !Number.isSafeInteger(total) ||
    (add && (!Number.isSafeInteger(character.xp) || !value))) {
    return { error: add ? 'Enter a positive whole award.' : 'Enter a nonnegative whole total.' }
  }
  const following = catalog.levelBenefits.find(row => row.level === effective + 2)
  const xp = following ? Math.min(total, following.xp - 1) : total
  return { xp, capped: xp < total }
}

// Core PDF p. 71. Count ranks purchased at this level even on a failed check.
export function professionGain(wealth, total, skills) {
  if (!Number.isSafeInteger(wealth) || !Number.isSafeInteger(total)) return null
  const ranks = skills.find(skill => skill.name === 'Profession')?.ranks ?? 0
  return Math.ceil(Math.floor(ranks) / 5) + Math.max(0, 1 + Math.floor((total - wealth) / 5))
}

export function progressionState(character, catalog) {
  const { classes, levelBenefits, levelAdjustment } = catalog
  const held = character.classes.map(({ id, name, levels }) => {
    const hero = classes.find(c => c.id === id) ?? classes.find(c => c.name === name || (c.basic && c.name + ' Hero' === name))
    return { hero, name, levels, row: contribution(hero, levels) }
  })
  const level = held.reduce((sum, c) => sum + c.levels, 0)
  const calculated = levelAdjustment == null ? null : level + levelAdjustment
  const mismatch = Boolean(character.species) && calculated != null && character.effectiveLevel != null &&
    character.effectiveLevel !== calculated
  const effective = mismatch ? null : character.effectiveLevel ?? calculated
  const benefits = n => levelBenefits.find(row => row.level === n)
  const threshold = effective == null ? null : benefits(effective + 1)?.xp ?? null
  const remaining = threshold == null || !Number.isSafeInteger(character.xp) ? null : Math.max(0, threshold - character.xp)
  const current = combine(held.map(c => c.row))
  const next = benefits(level + 1)
  let issue
  if (!current || held.length !== new Set(held.map(c => c.hero?.id)).size) issue = 'The recorded classes could not be matched to complete class tables.'
  else if (level !== character.level) issue = 'The recorded class levels do not add up to the character level.'
  else if (mismatch) issue = 'The recorded effective level does not match the class levels and species adjustment.'
  else if (!next || threshold == null) issue = 'No next level is available in the experience table for this character.'
  const options = issue ? [] : classes.flatMap(hero => {
    const previous = held.find(c => c.hero.id === hero.id)
    const levels = (previous?.levels ?? 0) + 1
    const row = contribution(hero, levels)
    if (!row) return []
    const projected = combine([...held.filter(c => c !== previous).map(c => c.row), row])
    return [{ hero, levels, row, projected, continuing: Boolean(previous) }]
  })
  return { held, current, level, effective, threshold, remaining, benefits: benefits(level), next, options, issue }
}

function modifier(character, key, increase) {
  const ability = character.abilities?.find(a => a.key === key)
  if (Number.isInteger(ability?.score)) return abilityModifier(ability.score + Number(key === increase))
  return key === increase ? null : checkModifier(ability?.mod)
}

// Model one award, never write to a character. Use permanent scores and the class
// being advanced, even for its first level on a multiclass character.
export function previewLevel(character, catalog, state, option, increase) {
  const { hero, levels, row, projected } = option
  const { next, level } = state
  const choice = next.abilityIncreaseNumber ? increase : undefined
  const con = modifier(character, 'CON', choice)
  const intelligence = modifier(character, 'INT', choice)
  const previousCon = modifier(character, 'CON')
  const retroactive = con === null || previousCon === null ? null : (con - previousCon) * level
  const hitDie = catalog.hitDieOverride ?? hero.hitDie
  const sides = Number(/^1?d(\d+)$/.exec(hitDie)?.[1])
  const hasTalent = name => character.talents?.some(t => t.name === name)
  const robust = hero.id === 'core.class.tough-hero' && hasTalent('Robust') ? 1 : 0
  // Fallout PDF p. 17. Brutish Hulk doubles only the rolled die on future gains.
  const dieMultiplier = featCount(character, 'Brutish Hulk') ? 2 : 1
  const gain = roll => Math.max(1, roll * dieMultiplier + con) + robust + retroactive
  const hp = Number.isInteger(sides) && con !== null && retroactive !== null
    ? { hitDie, con, robust, retroactive, ...(dieMultiplier > 1 && { dieMultiplier }), min: gain(1), max: gain(sides) } : null
  const { actionBase, skillBase, humanSkillBase } = hero.advancement ?? {}
  const actionPoints = Number.isInteger(actionBase) ? actionBase + Math.floor(next.level / 2) : null
  const learner = Math.min(3, featCount(character, 'Swift Learner'))
  const smarty = hasTalent('Smarty Pants 3') ? 2 : hasTalent('Smarty Pants 2') ? 1 : 0
  const rate = base => Number.isInteger(base) && intelligence !== null
    ? Math.max(1, base + intelligence) + learner + smarty : null
  const skillRates = !character.species && humanSkillBase != null && intelligence !== null
    ? { human: rate(humanSkillBase), other: rate(skillBase) } : null
  const skillPoints = skillRates ? null : rate(character.species === 'Human' ? humanSkillBase ?? skillBase : skillBase)
  return { levels, projected, feature: row.feature, hp, actionPoints, skillPoints, skillRates }
}
