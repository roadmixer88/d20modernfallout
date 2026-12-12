export function withdrawalSuppressed(character) {
  return character.conditions?.some(condition => condition.action === 'suppress-withdrawal') ?? false
}

export function conditionEffects(character, targets, scopeMatches = () => false) {
  const suppressed = withdrawalSuppressed(character)
  const matches = (character.conditions ?? []).flatMap(condition => {
    if (suppressed && condition.kind === 'withdrawal') return []
    return (condition.effects ?? []).filter(effect => {
      const contextual = Object.keys(effect.scope ?? {}).some(key => !key.startsWith('duration'))
      return targets.includes(effect.target) && effect.op === 'add' && Number.isSafeInteger(effect.value)
        && (!contextual || scopeMatches(effect.scope))
    }).map(effect => ({ ...effect, source: condition.name }))
  })
  return matches.filter((effect, index) => !effect.bonusType || effect.value <= 0 || !matches.some((other, otherIndex) => (
    other.target === effect.target && other.bonusType === effect.bonusType
      && (other.value > effect.value || (other.value === effect.value && otherIndex < index))
  )))
}

export function conditionRows(character, targets, scopeMatches) {
  return conditionEffects(character, targets, scopeMatches).map(({ source, value }) => [source, value])
}

export function d20ConditionRows(character, targets = [], scopeMatches) {
  return conditionRows(character, ['roll.all', 'roll.d20', ...targets], scopeMatches)
}
