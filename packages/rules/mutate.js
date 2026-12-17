import { startingFeats, startingTraits } from '../compendium/character-creation.js'
import { generalFeats } from '../compendium/feat-options.js'
import { classEntry } from './class-entry.js'
import { parseStartingFeat, prerequisiteChecks } from './starting-feats.js'
import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'
import { startingTraitOptions } from '../compendium/trait-options.js'
import { abilityModifier, originModifiers, startingTraitSkillModifiers } from './character-creation.js'

// Fallout PDF pp. 15–16, 19. Class abilities and mutations are not starting traits.
const traits = new Map(startingTraits.map(trait => [trait.name, trait]))
const sources = feat => feat.details?.find(([key]) => key === 'Source')?.[1]?.split(', ') ?? []
const proficiency = 'Simple Weapons Proficiency'
const goodNaturedFeats = startingFeats.filter(f => traits.get('Good Natured').choices[0].options.includes(f.id.split('.').at(-1)))
const label = feat => feat.option ? feat.name + ' (' + feat.option + ')' : feat.name

// A creation row may combine grants from several sources. Remove only one.
function withdraw(result, feat, source) {
  if (!feat) {
    result.errors.push('Identify the original trait award before replacing this trait.')
    return
  }
  result.lost = feat
  const grants = sources(feat)
  if (grants.length > 1) {
    grants.splice(grants.indexOf(source), 1)
    result.retained = { ...feat, details: feat.details.map(row => row[0] === 'Source' ? ['Source', grants.join(', ')] : row) }
  }
}

function remainingFeats(feats, exchange) {
  if (!exchange?.lost) return feats
  return feats.flatMap(feat => feat !== exchange.lost ? [feat] : exchange.retained ? [exchange.retained] : [])
}
export function heldTraits(character) {
  return (character.specialAbilities ?? []).filter(item => !item.classId && traits.has(item.name) &&
    (!item.id || item.id === traits.get(item.name).id))
}

export function mutate(character, skills, values = {}) {
  const held = heldTraits(character)
  const choices = []
  const errors = []
  function choose(key, label, options) {
    choices.push({ key, label, options })
    if (options.includes(values[key])) return values[key]
    errors.push('Choose ' + label.toLowerCase() + '.')
  }
  const from = choose('remove', 'Trait to replace', held.map(t => t.name))
  const available = startingTraitOptions(character.species).filter(t =>
    t.status === 'available' && !held.some(item => item.name === t.name))
  const to = choose('add', 'Replacement trait', available.map(t => t.name))
  const next = traits.get(to)
  const result = { choices, errors, from, to, grants: [], benefit: available.find(t => t.name === to)?.benefit }
  if (!from || !next) return result
  const previous = held.find(t => t.name === from)
  const replacement = { name: to, details: [['Source', 'Mutate · Fallout PDF p. 19']] }
  if (to === 'Tech Wizard') {
    const allowed = next.choices[0].options.map(key => key.replace('.', '-'))
    replacement.option = choose('skill', 'Tech Wizard skill', skills.filter(skill =>
      allowed.includes(skill.id.split('.').at(-1))).map(skill => skill.name))
  }
  const oldStats = originModifiers({}, [traits.get(from)])
  const newStats = originModifiers({}, [next])
  const defense = stats => stats.defenseTraits.reduce((sum, [, amount]) => sum + amount, 0)
  result.defense = defense(newStats) - defense(oldStats)
  result.initiative = newStats.initiative - oldStats.initiative
  result.scores = Object.entries(newStats.traitAdjustments).map(([key, amount]) =>
    [key, amount - oldStats.traitAdjustments[key]]).filter(([, change]) => change)
  result.previous = previous
  result.replacement = replacement
  const feats = character.feats
  const grantedBy = source => feats.find(feat => sources(feat).includes(source))
  const grant = (name, source) => result.grants.push({ name, details: [['Source', source]] })
  if (from === 'Ham Fisted') {
    const brawl = feats.find(f => f.name === 'Brawl' && !sources(f).length)
    if (grantedBy(from)) withdraw(result, grantedBy(from), from)
    else if (brawl) {
      const origin = choose('brawl', 'Brawl source', ['Ham Fisted only', 'Independent source'])
      if (origin === 'Ham Fisted only') withdraw(result, brawl, from)
      result.verify = true
    }
  }
  if (from === 'Good Natured') {
    const unmarked = feats.filter(f => !sources(f).length && goodNaturedFeats.some(item =>
      item.name === f.name || item.id === parseStartingFeat(f.name).feat?.id))
    const exchanged = previous.option || grantedBy(from) ||
      (character.species !== 'Deathclaw' && !feats.some(f => f.name === proficiency))
    if (exchanged) {
      const award = grantedBy(from) ?? unmarked.find(f => label(f) === previous.option)
      const selected = !award && unmarked.length && choose('bonus', 'Original Good Natured feat', unmarked.map(label))
      if (award || selected || !unmarked.length) withdraw(result, award ?? unmarked.find(f => label(f) === selected), from)
      grant(proficiency, 'Class')
    }
  }
  if (from === 'Fear the Reaper') {
    const starting = feats.filter(f => sources(f).includes('Starting feat'))
    const eligible = [...starting, ...feats.filter(f => !sources(f).length)]
    const award = previous.option ?? choose('bonus', 'Original Fear the Reaper feat', eligible.map(label))
    if (award) withdraw(result, eligible.find(f => label(f) === award), 'Starting feat')
  }
  const remaining = remainingFeats(feats, result)
  if (to === 'Ham Fisted' && !remaining.some(f => f.name === 'Brawl')) grant('Brawl', to)
  if (to === 'Good Natured' && remaining.some(f => f.name === proficiency)) {
    if (choose('proficiency', proficiency, ['Keep', 'Exchange']) === 'Exchange') {
      const simple = remaining.find(f => f.name === proficiency)
      result.traded = simple
      result.allowed = goodNaturedFeats
    }
  }
  if (to === 'Fear the Reaper') {
    result.allowed = startingFeats.filter(f => f.id !== 'fallout.feat.mutate')
    result.complication = true
    if (values.complication !== true) errors.push('Agree on a future complication with the GM.')
  }
  return result
}

