import { getAbilityCheck } from './ability-check.js'
import { featCount } from './passives.js'
import { combatActionBlock } from './total-defense.js'
import { actsAsDisabled } from './injury-recovery.js'

// Future pp. 13, 193–194. Each Cybertaker selection increases the safe limit.
export function attachmentCapacity(hero, installed = hero.cyberneticAttachments ?? 0) {
  const con = getAbilityCheck(hero, 'CON').modifier
  const extra = featCount(hero, 'Cybertaker')
  const limit = con === null ? null : Math.max(0, 1 + con) + extra
  const valid = Number.isSafeInteger(installed) && installed >= 0
  return { con, extra, limit, valid, excess: valid && limit !== null ? Math.max(0, installed - limit) : null }
}

export function surgeryTerms(hero, facility) {
  const kit = hero.inventory?.some(item => item.carryStatus !== 'stored' &&
    (item.quantity ?? 1) > 0 && item.name?.trim().toLowerCase() === 'surgery kit')
  const penalties = []
  if (!featCount(hero, 'Cybernetic Surgery')) {
    penalties.push(['Missing Cybernetic Surgery', featCount(hero, 'Surgery') ? -4 : -8])
  }
  if (!kit && !facility) penalties.push(['Missing surgery kit or facility', -4])
  const blocked = combatActionBlock(hero) || (actsAsDisabled(hero) ? 'Surgery requires hours of uninterrupted work.' : '')
  return { kit, penalties, blocked }
}

// Future p. 33. Supply the automatic competence bonus through the same typed
// stacking path as a manually activated Super Cybersurgeon.
export function surgicalActor(hero) {
  if (!hero.classes?.some(row => row.name === 'Technosavant' && row.levels >= 7)) return hero
  return { ...hero, conditions: [...(hero.conditions ?? []), {
    name: 'Super Cybersurgeon', kind: 'ability',
    effects: [{ op: 'add', target: 'skill.treat-injury.check', bonusType: 'competence', value: 4 }],
  }] }
}

export function surgeryCheck(base, penalties) {
  if (!base) return
  const modifier = penalties.reduce((sum, [, value]) => sum + value, base.modifier)
  return { ...base, modifier, rows: [...base.rows, ...penalties] }
}

// Future pp. 13, 16, 193–194. A patient suffers only one injury per procedure.
export function surgeryOutcome({ total, failed = false, unsurgical = false, immune = false }) {
  if (!unsurgical && !Number.isSafeInteger(total)) return
  const success = !unsurgical && !failed && total >= 20
  const severe = unsurgical || total <= 10
  const injury = severe && !immune ? 'permanent Constitution drain'
    : severe || total <= 15 ? 'temporary Constitution damage' : null
  const fatigue = unsurgical ? null : success ? Math.max(6, 24 - 2 * (total - 20)) : 24
  return { success, injury, fatigue }
}
