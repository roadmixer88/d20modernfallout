import { maximumHp, maximumHpChange, savingThrow } from './character-totals.js'
export { maximumHp } from './character-totals.js'
import { applyDamage } from './damage.js'
import { injuryStatus, preserveDeath } from './injury-recovery.js'
import { conditionTotal, manualRollModifiers } from './conditions.js'
import { featCount } from './passives.js'

// Drugs in the Wasteland pp. 1–2, FALLOUT-01/06 and DRUGS-01–04.
// Each event is resolved explicitly by the player at its in-game deadline.
const reliant = character => character.specialAbilities?.some(trait => trait.name === 'Chemical Reliant')
const resistant = character => character.specialAbilities?.some(trait => trait.name === 'Chemical Resistance')
const durationFactor = character => resistant(character) ? 0.5 : 1
// Fallout pp. 15, 18, FALLOUT-49. Multiply before applying the percentile cap.
const flowerFactor = character => featCount(character, 'Flower Child') ? 0.5 : 1
const aftereffectFactor = character => durationFactor(character) * flowerFactor(character) * (reliant(character) ? 0.5 : 1)

export function addictionChance(character, base) {
  const chance = base * flowerFactor(character) * (resistant(character) ? 0.5 : 1) * (reliant(character) ? 2 : 1)
  return Math.min(100, Math.floor(chance))
}
const id = () => globalThis.crypto.randomUUID()
const phases = ['withdrawal', 'addiction', 'recovery']

// Fallout pp. 19, 52–53, FALLOUT-52. Change magnitudes only, never the shared catalog.
export function psychoticApplies(character, profile) {
  return profile?.id === 'drugs.drug.psycho' && featCount(character, 'Psychotic') > 0
}

// Fallout p. 16. Check the recipient even when a Shaman supplies the powder.
export function chemBlock(character) {
  if (character.specialAbilities?.some(item => (item.name ?? item) === 'Rabid')) {
    return 'Chems have no effect on this character because of Rabid.'
  }
}

// Fallout pp. 30–31, FALLOUT-53. The starting trait does not grant the class feature.
const glowingOne = character => character.classes?.some(c => c.name === 'Glowing One' && c.levels >= 7)
export const chemicalHealing = (character, amount) => glowingOne(character) ? Math.floor(amount * 3 / 4) : amount

export function reducedChemHealing(character, profile) {
  return profile?.kind === 'chem' && profile.instantEffects?.some(effect => effect.target === 'hp.current')
    && glowingOne(character)
}

export function changeConditions(character, conditions, hp = character.hp) {
  // Constitution changes grant or remove normal HP once, including on expiry.
  const currentDelta = conditionTotal({ conditions }, 'stat.current-hp') - conditionTotal(character, 'stat.current-hp')
  return preserveDeath(character, { conditions, hp: hp + currentDelta + maximumHpChange(character, { ...character, conditions }) })
}

function effectRoll(character, roll, target, label, dice, minimum = 0) {
  const modifiers = manualRollModifiers(character, ['roll.automatic', target])
  return roll({ label, dice, ...modifiers, ...(modifiers.rows.length ? { minimum } : {}) })
}

function save(character, name, dc, reason, roll) {
  const { modifier, rows } = savingThrow(character, name)
  if (modifier === null) return { error: 'Cannot roll ' + name + '. The recorded save is missing or invalid.' }
  const total = roll({ label: reason + ' · ' + name + ' DC ' + dc, dice: '1d20', rows, modifier,
    ...(name === 'Will' && { targets: ['save.all', 'save.will'] }) })
  const natural = total - modifier
  const passed = natural === 20 || (natural !== 1 && total >= dc)
  return { passed, message: name + ' ' + total + ' against DC ' + dc + (passed ? ' succeeded.' : ' failed.') }
}

function addiction(profile) {
  return { id: id(), sourceId: profile.id, name: profile.name + ' addiction', kind: 'addiction',
    reuseIntervalHours: profile.reuseIntervalHours, successes: 0, effects: profile.addictedEffects ?? [],
    description: profile.addictedEffects?.length ? '−5 Fortitude against radiation while addicted.' : undefined }
}

