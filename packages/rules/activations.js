import { nextTimingRound } from './initiative-timing.js'
import { coreActivations } from './core-activations.js'
import { effectTarget } from './conditions.js'
import { hasJinx, jinxedFailure } from './jinxed.js'
import { falloutActivations, growBonsai, rollFruit } from './fallout-activations.js'
import { actionPointLimit } from './special-rolls.js'
import { medicalBlocked, resolveMedical, passedSave } from './medical-activation.js'
import { supplementActivations, matchingCondition } from './supplement-activations.js'
import { changeConditions, chemBlock, chemicalHealing } from './chem-effects.js'
import { maximumHp } from './character-totals.js'
import { settleDelayedHit } from './damage.js'
import { combatActionBlock, totalDefenseId } from './total-defense.js'
import { actsAsDisabled, finishDisabledAction, injuryStatus, pendingAttack } from './injury-recovery.js'

export const activeAbilities = sheet => (sheet.conditions ?? []).filter(row => row.kind === 'ability')
const groupOf = ability => ability.group ?? ability.id
const usageKey = ability => ability.limit?.period + ':' + groupOf(ability)
export const used = (sheet, ability) => sheet.abilityUses?.[usageKey(ability)] ?? 0

export const spentThisRound = sheet => sheet.abilityUses?.['round:action-point'] ?? 0
export const recoveryKinds = ['medical', 'herbal', 'surgery', 'surgical-fatigue']

export function availableAbilities(character) {
  const list = [...coreActivations(character), ...falloutActivations(character), ...supplementActivations(character)]
  const guard = character.classes?.find(row => row.name === 'Bodyguard')?.levels
  if (guard >= 4) list.push({
    id: 'core.sudden-action', name: 'Sudden Action', source: 'D20 Modern - Core Rulebook.pdf · PDF p. 175',
    description: 'At the start of a round before anyone acts, raise your current initiative count.',
    duration: 'instant', limit: { period: 'day', uses: 1 }, effects: [],
    input: { label: 'Initiative increase', min: 1, max: guard },
    disabled: character.initiativeCount == null ? 'Roll Initiative first.' : undefined,
  })
  const scientist = character.classes?.find(row => row.name === 'Field Scientist')?.levels
  if (scientist >= 2) list.push({
    id: 'core.scientific-improvisation', name: 'Scientific Improvisation', source: 'D20 Modern - Core Rulebook.pdf · PDF p. 177',
    description: 'Full-round action. Choose the Craft specialty and purchase DC of a comparable reusable item. Start the timer when first used. The item cannot be repaired.',
    choice: 'craft', duration: 'combat', effects: [], cost: 1, check: { dc: 5 }, readyRounds: scientist,
    input: { label: 'Comparable purchase DC', min: 0, max: Number.MAX_SAFE_INTEGER - 5 },
  })
  return list
}

export function targetAllowed(actor, target, ability) {
  const self = actor.id === target.id
  return (ability.recipient === 'either' || (ability.recipient === 'ally' ? !self : self)) &&
    (!ability.allegiance || target.allegiances?.some(name => name.trim().toLowerCase() === ability.allegiance.trim().toLowerCase())) &&
    (!ability.targetClass || target.classes.some(c => c.name === ability.targetClass)) &&
    (!ability.targetSpecies || target.species === ability.targetSpecies)
}

function itemFor(actor, ability) {
  return actor.inventory?.find(row => row.quantity > 0 && row.carryStatus !== 'stored' &&
    (row.name === ability.requiresItem || (ability.requiresItem === 'Healing Powder' && row.catalogId === 'drugs.drug.healing-powder')))
}

// The count belongs to this attempt, even across browser reloads.
export const targetCount = (actor, ability) => actor.abilityUses?.['round:targets:' + ability.id]
export function rollTargetCount(actor, id, roll) {
  const error = combatActionBlock(actor)
  if (error) return { error }
  const ability = availableAbilities(actor).find(item => item.id === id)
  if (!ability?.targetDice || ability.disabled || targetCount(actor, ability)) return { error: 'Target roll unavailable.' }
  const count = roll({ dice: ability.targetDice, label: ability.name + ' · recipients' })
  return { updated: { ...actor, abilityUses: { ...actor.abilityUses, ['round:targets:' + id]: count } },
    message: 'Choose up to ' + count + (count === 1 ? ' ally.' : ' allies.') }
}

