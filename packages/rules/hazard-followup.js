import { savingThrow, saveTargets } from './character-totals.js'

// Core PDF pp. 75–76. Apply successful care only to this follow-up.
// The caller confirms the check, timing and any existing condition bonus.
export function hazardSave(character, activeArmor, hazard, followup, ranks, airborne = false) {
  const inhaled = airborne && !followup
  const name = 'Fortitude'
  const save = savingThrow(character, name, { activeArmor, against: hazard, inhaled })
  const bonus = followup ? ranks : 0
  if (save.modifier === null || !Number.isSafeInteger(bonus) || bonus < 0 ||
      !Number.isSafeInteger(save.modifier + bonus)) return
  return { targets: saveTargets(name, hazard, inhaled), modifier: save.modifier + bonus,
    rows: bonus ? [...save.rows, ['Treat Injury ranks', bonus]] : save.rows }
}

// Core PDF pp. 215–216. A confirmed daily outcome excludes the exposure
// roll and any additional save against permanent drain.
export function hazardOutcome(profile, followup, success, previousSuccess, convertsDrain = false) {
  const effect = (followup ? profile.secondary : profile.initial) ?? 'the listed effect'
  if (profile.hazard === 'poison') {
    const next = followup ? 'Check the profile for lasting effects.' : 'Save again in one minute unless the profile says otherwise.'
    return (success ? 'No new effect. ' : 'Apply ' + effect + '. ') + next
  }
  if (!followup) return success ? 'No ordinary infection.' :
    'After ' + (profile.incubation ?? 'incubation') + ', apply ' + effect + '. Start daily saves one day later.'
  if (success) return previousSuccess ? 'Two consecutive daily successes. Ordinary sickness ends.' :
    'One daily success. Save again tomorrow.'
  const instruction = convertsDrain
    ? ' Ultra Immune System converts permanent drain to temporary damage. Count that point only once.'
    : ' On failure replace one point of marked damage with permanent drain.'
  const drain = effect.includes('*') ? ' For marked damage taken, make the additional save.' + instruction : ''
  return 'Apply ' + effect + '.' + drain + ' Reset the success streak and save again tomorrow.'
}