function recover(conditions, target) {
  const name = target.name.replace(/ (withdrawal|addiction)$/, '')
  return [...conditions.filter(c => c.sourceId !== target.sourceId || !phases.includes(c.kind)),
    { id: id(), sourceId: target.sourceId, kind: 'recovery', name: 'Recovered from ' + name, effects: [] }]
}

export function startWithdrawal(character, profile, roll, { manual = false } = {}) {
  if (!profile?.addictionChancePercent) return { error: 'Choose a chem with a withdrawal effect.' }
  const current = character.conditions ?? []
  const same = current.filter(c => c.sourceId === profile.id)
  if (same.some(c => c.kind === 'withdrawal')) return { error: 'That withdrawal is already tracked.' }
  const tracked = same.find(c => c.kind === 'addiction')
  if (tracked?.withdrawalStarted) return { error: 'Withdrawal already started for this dose interval.' }
  if (manual && tracked) return { error: 'Use the addiction in Overview when the reuse deadline passes.' }
  if (!manual && !tracked) return { error: 'Withdrawal requires an existing addiction.' }
  const state = tracked ?? addiction(profile)
  let durationMinutes = profile.withdrawalDurationMinutes
  let durationText = profile.withdrawalDuration
  if (profile.id === 'drugs.drug.radaway') {
    durationMinutes = effectRoll(character, roll, 'roll.duration', 'RadAway withdrawal hours', '2d6', 1) * 60
    durationText = undefined
  }
  const factor = aftereffectFactor(character)
  if (durationMinutes) durationMinutes *= factor
  if (durationText && factor !== 1) {
    durationText = durationText.replace(/\d+ hours/g, hours => {
      const count = parseInt(hours, 10) * factor
      return count + (count === 1 ? ' hour' : ' hours')
    })
  }
  const withdrawal = { id: id(), name: profile.name + ' withdrawal', kind: 'withdrawal', sourceId: profile.id,
    effects: profile.withdrawalEffects, durationMinutes, durationText,
    description: profile.id === 'drugs.drug.radaway' ? '−2 on all rolls.'
      : profile.withdrawal.replace(/\s+(?:for )?\d+ (?:HR|hours).*$/i, '') }
  if (psychoticApplies(character, profile)) {
    withdrawal.effects = withdrawal.effects.map(effect => ({ ...effect, value: Math.trunc(effect.value / 2) }))
    withdrawal.description = '−1 Strength and Dexterity.'
  }
  return changeConditions(character, [...current.filter(c => c.sourceId !== profile.id || !phases.includes(c.kind)),
    { ...state, withdrawalStarted: true }, withdrawal])
}

export function addictionEvent(character, condition, event, treated, roll) {
  const daily = event === 'daily'
  const dc = daily ? (treated ? 25 : 30) : (condition.kind === 'recovery' ? 20 : 25)
  const result = save(character, daily ? 'Fortitude' : 'Will', dc, condition.name, roll)
  if (result.error) return result
  if (!daily || !result.passed) return { message: result.message }
  const successes = condition.successes + 1
  const conditions = successes >= 5 ? recover(character.conditions, condition)
    : character.conditions.map(c => c.id === condition.id ? { ...c, successes } : c)
  return { ...changeConditions(character, conditions), message: result.message }
}

