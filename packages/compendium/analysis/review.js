// Interpret only the reviewed gaps. Keep the encoded operation, path and formula
// alongside the campaign interpretation so a source edit can be audited.
const classes = new Map([
  ['apocalypse.class.lawbringer', [7, '1d8']],
  ['apocalypse.class.evolutionary', [6, '1d10']],
  ['future.class.mecha-jockey', [6, 'd10']],
  ['past.class.musketeer', [7, '1d10']],
  ['past.class.shaman', [6, '1d6']],
  ['past.class.sorcerer', [6, '1d6']],
  ['past.class.explorer', [6, '1d8']],
  ['past.class.frontier-marshal', [7, '1d10']],
  ['past.class.mesmerist', [6, '1d6']],
  ['past.class.spiritualist', [6, '1d8']],
])
const featOwners = new Set(['future.class.mecha-jockey', 'past.class.flying-ace', 'past.class.gangster'])

export function applyReview(record, fact) {
  const { uncertainty, ...source } = fact
  if (!uncertainty) return fact
  const [base, die] = classes.get(record.id) ?? []
  const reviewed = (decision, basis) => ({ ...source, ...decision, review: { sourceGap: uncertainty, basis } })
  if (base && fact.mechanic === 'action-points' && base === fact.base &&
      fact.levelRef === 'character.level' && fact.operation === (record.id.startsWith('apocalypse.') ? 'grant' : 'add')) {
    return reviewed({ effectiveLevelRef: 'character.level.after', effectiveOperation: 'add' },
      'Core PDF pp. 40–42, campaign ruleset Action-point awards and dice. Add the award at the new total level and retain unused points.')
  }
  if (die && fact.mechanic === 'hit-points' && fact.hitDie === die &&
      (fact.formula === die + ' + Constitution modifier' ||
        (record.id === 'future.class.mecha-jockey' && fact.encoding === 'hit-die'))) {
    return reviewed({ minimum: 1, effectiveOperation: 'add', modifier: 'ability.constitution.modifier' },
      'Core PDF pp. 40–42. Apply the class Hit Die plus Constitution modifier, minimum 1.' +
      (fact.encoding === 'hit-die' ? ' Mecha Jockey, Future PDF pp. 173–174.' : ''))
  }
  if (fact.mechanic === 'bonus-feats' && featOwners.has(fact.owner) && fact.requiresPrerequisites === null) {
    return reviewed({ requiresPrerequisites: true },
      'Core PDF pp. 77–78. Eligible or qualifying feats retain prerequisites. Future PDF pp. 173–174, Past PDF pp. 82–83.')
  }
  return fact
}
