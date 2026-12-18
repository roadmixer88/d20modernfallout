import { savingThrow } from './character-totals.js'
import { featCount } from './passives.js'

// Core PDF pp. 65–66, 82, 173 and Future PDF pp. 20–21, 25.
// The defensive level check uses the full Will modifier against fear in 2277.
export function resistIntimidation(character, activeArmor) {
  const levels = (id, name) => character.classes?.find(c => c.id ? c.id === id : c.name === name)?.levels ?? 0
  if (levels('future.class.dreadnought', 'Dreadnought') >= 1 ||
      levels('past.class.frontier-marshal', 'Frontier Marshal') >= 2) return { immune: true }

  // Include automatic fear bonuses in the same stacking pass as active Will
  // modifiers. Matching source IDs prevent duplicate credits for activations.
  const conditions = []
  const automatic = new Map()
  function morale(sourceId, name, value) {
    automatic.set(name.toLowerCase(), value)
    conditions.push({ sourceId, name, kind: 'ability',
      effects: [{ op: 'add', target: 'save.will.fear', value, bonusType: 'morale' }] })
  }
  const explorer = levels('future.class.explorer', 'Ruins Explorer')
  if (explorer >= 2) morale('future.rule.explorer-resolve', 'Resolve', Math.floor(explorer / 2))
  if (levels('core.class.daredevil', 'Daredevil') >= 1) morale('core.fearless', 'Fearless', 4)
  // Past p. 81. Imported Pulp characters can have the same morale bonus.
  if (levels('past.class.flying-ace', 'Flying Ace') >= 1) morale('past.rule.flying-ace-fearless', 'Fearless', 4)

  const confident = featCount(character, 'Confident') > 0
  if (confident) automatic.set('confident', 2)
  // Older sheets may already model a feature as an untyped manual save bonus.
  // Use the automatic copy for this check so the morale stacking rule still applies.
  for (const condition of character.conditions ?? []) {
    const value = condition.kind === 'custom' && automatic.get(condition.name?.trim().toLowerCase())
    if (!value) conditions.push(condition)
    else conditions.push({ ...condition, effects: condition.effects?.filter(effect =>
      !(effect.op === 'add' && effect.value === value && ['save.all', 'save.will'].includes(effect.target))) })
  }
  const will = savingThrow({ ...character, conditions }, 'Will', { activeArmor, against: 'fear' })
  if (will.modifier === null || !Number.isSafeInteger(character.level)) return { modifier: null, rows: [] }
  const rows = [['Character level', character.level], ...will.rows]
  if (confident) rows.push(['Confident', 2])
  // Do not trigger Will-only rerolls or consume a prepared save on a level check.
  return { rows, modifier: rows.reduce((sum, [, value]) => sum + value, 0), targets: ['level.check'] }
}