function activeDose(character, profile) {
  const dose = { id: id(), sourceId: profile.id, family: profile.family, families: profile.families,
    name: profile.name, kind: 'consumable', action: profile.conditionAction,
    description: profile.conditionText ?? profile.effect, durationMinutes: profile.durationMinutes,
    effects: profile.activeEffects ?? [] }
  if (psychoticApplies(character, profile)) {
    dose.effects = dose.effects.map(effect => ({ ...effect, value: effect.value * 2 }))
    dose.description = '+6 Strength and Dexterity, −6 Intelligence. Reduce HP damage by 10 per hit.'
  }
  if (profile.crash) {
    const durationMinutes = profile.crash.durationMinutes * aftereffectFactor(character)
    dose.crash = { ...profile.crash, durationMinutes,
      description: profile.crash.description.replace('1 hour', durationMinutes + ' minutes') }
  }
  if (['drugs.drug.healing-powder', 'drugs.drug.stimpack'].includes(profile.id)) {
    dose.durationMinutes *= aftereffectFactor(character)
  } else if (dose.durationMinutes && profile.kind === 'chem') {
    dose.durationMinutes *= durationFactor(character)
  }
  switch (profile.id) {
    case 'drugs.drug.super-stimpack':
    case 'drugs.drug.trama-pack':
      dose.loss = profile.id === 'drugs.drug.super-stimpack' ? '1d4-1' : '2d4-1'
      dose.durationMinutes = 60
      break
    case 'drugs.drug.mutie':
      dose.save = 'bleeding'
      break
    case 'drugs.drug.ultra-stimpack':
      dose.save = 'healing'
      break
  }
  return dose
}