export function applyExchange(character, exchange) {
  const { scores, previous, replacement, traded, lost } = exchange
  const feats = remainingFeats(character.feats, exchange).filter(f => f !== traded)
  const skills = lost?.name !== 'Living Anatomy' ? character.skills : character.skills.map(skill => {
    if (skill.name !== 'Treat Injury' || !skill.grantedRanks) return skill
    const total = checkModifier(skill.total)
    return { ...skill, ranks: skill.ranks - 1, grantedRanks: skill.grantedRanks - 1,
      ...(total === null ? {} : { total: signedModifier(total - 1) }) }
  })
  return {
    ...character, feats, skills,
    specialAbilities: character.specialAbilities.map(t => t === previous ? replacement : t),
    abilities: character.abilities.map(a => {
      const delta = scores.find(([key]) => key === a.key)?.[1]
      if (!delta) return a
      const score = a.score + delta
      return { ...a, score, mod: signedModifier(abilityModifier(score)) }
    }),
  }
}

// Compare requirements before and after so unrelated gaps in an imported sheet
// don't prevent a legal exchange. The GM checks dependencies outside the catalog.
export function checkDependencies(before, after, exchange, state, option, draft) {
  const heroes = new Set([...state.held.map(c => c.hero), option.hero])
  for (const hero of heroes) {
    if (hero.basic) continue
    const requirements = sheet => classEntry(sheet, state, { hero }, draft.facts).checks
    const original = requirements(before)
    requirements(after).forEach((check, i) => {
      if (original[i].met && !check.met) exchange.errors.push(hero.name + ' requires ' + original[i].label + '.')
    })
  }
  if (!exchange.verify && !exchange.lost && !exchange.traded && !exchange.scores.some(([, n]) => n < 0)) return
  function checks(sheet) {
    const known = new Set(sheet.feats.map(f => f.id ?? parseStartingFeat(f.name).feat?.id))
    const scores = Object.fromEntries(sheet.abilities.map(a => [a.key, a.score +
      Number(!!state.next.abilityIncreaseNumber && draft.increase === a.key)]))
    if ([...heroes].some(hero => hero.name === 'Chieftain')) scores.WIS += 2
    const context = { ...sheet, stats: { level: state.next.level, bab: option.projected.attack, scores },
      className: [...heroes].some(hero => hero.name === 'Fast') ? 'Fast' : option.hero.name,
      purchases: sheet.skills.map(({ name, ranks }) => ({ name, ranks })) }
    return item => prerequisiteChecks(item, context, known)
  }
  const oldChecks = checks(before)
  const newChecks = checks(after)
  for (const entry of after.feats) {
    const parsed = parseStartingFeat(entry.name)
    const feat = generalFeats.find(f => f.id === (entry.id ?? parsed.feat?.id))
    if (feat?.prerequisites == null) continue
    const item = { feat, option: (entry.option ?? parsed.option ?? '').toLowerCase() }
    const original = oldChecks(item)
    newChecks(item).forEach((check, i) => {
      if (original[i].met && check.met === false) exchange.errors.push(entry.name + ' requires ' + check.text + '.')
    })
  }
  exchange.verify = true
  if (!draft.exchange?.confirmed) exchange.errors.push('Confirm remaining prerequisites with the GM.')
}

export function exchangeSkillModifiers(modifiers, skills, exchange) {
  const { from, replacement } = exchange
  for (const skill of skills) {
    const existing = modifiers[skill.id] ?? []
    const changes = existing.filter(item => item.source !== from)
    changes.push(...startingTraitSkillModifiers([replacement], skill))
    if (changes.length) modifiers[skill.id] = changes
    else delete modifiers[skill.id]
  }
}