// Core pp. 132, 142. Tactical Aid for one other ally takes an attack
// action. The group version, including the soldier, takes a full round.
const fullRound = new Set(['extreme-effort', 'dead-aim', 'trick', 'coordinate', 'inspiration',
  'flurry-of-blows', 'lightning-shot', 'blanket-protection', 'restore-hp', 'restore-hp-mastery',
  'scientific-improvisation'].map(id => 'core.' + id))

function fullRoundAbility(actor, ability, targets) {
  if (ability.id.startsWith('core.tactical-aid-')) return targets.length > 1 || targets.includes(actor)
  return fullRound.has(ability.id) || ability.medical === 'surgery' || ability.fullRound
}

export function blocked(actor, ability, targets) {
  const actionBlock = combatActionBlock(actor)
  if (actionBlock) return actionBlock
  if (pendingAttack(actor)) return 'Finish the pending attack first.'
  if (actsAsDisabled(actor) && fullRoundAbility(actor, ability, targets)) return 'No full-round actions while disabled.'
  if (ability.disabled) return ability.disabled
  if (ability.opportunity && (actor.abilityUses?.['round:opportunity'] ?? 0) >= ability.opportunity) {
    return 'No attacks of opportunity left this round.'
  }
  if (ability.limit && used(actor, ability) >= ability.limit.uses) {
    return ability.limit.period === 'harvest' ? 'No unclaimed harvests.' : 'No uses left this ' + ability.limit.period + '.'
  }
  if (ability.cost && !(actor.actionPoints >= ability.cost)) return 'Not enough action points.'
  if (ability.cost && spentThisRound(actor) + ability.cost > actionPointLimit(actor)) return 'Action point limit reached this round.'
  if (ability.targetDice && !targetCount(actor, ability)) return 'Roll for the number of recipients first.'
  if (ability.requiresItem && !itemFor(actor, ability)) return 'Requires ' + ability.requiresItem + ' in inventory.'
  if (!targets.length || targets.length > (targetCount(actor, ability) ?? ability.maxTargets ?? 1) ||
    new Set(targets.map(t => t.id)).size !== targets.length ||
    targets.some(t => !targetAllowed(actor, t, ability))) return 'Choose eligible recipients.'
  if (ability.includeSelf && !targets.includes(actor)) return 'Include yourself in the effect.'
  if (ability.duration === 'round' && !(ability.rounds > 0)) return 'No rounds available at the current modifier.'
  if (ability.medical) {
    const reason = medicalBlocked(actor, ability, targets)
    if (reason) return reason
  }
  for (const target of targets) {
    const blocked = ability.chemical && chemBlock(target)
    if (blocked) return blocked
    if (ability.removeCondition && !matchingCondition(target, ability)) return 'No matching active condition.'
    if ((ability.heal != null || ability.healDice) && injuryStatus(target)?.phase === 'dead') return 'Ordinary healing cannot restore this patient.'
    if (!ability.fruit && activeAbilities(target).some(c => c.group === groupOf(ability))) return target.name + ' already has an active effect from this ability.'
    if (ability.patientLimit && target.conditions?.some(c => c.kind === (ability.patientLimit === 'medical' ? 'medical' : 'herbal'))) return 'Wait 24 in-game hours between treatments.'
    if ((ability.heal != null || ability.healDice) && (maximumHp(target) == null || target.hp >= maximumHp(target))) {
      return target.name + ' cannot recover more HP.'
    }
  }
}

function applyConditions(sheet, conditions) {
  return { ...sheet, ...changeConditions(sheet, conditions) }
}

