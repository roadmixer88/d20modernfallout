// Search vocabulary only. Preserve the original spelling, condition and formula.
// No stacking or eligibility rule can be inferred from a missing field.
const aliases = new Map(Object.entries({
  'action-points': 'action-points.current',
  'character.action-points': 'action-points.current',
  'hp.current': 'hit-points.current',
  'hp.temporary': 'hit-points.temporary',
  'hit-points.max': 'hit-points.maximum',
  'character.darkvision-feet': 'senses.darkvision.feet',
}))
const skillChecks = new Set(('search diplomacy drive jump repair hide move-silently demolitions disable-device treat-injury ' +
  'disguise listen navigate swim pilot spot computer-use bluff sense-motive intimidate survival escape-artist tumble ' +
  'climb forgery investigate concentration').split(' '))
const events = {
  onGainLevel: 'level-gained', progression: 'class-level-row', onSelect: 'selection',
  purchaseEffects: 'purchase', onFailure: 'failure', afterEffects: 'after-effect',
  addictionEffects: 'addiction', choices: 'choice', rowEffects: 'table-row',
}
const stacking = new Set(['highest', 'sum', 'lowest-cap', 'once-per-weapon-type'])

function token(value) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[ _]+/g, '-')
}

export function normalizeEffect(effect, kind) {
  const { path, sourceTarget, operation, rawWhen, rawStacking, rawType } = effect
  const field = path.split('.')[0]
  const raw = token(sourceTarget)
  let target = aliases.get(raw) ?? raw
  if (kind === 'class' && field === 'onGainLevel') {
    if (['hit-points', 'character.hit-points'].includes(raw)) target = 'hit-points.maximum'
    if (raw === 'character.skill-points') target = 'skill-points.available'
  }
  if (kind === 'class' && field === 'progression' && /^save\.(reflex|will|fortitude)$/.test(raw)) {
    target = raw + '.base'
  }
  if (kind === 'class' && field === 'progression' && raw === 'reputation.bonus') target = 'reputation.base'
  if (operation === 'add' && raw.startsWith('skill.') && skillChecks.has(raw.slice(6))) target = raw + '.check'
  return {
    ...effect, target,
    trigger: events[field] ?? (rawWhen === 'selected' ? 'selection' : rawWhen != null ? 'conditional' : 'unspecified'),
    type: rawType ? token(rawType) : 'unspecified',
    stacking: rawStacking == null ? 'unspecified' : stacking.has(rawStacking) ? rawStacking : 'custom',
  }
}
