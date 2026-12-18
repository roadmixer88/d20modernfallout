import { leaderAttributes, sidekickLevels } from '../compendium/sidekick.js'
import { checkModifier } from './dice.js'
import { conditionTotal } from './conditions.js'
import { getAbilityCheck } from './ability-check.js'

// Past pp. 19–20, 35–36. Only Expedition Explorer grants Sidekick in 2277.
export function sidekickGrant(hero) {
  if (!hero.classes?.some(c => c.levels >= 10 && (c.id === 'past.class.explorer' || c.name === 'Expedition Explorer'))) return
  return hero.specialAbilities?.find(row => row.id === 'past.rule.explorer-sidekick' || row.name === 'Sidekick')
}

export function sidekickOffer(hero, selected = []) {
  const level = hero.level
  const recorded = checkModifier(hero.saves?.find(([label]) => label === 'Reputation')?.[1])
  const charisma = getAbilityCheck(hero, 'CHA').modifier
  if (![level, recorded, charisma].every(Number.isSafeInteger)) return
  const reputation = recorded + conditionTotal(hero, 'stat.reputation')
  const attributes = leaderAttributes.filter(row => selected.includes(row.attribute))
  const adjustment = attributes.reduce((sum, row) => sum + row.modifier, 0)
  const score = level + reputation + charisma + adjustment
  const listed = sidekickLevels[Math.max(1, Math.min(25, score)) - 1]
  return { level, reputation, charisma, adjustment, score, listed, maximum: listed && Math.min(listed, level - 1) }
}

export function recordSidekick(hero, attributes, recruit, elapsed = false) {
  const grant = sidekickGrant(hero)
  if (!grant) return { error: 'Requires Expedition Explorer level 10.' }
  const previous = grant.companion
  const selected = leaderAttributes.filter(row => attributes.includes(row.attribute)).map(row => row.attribute)
  const companion = { ...previous, attributes: selected }
  if (recruit === null) {
    if (!previous?.name) return { error: 'There is no current sidekick.' }
    delete companion.name
    delete companion.level
    companion.departed = previous.name
  } else if (recruit !== undefined) {
    if (previous?.name) return { error: 'Only one sidekick can accompany you.' }
    if (previous?.departed && !elapsed) return { error: 'Confirm the replacement interval first.' }
    const maximum = sidekickOffer(hero, selected)?.maximum
    if (!maximum || !recruit.trim()) return { error: 'Check the leader score and enter a name.' }
    companion.name = recruit.trim()
    companion.level = maximum
    delete companion.departed
  }
  return { updated: { ...hero, specialAbilities: hero.specialAbilities.map(row => row === grant ? { ...grant, companion } : row) } }
}