// Resolve the check once, pay once, then apply the same result to each recipient.
// Source data is always rebuilt from the actor, never accepted from a save dialog.
export function activateAbility(actor, roster, request, { roll, resolveCheck, choices, nearbyJinx }) {
  let ability = availableAbilities(actor).find(item => item.id === request.id)
  if (!ability) return { error: 'This ability is not on the active sheet.' }
  const eligible = [actor, ...roster.filter(row => row.id !== actor.id)]
  const targets = ability.recipient ? (request.targets ?? []).map(id => eligible.find(t => t.id === id)) : [actor]
  if (targets.some(t => !t)) return { error: 'Recipient no longer available.' }
  const error = blocked(actor, ability, targets)
  if (error) return { error }
  if (ability.fruit) {
    if (actor.hp < -9) return { error: 'Ordinary healing cannot restore this character.' }
    ability = rollFruit(ability, roll)
  }
  const choice = ability.choice && choices(ability, targets[0]).find(c => c.target === request.choice)
  if (ability.choice && !choice) return { error: 'Choose a valid target for this ability.' }
  const { name, limit, input, cost = 0 } = ability
  if (input && (!Number.isSafeInteger(request.input) || request.input < input.min || request.input > input.max)) {
    return { error: 'Enter a valid ' + input.label.toLowerCase() + '.' }
  }
  const check = ability.choice === 'craft'
    ? { skill: choice.target.split('.')[1], dc: ability.check.dc + request.input } : ability.check
  const species = typeof request.option === 'string' ? request.option.trim() : ''
  if (ability.changeSpecies && (!species || species.toLowerCase() === ability.currentSpecies?.toLowerCase())) {
    return { error: 'Choose a different species.' }
  }
  let updated = { ...actor, actionPoints: (actor.actionPoints ?? 0) - cost }
  const uses = { ...actor.abilityUses }
  if (cost) uses['round:action-point'] = spentThisRound(actor) + cost
  if (ability.opportunity) uses['round:opportunity'] = (uses['round:opportunity'] ?? 0) + 1
  if (limit) uses[usageKey(ability)] = used(actor, ability) + 1
  if (ability.targetDice) delete uses['round:targets:' + ability.id]
  updated.abilityUses = uses
  const messages = [name + '.']
  if (cost) messages.push('Spent ' + cost + ' AP.')
  if (ability.changeSpecies) {
    updated.specialAbilities = actor.specialAbilities.map(row =>
      row.id === 'future.rule.tracer-target-species' || row.name === 'Target Species' ? { ...row, option: species } : row)
    messages.push('Selected ' + species + '.')
  }
  if (ability.id === 'core.sudden-action') {
    updated.initiativeCount += request.input
    messages.push('Initiative is now ' + updated.initiativeCount + '.')
  }
  let magnitude, total, failedByJinx
  if (check) {
    const spec = resolveCheck(actor, check)
    if (!spec || spec.modifier == null) return { error: 'The required check is unavailable.' }
    if (ability.medical === 'surgery' && !ability.carriedKit && request.externalKit !== true) {
      spec.modifier -= 4
      spec.rows = [...(spec.rows ?? []), ['Missing surgery kit', -4]]
    }
    const mounted = ability.id === 'apocalypse.feat.mounted-combat'
    const dc = mounted ? request.input + 1 : check.dc == null ? null : check.dc + targets.length * (check.perTarget ?? 0)
    const take10 = check.take10 || ability.take10
    let natural
    total = take10 ? 10 + spec.modifier : roll({ ...spec, dice: '1d20', label: name + (dc == null ? '' : ' · DC ' + dc),
      onNatural: die => { natural = die } })
    failedByJinx = check.skill && !take10 && jinxedFailure(hasJinx(actor, nearbyJinx), natural ?? total - spec.modifier)
    updated = consumeRoll(updated, spec.targets)
    messages.push('Check ' + total + (dc == null ? '.' : ' vs DC ' + dc + '.'))
    if (mounted) messages.push(!failedByJinx && total >= dc ? 'Hit negated.' : 'The mount is hit.')
    if (failedByJinx) {
      messages.push('Jinxed · automatic failure.')
      if (!ability.medical) return { updated, others: [], message: messages.join(' ') }
    }
    if (!ability.medical && dc != null) {
      const passed = check.save ? passedSave(total, spec.modifier, dc) : total >= dc
      if (!passed) return { updated, others: [], message: messages.join(' ') + ' Check failed.' }
      messages.push('Check succeeded.')
    }
    // Core PDF p. 28, Plan.
    if (ability.plan) magnitude = total >= 25 ? 3 : total >= 15 ? 2 : 1
  }
  for (const outcome of ability.outcomeDice ?? []) {
    const result = roll({ label: name + ' · ' + outcome.label, dice: outcome.dice })
    messages.push(outcome.label + ' ' + result + '.')
  }
  if (ability.requiresItem) {
    const item = itemFor(actor, ability)
    updated.inventory = actor.inventory.map(row => row === item ? { ...row, quantity: row.quantity - 1 } : row)
  }
  if (ability.effectDice) magnitude = roll({ label: name, dice: ability.effectDice })
  if (ability.actionDice) magnitude = Math.max(...Array.from({ length: ability.actionDice },
    () => roll({ label: name + ' · action die', dice: '1d6' })))
  const others = []
  for (const target of targets) {
    let sheet = target === actor ? updated : target
    if (ability.medical) {
      const result = resolveMedical(actor, sheet, ability, request, roll, total, resolveCheck, failedByJinx)
      messages.push(result.message)
      if (target === actor) updated = result.sheet
      else others.push(result.sheet)
      continue
    }
    let conditions = [...(sheet.conditions ?? [])]
    if (ability.removeCondition) {
      const match = matchingCondition(sheet, ability)
      conditions = match.kind === 'custom'
        ? conditions.map(row => row === match ? { ...row, active: false } : row)
        : conditions.filter(row => row !== match)
      messages.push('Removed ' + match.name + ' from ' + sheet.name + '.')
    }
    if (ability.heal != null || ability.healDice) {
      const healing = ability.healDice ? roll({ label: name + ' · healing', dice: ability.healDice }) : ability.heal
      const amount = ability.chemical ? chemicalHealing(sheet, healing) : healing
      const recovered = Math.max(0, Math.min(maximumHp(sheet) - sheet.hp, amount))
      sheet = { ...sheet, hp: sheet.hp + recovered }
      messages.push(sheet.name + ' recovered ' + recovered + ' HP.')
    }
    if (ability.patientLimit) conditions.push({
      id: crypto.randomUUID(), kind: ability.patientLimit === 'medical' ? 'medical' : 'herbal', name, durationMinutes: 1440, effects: [],
      description: 'This patient can receive another treatment after 24 hours.',
    })
    if (ability.duration !== 'instant') {
      const retainer = ability.knightRetainers && sheet.classes.some(c => c.name === 'Knight')
      const effects = ability.effects.map(effect => ({
        ...effect, op: 'add', target: effect.target === '$choice' ? choice.target : effect.target,
        value: magnitude != null && effect.value > 0 ? magnitude : effect.value + (retainer ? 1 : 0),
      }))
      conditions.push({
        kind: 'ability', id: crypto.randomUUID(), sourceId: ability.id, group: groupOf(ability),
        name, source: ability.source, description: ability.description, effects,
        duration: ability.duration, rounds: ability.plan ? 2 + magnitude : ability.rounds,
        readyRounds: ability.readyRounds,
        plan: ability.plan, fatigue: ability.fatigue, avoidFatigue: ability.avoidFatigue,
        extraDamageDice: ability.extraDamageDice, choice: choice?.label,
        from: target === actor ? undefined : actor.name,
      })
      if (target !== actor) messages.push('Applied to ' + target.name + '.')
    }
    sheet = applyConditions(sheet, conditions)
    if (target === actor) updated = sheet
    else others.push(sheet)
  }
  return { updated, others, message: messages.length > 1 ? messages.join(' ') : '' }
}

