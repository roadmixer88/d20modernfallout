// Custom conditions saved before switches were introduced are already applied.
export function conditionActive(condition) {
  return condition.kind !== 'custom' || condition.active !== false
}

export function withdrawalSuppressed(character) {
  return character.conditions?.some(condition => condition.action === 'suppress-withdrawal') ?? false
}

function familiesFor(condition) {
  // Older saved doses carry a single family. Voodoo variants share bonuses
  // even in saves made before family metadata was recorded.
  if (['drugs.drug.voodoo', 'drugs.drug.voodoo-plus'].includes(condition.sourceId)) return ['voodoo']
  if (condition.families?.length) return condition.families
  return condition.family ? [condition.family] : []
}

function overlaps(a, b) {
  return (a.sourceId && a.sourceId === b.sourceId)
    || (a.effect.bonusType && a.effect.bonusType === b.effect.bonusType &&
      ((a.kind !== 'ability' && b.kind !== 'ability') || !['dodge', 'circumstance', 'untyped'].includes(a.effect.bonusType)))
    || a.families.some(family => b.families.includes(family))
}

function stackEffects(matches) {
  // Drugs in the Wasteland, campaign stacking and combinations. Compare
  // bonuses only after scope checks, once per statistic. On a tie, prefer
  // the combination dose so both of its parent families are represented.
  const bonuses = matches.filter(({ effect }) => effect.value > 0)
    .sort((a, b) => b.effect.value - a.effect.value || b.families.length - a.families.length)
  const accepted = []
  let radX = 0
  for (const candidate of bonuses) {
    const { effect, sourceId } = candidate
    if (sourceId === 'drugs.drug.rad-x' || effect.target === 'save.fortitude.bonusFromRadX') {
      // FALLOUT-23, Fallout d20 Rules pp. 52–53. Each dose retains its own
      // clock. Recalculate the capped contribution when a dose expires.
      if (radX >= 10) continue
      effect.value = Math.min(effect.value, 10 - radX)
      radX += effect.value
    } else if (accepted.some(other => overlaps(candidate, other) &&
      (effect.target === other.effect.target || ((candidate.kind === 'ability' || other.kind === 'ability') &&
        effect.bonusType && effect.bonusType === other.effect.bonusType)))) {
      continue
    }
    accepted.push(candidate)
  }

  const penalties = new Set()
  return matches.filter(candidate => {
    const { effect, sourceId, kind } = candidate
    if (effect.value > 0) return accepted.includes(candidate)
    if (!sourceId || kind !== 'consumable') return true
    const key = `${sourceId}:${effect.target}:${effect.value}`
    if (penalties.has(key)) return false
    penalties.add(key)
    return true
  }).map(candidate => candidate.effect)
}

// Resolve older saved effects consistently for roll bonuses and consumption.
export function effectTarget(condition, effect) {
  if (condition.sourceId === 'future.rule.explorer-resolve' && effect.target === 'save.all') return 'save.fear'
  if (condition.sourceId === 'core.fearless' && effect.target === 'save.will') return 'save.will.fear'
  if (condition.sourceId === 'fallout.perk.snake-eater' && effect.target === 'save.fortitude') return 'save.poison'
  if (effect.target === 'skill.check' && effect.scope?.skill) return `skill.${effect.scope.skill}.check`
  return effect.target
}

export function conditionEffects(character, targets, scopeMatches = () => false) {
  const suppressed = withdrawalSuppressed(character)
  const matches = (character.conditions ?? []).flatMap(condition => {
    if (!conditionActive(condition)) return []
    if (suppressed && condition.kind === 'withdrawal') return []
    return (condition.effects ?? []).flatMap(effect => {
      const target = effectTarget(condition, effect)
      if (!targets.includes(target) || effect.op !== 'add' || !Number.isSafeInteger(effect.value)) return []
      const contextual = Object.keys(effect.scope ?? {}).some(key => !key.startsWith('duration'))
      if (contextual && !scopeMatches(effect.scope)) return []
      return [{
        sourceId: condition.sourceId, kind: condition.kind, families: familiesFor(condition),
        effect: { ...effect, target, source: condition.name },
      }]
    })
  })
  return stackEffects(matches)
}

export function conditionRows(character, targets, scopeMatches) {
  return conditionEffects(character, targets, scopeMatches).map(({ source, value }) => [source, value])
}

export function d20ConditionRows(character, targets = [], scopeMatches) {
  return conditionRows(character, ['roll.all', 'roll.d20', ...targets], scopeMatches)
}

export function conditionTotal(character, target) {
  return conditionRows(character, [target]).reduce((sum, [, amount]) => sum + amount, 0)
}

export function abilityRollRows(character, key) {
  return d20ConditionRows(character, ['ability.check', 'ability.' + key + '.check'])
}

// Manual conditions can also affect free-form dice and non-check rolls.
// Published effects retain their existing scopes on character checks and damage.
export function manualRollModifiers(character, targets) {
  const conditions = character.conditions?.filter(condition => condition.kind === 'custom')
  const rows = conditionRows({ conditions }, ['roll.all', ...targets])
  return rows.length ? { rows, modifier: rows.reduce((sum, [, amount]) => sum + amount, 0) } : { rows }
}
