import { savingThrow } from './character-totals.js'
import { featCount, hasMutation, withoutPassiveDuplicates } from './passives.js'

// Core p. 83. Endurance is personal and distinct from shared Survival.
export function enduranceCheck(character, check) {
  if (!check || check.modifier == null || !featCount(character, 'Endurance')) return check
  const bonus = withoutPassiveDuplicates([['Endurance', 4]], check.rows)
  return bonus.length ? { ...check, modifier: check.modifier + 4, rows: [...check.rows, ...bonus] } : check
}

// Core PDF p. 75. Count the hero among the people fed.
export function fieldSurvival(character, task, input, stationary) {
  const total = Number(input)
  if (input === '' || !Number.isSafeInteger(total)) return 'Enter a whole Survival total.'
  if (task === 'Subsist') return total < 10 ? 'No food secured.' : 'People fed including you · ' + (1 + Math.floor((total - 10) / 2))
  if (task === 'Hazards') return total < 18 ? 'Resolve the hazard with the GM.' : 'Avoid getting lost or the natural hazard.'
  const { shareBonus, shareCount } = weatherSave(character, { total, movement: stationary ? 'stationary' : 'half' })
  return shareBonus ? 'Fortitude +' + shareBonus + ' · Additional people protected · ' + shareCount : 'No weather protection.'
}

// Core PDF pp. 75, 214 and CORE-59. Only the severe weather benefit is shareable.
export function weatherSave(character, { activeArmor, total, movement, temperature, extremeCold, shared, cold, heavy }) {
  const base = savingThrow(character, 'Fortitude', { activeArmor })
  const save = temperature || extremeCold ? enduranceCheck(character, base) : base
  const passed = Number.isInteger(total) && total >= 15
  const shareBonus = passed ? ({ stationary: 4, half: 2 }[movement] ?? 0) : 0
  const shareCount = shareBonus ? total - 15 : 0
  const personal = passed && (temperature || extremeCold) ? 4 : 0
  // Future p. 209. Only the wearer receives this protection.
  const coat = extremeCold && hasMutation(character, 'Thick Fur Coat')
    ? withoutPassiveDuplicates([['Thick Fur Coat', 4]], save.rows) : []
  const bonus = Math.max(personal, shareBonus, [2, 4].includes(shared) ? shared : 0)
  const clothing = heavy && (temperature || extremeCold) ? (cold || extremeCold ? 4 : -4) : 0
  const label = personal === bonus ? 'Heat or cold' : shareBonus === bonus ? 'Severe weather' : 'Shared protection'
  return {
    shareBonus, shareCount, bonus,
    modifier: save.modifier === null ? null : save.modifier + bonus + (coat[0]?.[1] ?? 0) + clothing,
    rows: [...save.rows, ...coat, ...(clothing ? [['Heavy clothing or armor', clothing]] : []),
      ...(bonus ? [['Survival · ' + label, bonus]] : [])],
    targets: ['save.all', 'save.fortitude'],
  }
}

// Core p. 214. Count prior checks, including successes.
export function weatherInterval(prior, extreme) {
  if (!Number.isSafeInteger(prior + 15) || prior < 0) return
  return { dc: 15 + prior, interval: extreme ? '10 minutes' : '1 hour', damage: extreme ? '1d6' : '1d4' }
}