export function takeDose(character, profile, roll, recoveryId, herbal) {
  const blocked = profile.kind === 'chem' && chemBlock(character)
  if (blocked) return { error: blocked }
  // Core pp. 142, 182. Even a temporary Constitution boost can raise HP.
  if (injuryStatus(character)?.phase === 'dead') return { error: 'A dose cannot restore a dead character.' }
  let conditions = character.conditions ?? []
  if (profile.conditionAction === 'tracking-only') return { hp: character.hp, conditions }
  if (profile.conditionAction === 'recover') {
    const target = conditions.find(c => c.id === recoveryId && ['withdrawal', 'addiction'].includes(c.kind))
    if (!target) return { error: 'Choose an addiction or withdrawal to treat.' }
    return changeConditions(character, recover(conditions, target))
  }
  if (profile.instantEffects?.some(effect => effect.target === 'hp.current') && maximumHp(character) === null) {
    return { error: 'Cannot calculate healing. The recorded maximum HP is missing or invalid.' }
  }

  const messages = []
  const dose = activeDose(character, profile)
  if (herbal && profile.id === 'drugs.drug.healing-powder') {
    if (conditions.some(c => c.kind === 'herbal')) return { error: 'Wait 24 in-game hours between Herbal Master treatments.' }
    Object.assign(dose, { name: 'Herbal Master', kind: 'herbal', durationMinutes: 1440, effects: [],
      description: 'This patient can receive another treatment after 24 hours.' })
  }
  if (profile.addictionChancePercent) {
    const chance = addictionChance(character, profile.addictionChancePercent)
    const result = effectRoll(character, roll, 'roll.addiction', profile.name + ' addiction ≤ ' + chance + '%', '1d100', 1)
    const existing = conditions.some(c => c.sourceId === profile.id && ['addiction', 'withdrawal'].includes(c.kind))
    if (existing || result <= chance) {
      conditions = conditions.filter(c => c.sourceId !== profile.id || !phases.includes(c.kind))
      conditions = [...conditions, addiction(profile)]
      messages.push(existing ? 'Reuse timer and recovery progress reset.' : profile.name + ' addiction started.')
    } else messages.push('No addiction.')
  }
  if (profile.id === 'drugs.drug.voodoo' || profile.kind !== 'chem' || dose.action === 'suppress-withdrawal') {
    conditions = conditions.filter(c => c.sourceId !== profile.id || !['crash', 'consumable'].includes(c.kind))
  }
  if (profile.id === 'drugs.drug.radaway') {
    conditions = conditions.filter(c => c.kind !== 'radiation')
    messages.push('Radiation damage cleared. Mutations remain.')
  } else conditions = [...conditions, dose]

  // Chemical Reliant shortens just the adverse part of mixed effects.
  if (reliant(character) && ['drugs.drug.mutie', 'drugs.drug.psycho'].includes(profile.id)) {
    const penalties = dose.effects.filter(effect => effect.value < 0)
    dose.effects = dose.effects.filter(effect => !penalties.includes(effect))
    const mutie = dose.save === 'bleeding'
    const scale = psychoticApplies(character, profile) ? 2 : 1
    dose.description = mutie ? '+4 Strength and Constitution. On expiry, Fortitude DC 15 or take 2d6 damage.'
      : `+${3 * scale} Strength and Dexterity. Reduce HP damage by ${5 * scale} per hit.`
    conditions.push({ ...dose, id: id(), parentId: dose.id, save: undefined, name: dose.name + ' penalties',
      effects: penalties, durationMinutes: dose.durationMinutes / 2,
      description: mutie ? '−4 Charisma and Intelligence.' : `−${3 * scale} Intelligence.` })
  }
  if (dose.durationMinutes && dose.durationMinutes !== profile.durationMinutes && profile.durationMinutes) {
    dose.description = dose.description.replace(/(?:for )?\d+ (?:hours?|HR|minutes?)/i, 'for ' + dose.durationMinutes + ' minutes')
  }

  const state = changeConditions(character, conditions)
  for (const effect of profile.instantEffects ?? []) {
    if (!['hp.current', 'hp.temporary'].includes(effect.target)) continue
    const temporary = effect.target === 'hp.temporary'
    const maximum = maximumHp({ ...character, conditions })
    const amount = effect.value?.op === 'roll'
      ? effectRoll(character, roll, temporary ? 'roll.temporary-hp' : 'roll.healing',
        profile.name + (temporary ? ' temporary HP' : ' healing'), effect.value.args[0])
      : effect.value?.ref === 'hp.maximum' && maximum !== null ? maximum - state.hp : effect.value
    if (!Number.isSafeInteger(amount)) return { error: 'Could not calculate the dose effect.' }
    if (temporary) {
      dose.temporaryHp = amount
      messages.push(profile.name + ' active for ' + dose.durationMinutes + ' minutes. Rolled ' + amount + ' temporary HP.')
    } else {
      const healing = profile.kind === 'chem' ? chemicalHealing(character, amount) : amount
      const healed = Math.max(0, Math.min(healing, maximum - state.hp))
      state.hp += healed
      messages.push('Restored ' + healed + ' HP.')
      if (dose.save === 'healing') {
        dose.healed = healed
        dose.durationMinutes = 60 * effectRoll(character, roll, 'roll.duration', 'Ultra Stimpack delay in hours', '1d6', 1)
        dose.description = 'Fortitude DC 15. Lose ' + healed + ' HP on failure or ' + Math.floor(healed / 2) + ' HP on success.'
      }
    }
  }
  return { ...state, message: messages.join(' ') }
}

export function endDose(character, ending, roll, armor) {
  const conditions = character.conditions.filter(c => c.id !== ending.id && c.parentId !== ending.id)
  if (ending.crash) conditions.push({ ...ending.crash, id: id(), kind: 'crash',
    sourceId: ending.sourceId, name: ending.name + ' crash' })
  const state = changeConditions(character, conditions)
  let loss = 0
  let message = ''
  if (ending.loss) loss = effectRoll(character, roll, 'roll.hp-loss', ending.name + ' HP loss', ending.loss)
  if (ending.save) {
    const expired = { ...character, ...state }
    const result = save(expired, 'Fortitude', 15, ending.name, roll)
    if (result.error) return result
    message = result.message
    if (ending.save === 'bleeding' && !result.passed) {
      const damage = effectRoll(expired, roll, 'roll.hp-loss', 'Mutie bleeding damage', '2d6')
      return { ...applyDamage(expired, armor, damage, false), message: message + ' Rolled ' + damage + ' damage.' }
    }
    if (ending.save === 'healing') loss = result.passed ? Math.floor(ending.healed / 2) : ending.healed
  }
  if (ending.loss || ending.save === 'healing') message += ' Lost ' + loss + ' HP.'
  return { ...state, hp: state.hp - loss, message }
}