export function matchingRoll(sheet, targets = []) {
  return activeAbilities(sheet).filter(row => row.effects.some(e => targets.includes(effectTarget(row, e))))
}

export function consumeRoll(sheet, targets) {
  const expired = matchingRoll(sheet, targets).filter(c => c.duration === 'roll')
  return expired.length ? applyConditions(sheet, sheet.conditions.filter(c => !expired.includes(c))) : sheet
}

// Advance only the active sheet's game clock. Ordinary conditions, doses and
// the other characters' rounds remain independent. Core PDF p. 141, Future p. 21.
export function advanceAbilities(sheet, event, roll) {
  if (pendingAttack(sheet) && ['round', 'combat', 'day', 'week'].includes(event.type)) {
    sheet = finishDisabledAction(sheet, 'attack').updated
  }
  const { type, id, prevent } = event
  if (type === 'start') {
    const error = combatActionBlock(sheet)
    if (error) return { error }
  }
  if (type === 'end' && sheet.conditions?.some(row => row.id === id && row.sourceId === totalDefenseId)) {
    return { error: 'Total Defense lasts until the next round.' }
  }
  const periods = { round: ['round'], combat: ['round', 'combat'], day: ['round', 'day', 'combat'], week: ['round', 'week', 'day', 'combat'] }[type]
  const uses = Object.fromEntries(Object.entries(sheet.abilityUses ?? {}).filter(([key]) => !periods?.includes(key.split(':')[0])))
  if (type === 'day' || type === 'week') growBonsai(sheet, uses, type === 'week' ? 7 : 1)
  let actionPoints = sheet.actionPoints
  const conditions = []
  let delayedHit
  for (const row of sheet.conditions ?? []) {
    if (recoveryKinds.includes(row.kind) && ['day', 'week'].includes(type)) continue
    if (row.kind !== 'ability') {
      conditions.push(row)
      continue
    }
    // Core PDF p. 174. Ending combat does not shorten a delayed hit.
    if (row.delayedHit && !['round', 'day', 'week'].includes(type)) {
      conditions.push(row)
      continue
    }
    if (type === 'start' && row.id === id && row.readyRounds) {
      conditions.push({ ...row, duration: 'round', rounds: row.readyRounds, readyRounds: undefined })
      continue
    }
    const ticking = type === 'round' && row.duration === 'round'
    if (ticking && row.rounds > 1) {
      const rounds = row.rounds - 1
      const effects = row.plan ? row.effects.map(e => ({ ...e, value: Math.min(e.value, rounds) })) : row.effects
      conditions.push({ ...row, rounds, effects })
      continue
    }
    const combatEnd = type === 'combat' && !row.exhaustion && row.duration !== 'manual'
    if (!(ticking || combatEnd || type === 'day' || type === 'week' || (type === 'end' && row.id === id))) {
      conditions.push(row)
      continue
    }
    if (row.delayedHit) delayedHit = row.delayedHit
    if (!row.fatigue || type === 'day' || type === 'week') continue
    if (prevent && id === row.id && row.avoidFatigue) {
      if (actionPoints < 1) return { error: 'Not enough action points to avoid fatigue.' }
      if (spentThisRound(sheet) >= actionPointLimit(sheet)) return { error: 'Action point limit reached this round.' }
      uses['round:action-point'] = spentThisRound(sheet) + 1
      actionPoints--
      continue
    }
    const rounds = typeof row.fatigue === 'number' ? row.fatigue : roll({ label: 'Fatigue duration', dice: row.fatigue })
    conditions.push({
      id: crypto.randomUUID(), name: 'Fatigued', kind: 'ability', group: 'fatigue', exhaustion: true,
      duration: 'round', rounds, description: 'No running or charging. Core PDF p. 141.',
      effects: ['strength', 'dexterity'].map(stat => ({ op: 'add', target: 'ability.' + stat + '.score', value: -2 })),
    })
  }
  const updated = applyConditions({ ...sheet, abilityUses: uses, actionPoints }, conditions)
  if (periods?.includes('combat')) {
    delete updated.initiativeCount
    delete updated.initiativeModifier
    delete updated.initiativePlan
  } else if (type === 'round' && updated.initiativePlan) {
    updated.initiativePlan = nextTimingRound(updated.initiativePlan)
  }
  if (delayedHit) return settleDelayedHit(updated, delayedHit)
  return { updated }
}
