import { maximumHp, maximumHpChange, savingThrow } from './character-totals.js'
import { applyNetDamage } from './damage.js'
import { injuryStatus } from './injury-recovery.js'
import { effectTarget } from './conditions.js'

// Core PDF pp. 24, 26, 75–76, 141–143, 182. Validate before rolling
// or charging AP. The player declares timing and access to the kit.
export function medicalBlocked(actor, ability, [patient]) {
  if (!patient || !Number.isSafeInteger(patient.hp)) return 'Record current HP first.'
  if (ability.medical === 'miracle') {
    if (patient.hp > -10) return 'Medical miracles require a patient at −10 HP or below.'
    if (patient.conditions?.some(row => row.kind === 'failed-miracle')) return 'A medical miracle already failed for this patient.'
    if (savingThrow(patient, 'Fortitude').modifier == null) return 'Record the patient’s Fortitude save first.'
    if (ability.saveDC === 20 && maximumHp(patient) == null) return 'Record the patient’s maximum HP first.'
    return
  }
  if (injuryStatus(patient)?.phase === 'dead') return 'Ordinary healing cannot restore a dead character.'
  if (ability.medical === 'defensive-roll') {
    if (actor.hp < 0) return 'You must be able to react to the hit.'
    return
  }
  if (ability.medical === 'surgery' && patient.conditions?.some(row => row.kind === 'surgery')) {
    return 'Wait 24 in-game hours between successful surgeries.'
  }
  if (!(patient.level > 0) || maximumHp(patient) == null) return 'Record level and maximum HP first.'
  if (!ability.restore && patient.hp >= maximumHp(patient)) return patient.name + ' cannot recover more HP.'
}

// Core PDF p. 133. Natural rolls override the adjusted total on saves.
export function passedSave(total, modifier, dc) {
  const natural = total - modifier
  return natural === 20 || (natural !== 1 && total >= dc)
}

function defensiveRoll(sheet, damage, total, modifier) {
  const success = passedSave(total, modifier, damage)
  const taken = success ? Math.floor(damage / 2) : damage
  // The player entered damage after reduction. Do not subtract armor again.
  const { hp, conditions } = applyNetDamage(sheet, taken, true)
  const remaining = sheet.hp - hp
  return {
    sheet: { ...sheet, hp, conditions },
    message: 'Reflex DC ' + damage + (success ? ' succeeded. ' : ' failed. ') +
      (taken - remaining) + ' temporary HP and ' + remaining + ' HP lost.' +
      (conditions.some(c => c.kind === 'massive-damage') ? ' Resolve massive damage in Combat.' : ''),
  }
}

function recover(sheet, healing) {
  const recovered = Math.max(0, Math.min(maximumHp(sheet) - sheet.hp, healing))
  return { sheet: { ...sheet, hp: sheet.hp + recovered }, message: sheet.name + ' recovered ' + recovered + ' HP.' }
}

function stamina(sheet, key) {
  if (!key) return recover(sheet, 2 * sheet.level)
  const { score } = sheet.abilities.find(ability => ability.key === key)
  const current = sheet.temporary[key]
  const restored = Math.min(current + 2, score)
  const updated = { ...sheet, temporary: { ...sheet.temporary, [key]: restored === score ? null : restored } }
  updated.hp += maximumHpChange(sheet, updated)
  const result = recover(updated, 2 * sheet.level)
  result.message += ' Restored ' + (restored - current) + ' ' + key + '.'
  return result
}

function surgery(sheet, ability, roll, total, failedByJinx) {
  const hours = roll({ dice: '1d4', label: 'Surgery · hours', modifier: Math.max(0, -sheet.hp) })
  if (failedByJinx || total < ability.check.dc) return { sheet, message: 'Surgery failed after ' + hours + ' h.' }
  const healing = roll({ dice: sheet.level + 'd' + (ability.healingDie ?? 6), modifier: ability.healingBonus, label: 'Surgery · healing' })
  const fatigue = Math.max(6, 24 - 2 * (total - ability.check.dc))
  const conditions = [...(sheet.conditions ?? []), {
    kind: 'surgery', name: 'Surgery', id: crypto.randomUUID(), durationMinutes: 1440,
    description: 'Wait 24 hours before another successful operation.', effects: [],
  }, {
    kind: 'surgical-fatigue', name: 'Surgical fatigue', id: crypto.randomUUID(), durationMinutes: fatigue * 60,
    description: 'No running or charging. Dismiss after ' + fatigue + ' hours.',
    effects: ['strength', 'dexterity'].map(stat => ({ op: 'add', target: 'ability.' + stat + '.score', value: -2 })),
  }]
  const result = recover({ ...sheet, conditions }, healing)
  result.message += ' Surgery took ' + hours + ' h. Fatigued for ' + fatigue + ' h.'
  return result
}

function miracle(sheet, ability, roll, total, resolveCheck, failedByJinx) {
  const { saveDC } = ability
  let message = 'Treat Injury failed. '
  if (!failedByJinx && total >= ability.check.dc) {
    const spec = resolveCheck(sheet, { save: 'Fortitude' })
    const result = roll({ ...spec, dice: '1d20', label: sheet.name + ' · Fortitude DC ' + saveDC })
    const conditions = (sheet.conditions ?? []).filter(row => !(row.kind === 'ability' && row.duration === 'roll' &&
      row.effects.some(effect => ['save.all', 'save.fortitude'].includes(effectTarget(row, effect)))))
    sheet = { ...sheet, conditions }
    message = sheet.name + ' rolled ' + result + ' vs Fortitude DC ' + saveDC + '. '
    if (passedSave(result, spec.modifier, saveDC)) {
      const hp = saveDC === 15 ? 0 : Math.min(maximumHp(sheet), roll({ dice: '1d6', label: 'Medical Miracle · HP' }))
      return { sheet: { ...sheet, hp }, message: message + 'Stabilized at ' + hp + ' HP.' }
    }
  }
  const failed = {
    id: crypto.randomUUID(), kind: 'failed-miracle', name: 'Medical miracle failed', effects: [],
    description: 'Further medical miracles cannot restore this patient. Core PDF p. 182.',
  }
  return { sheet: { ...sheet, conditions: [...(sheet.conditions ?? []), failed] }, message: message + failed.description }
}

export function resolveMedical(actor, sheet, ability, request, roll, total, resolveCheck, failedByJinx) {
  switch (ability.medical) {
    case 'defensive-roll': return defensiveRoll(sheet, Number(request.input), total, resolveCheck(actor, ability.check).modifier)
    case 'stamina': return stamina(sheet, ability.restore)
    case 'surgery': return surgery(sheet, ability, roll, total, failedByJinx)
    case 'miracle': return miracle(sheet, ability, roll, total, resolveCheck, failedByJinx)
  }
}
