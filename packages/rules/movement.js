import { carrying, loadSpeed } from './carrying.js'
import { actsAsDisabled } from './injury-recovery.js'
import { conditionActive, conditionRows } from './conditions.js'
import { signedModifier } from './skill-check.js'
import { getAbilityCheck } from './ability-check.js'
import { featCount, hasMutation } from './passives.js'

export function movementFatigue(character) {
  // Core p. 141. The exhaustion flag on temporary fatigue tracks expiry,
  // not the Exhausted condition. Ignore freeform condition names.
  const active = (character.conditions ?? []).filter(conditionActive)
  const exhausted = active.some(row => row.group === 'exhausted' || row.kind === 'exhausted')
  const fatigued = exhausted || active.some(row => row.group === 'fatigue' || row.kind === 'surgical-fatigue')
  return { exhausted, fatigued }
}

// Core PDF p. 122, FALLOUT-56. Both views use the same armor, conditions and load.
export function walkingSpeed(character, activeArmor, value) {
  const details = []
  let speed = Number(/^([0-9]+) ft$/.exec(value)?.[1])
  if (!Number.isSafeInteger(speed)) return { details }
  const load = carrying(character, activeArmor)
  const limited = load.overloaded && load.weight > 2 * load.thresholds[2] ? 0 : loadSpeed(speed, load.level)
  if (Number.isFinite(activeArmor?.speedFeet) && activeArmor.speedFeet < speed) {
    speed = activeArmor.speedFeet
    details.push([`Speed in ${activeArmor.name}`, `${speed} ft`])
  }
  const effects = conditionRows(character, ['movement.speed'])
  speed += effects.reduce((sum, [, amount]) => sum + amount, 0)
  details.push(...effects.map(([source, amount], index) => [source, `${signedModifier(amount)} ft`, index]))
  if (load.level && speed > limited) {
    speed = limited
    details.push([load.overloaded ? 'Overloaded · stagger only' : 'Encumbrance', speed + ' ft'])
  }
  const { exhausted, fatigued } = movementFatigue(character)
  if (exhausted && speed > 0 && !load.overloaded) {
    speed /= 2
    details.push(['Exhausted', speed + ' ft'])
  }
  return { speed: Math.max(0, speed), details, load, fatigued }
}

// Core PDF pp. 81, 87, 139, 144. Return distances in feet before map adjudication.
export function movementPlan(character, armor, dark = false, elapsed = 0) {
  const value = character.play?.find(([label]) => label === 'Speed')?.[1]
  const { speed, load, fatigued } = walkingSpeed(character, armor, value)
  if (speed == null) return {}
  const disabled = actsAsDisabled(character)
  if (load.overloaded || !speed) return { speed, load, disabled, fatigued }
  const blindFight = featCount(character, 'Blind-Fight') || hasMutation(character, 'Hypersensitivity')
  const move = speed * (dark ? blindFight ? 0.75 : 0.5 : 1)
  const base = { speed, load, move, double: move * 2, quarter: move / 4, disabled, fatigued }
  if (fatigued || disabled) return base
  const run = featCount(character, 'Run') > 0
  const heavy = /^heavy\b/i.test(armor?.category ?? armor?.type ?? '')
  const multiplier = (heavy ? 3 : 4) + Number(run)
  const con = getAbilityCheck(character, 'CON', armor).effectiveScore
  const check = Number.isSafeInteger(con) && con > 0 && Number.isSafeInteger(elapsed) &&
    elapsed >= con && Number.isSafeInteger(10 + elapsed - con) ? 10 + elapsed - con : null
  return { ...base, con, check,
    run: move * (load.level === 2 ? 3 : multiplier),
    featLimit: run && load.level === 2 ? move * multiplier : null }
}

// Core PDF pp. 138, 144. Count each second diagonal twice, including for range.
export function gridDistance(straight, diagonal) {
  if (![straight, diagonal].every(n => Number.isSafeInteger(n) && n >= 0)) return
  const feet = 5 * (straight + diagonal + Math.floor(diagonal / 2))
  return Number.isSafeInteger(feet) ? feet : undefined
}
