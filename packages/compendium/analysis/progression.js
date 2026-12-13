import { isDeepStrictEqual } from 'node:util'

const actionTargets = new Set(['action-points.current', 'actionPoints', 'character.actionPoints'])
const hitTargets = new Set(['hit-points.maximum', 'hitPoints', 'character.hitPoints'])

// Match the complete expression. A similar target or leading constant alone
// cannot establish the level basis, rounding or an exception to the award.
function actionPoints(value) {
  if (typeof value === 'string') {
    const match = /^(\d+) \+ floor\(character level \/ 2\)$/.exec(value)
    if (match) return { base: Number(match[1]), levelRef: 'character.level' }
  } else {
    const base = value?.args?.[0]
    for (const levelRef of ['character.level.after', 'character.level']) {
      const half = { op: 'divide', args: [{ ref: levelRef }, 2] }
      const expected = { op: 'sum', args: [base, { op: 'floor', args: [half] }] }
      if (Number.isInteger(base) && isDeepStrictEqual(value, expected)) return { base, levelRef }
    }
  }
  return null
}

function hitPoints(value, hitDie) {
  if (!/^1d\d+$/.test(hitDie)) return null
  if (value === hitDie + ' + Constitution modifier') {
    return { uncertainty: 'Text award does not specify a minimum.' }
  }
  const roll = { op: 'roll', args: [hitDie] }
  const first = { op: 'eq', args: [{ ref: 'character.level.after' }, 1] }
  const maximum = Number(hitDie.slice(2))
  const initial = { op: 'if', args: [first, maximum, roll] }
  for (const die of [roll, initial]) {
    const sum = { op: 'sum', args: [die, { ref: 'ability.constitution.modifier' }] }
    if (isDeepStrictEqual(value, { op: 'max', args: [1, sum] })) {
      return die === initial ? { minimum: 1, firstLevelMaximum: maximum } : { minimum: 1 }
    }
  }
  return null
}

export function progression(record) {
  if (record.kind !== 'class') return []
  const results = []
  for (const [index, effect] of (record.onGainLevel ?? []).entries()) {
    const { target, op, value } = effect
    const evidence = {
      trigger: 'level-gained',
      path: 'onGainLevel.' + index,
      operation: op,
      sourceTarget: target,
      formula: value,
      encoding: typeof value === 'string' ? 'text' : 'structured',
    }
    if (actionTargets.has(target)) {
      const match = actionPoints(value)
      const warnings = []
      if (!match) warnings.push('Unrecognized action point formula.')
      else if (match.levelRef !== 'character.level.after') warnings.push('Level timing is unspecified.')
      if (op !== 'add') warnings.push('Verify the ' + op + ' operation before treating it as addition.')
      results.push({
        ...evidence, mechanic: 'action-points', target: 'action-points.current',
        ...match, ...(warnings.length ? { uncertainty: warnings.join(' ') } : {}),
      })
    } else if (hitTargets.has(target)) {
      results.push({
        ...evidence, mechanic: 'hit-points', target: 'hit-points.maximum', hitDie: record.hitDie,
        ...(hitPoints(value, record.hitDie) ?? { uncertainty: 'Unrecognized hit point formula.' }),
      })
    }
  }
  // Mecha Jockey has a hit die and prose, but no explicit HP award operation.
  if (record.hitDie && !results.some(result => result.mechanic === 'hit-points')) {
    results.push({
      mechanic: 'hit-points', trigger: 'level-gained', target: 'hit-points.maximum',
      path: 'hitDie', encoding: 'hit-die', hitDie: record.hitDie,
      uncertainty: 'Hit die only. Review the class text for progression.',
    })
  }
  return results
}
