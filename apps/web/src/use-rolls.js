import { useRef, useState } from 'react'
import { carrying } from '../../../packages/rules/carrying.js'
import { mutationBoosts } from '../../../packages/rules/unarmed.js'
import { actsAsDisabled, finishDisabledAction, pendingAttack, reserveAttack } from '../../../packages/rules/injury-recovery.js'
import { checkModifier, rollDice } from '../../../packages/rules/dice.js'
import { hasJinx, jinxedFailure } from '../../../packages/rules/jinxed.js'
import { applySpecialRoll, rollWithTraits, transferPoints } from '../../../packages/rules/special-rolls.js'
import { activateAbility, rollTargetCount, advanceAbilities, consumeRoll, activeAbilities } from '../../../packages/rules/activations.js'
import { activationCheck, activationChoices } from './ability-activation.js'
import { carriedWeight } from './character-inventory.js'
import { equipmentLoadout } from './equipment.js'
import { combatActionBlock, startTotalDefense } from '../../../packages/rules/total-defense.js'

import { fireWeapon } from '../../../packages/rules/firearms.js'

export function useRolls({ character, roster, equipment, catalog, persist, setCreationStatus }) {
  const [rolls, setRolls] = useState(() => new Map())
  const rollId = useRef(0)
  // Keep only the current interaction, never a callback in roll history.
  const latestCheck = useRef(null)
  const history = rolls.get(character.id) ?? []
  const [nearby, setNearby] = useState({})
  const nearbyJinx = nearby[character.id] === true
  const setNearbyJinx = value => setNearby(previous => ({ ...previous, [character.id]: value }))
  const [turn, setTurn] = useState({})
  const combatChoices = turn.id === character.id ? turn.choices : undefined
  function onCombatChange(choices) {
    const last = choices?.last
    if ((last?.snareHit || last?.snare) && history[0]?.snareKey === last.id) resolveRoll()
    setTurn({ id: character.id, choices })
  }

  function resetTurn() {
    latestCheck.current = null
    setTurn({})
  }

  function removeHistory() {
    setNearbyJinx(false)
    resetTurn()
    setRolls(previous => {
      const next = new Map(previous)
      next.delete(character.id)
      return next
    })
  }

  function resolveRoll() {
    if (history[0]) replaceLatest({ ...history[0], resolved: true })
  }

  function customRoll(spec) {
    return recordRoll({ ...spec, targets: ['roll.custom'], interactive: true })
  }

  function replaceLatest(entry) {
    setRolls(previous => {
      const next = new Map(previous)
      const entries = previous.get(character.id) ?? []
      if (entries[0]?.id === entry.id) next.set(character.id, [entry, ...entries.slice(1)])
      return next
    })
  }

  function modifyRoll(id) {
    const result = applySpecialRoll(character, roster, history[0], id)
    if (result.error) return result.error
    const natural = result.entry.roll.dice[0]
    const failed = jinxedFailure(result.entry.exposed, natural)
    // A pending skill check survives switching characters. The history entry
    // keeps only its field name, never a callback tied to a former sheet.
    const field = result.entry.pendingField
    if (field) {
      if (!character[field]) return 'This check has already been resolved.'
      result.updated = { ...result.updated, [field]: { ...character[field], total: result.entry.result, failed } }
    }
    if (latestCheck.current?.id === result.entry.id) {
      // Retain the original roll inputs, but patch only the result that still
      // belongs to this attack. A target change clears its own last result.
      const unarmed = combatChoices?.unarmed
      latestCheck.current.onNatural(natural, failed, result.entry.result, {
        weapon: ({ last }) => {
          if (combatChoices?.last) onCombatChange({ ...combatChoices, last })
        },
        unarmed: ({ last, choices }) => {
          if (!unarmed?.last) return
          onCombatChange({ ...combatChoices, unarmed: { ...unarmed, last, choices: {
            ...unarmed.choices, confirmed: choices.confirmed, knockout: choices.knockout,
          } } })
        },
      })
    }
    if (result.entry.targets?.includes('initiative.check')) result.updated = { ...result.updated, initiativeCount: result.entry.result }
    replaceLatest(result.entry)
    return saveAbility(result)
  }

  function handleAbility(event) {
    if (event.type === 'finish-disabled') {
      const result = finishDisabledAction(character, event.action)
      if (!result.error) {
        resolveRoll()
        resetTurn()
      }
      return saveAbility(result)
    }
    if (event.type === 'total-defense') {
      const result = startTotalDefense(character)
      if (!result.error) {
        resolveRoll()
        onCombatChange({ defense: combatChoices?.defense, speed: combatChoices?.speed })
      }
      return saveAbility(result)
    }
    if (event.type === 'transfer') return saveAbility(transferPoints(character, roster, event.recipient, event.amount))
    if (event.type === 'count') return saveAbility(rollTargetCount(character, event.id, recordRoll))
    const result = event.type === 'activate'
      ? activateAbility(character, roster, event, {
        nearbyJinx,
        roll: recordRoll,
        choices: (ability, target) => activationChoices(target, target === character ? equipment : undefined, ability),
        resolveCheck: (actor, check) => activationCheck(actor.id === character.id ? { ...actor, combatChoices } : actor, check,
          actor === character ? equipment.activeArmor : equipmentLoadout(actor, catalog.items).activeArmor),
      })
      : advanceAbilities(character, event, recordRoll)
    const advancesTurn = ['round', 'combat', 'day', 'week'].includes(event.type)
    if (!result.error && (advancesTurn || event.id === 'core.sudden-action')) resolveRoll()
    if (!result.error && advancesTurn) resetTurn()
    if (!result.error && ['combat', 'day', 'week'].includes(event.type)) setNearbyJinx(false)
    return saveAbility(result)
  }

  function saveAbility(result) {
    if (result.error) return result.error
    const { updated, others = [] } = result
    const actor = updated.inventory === character.inventory ? updated
      : { ...updated, carriedWeight: carriedWeight(updated.inventory) }
    const status = persist(actor, others)
    return [result.message, status !== 'Saved.' && status].filter(Boolean).join(' ')
  }

  function sheetRoll(spec) {
    if (spec.snareDuration) return recordRoll({ label: spec.label, dice: '1d6', modifier: 0 })
    const { targets = [] } = spec
    // A close throw spends the attack action without an attack check.
    const attack = spec.attackAction || (targets.includes('attack.roll') && !spec.confirmation)
    const boost = attack && spec.boost && mutationBoosts(character).find(row => row.name === spec.boost && row.remaining)
    if (attack && spec.boost && !boost) return
    if ((attack || spec.shot?.suppress) && (pendingAttack(character) || carrying(character, equipment?.activeArmor).overloaded)) return
    if (spec.fastShot && character.abilityUses?.['round:fast-shot']) return
    if (combatActionBlock(character) && (attack || targets.some(target => target.startsWith('attack.') || target === 'damage.roll'))) return
    const fired = fireWeapon(character, !spec.confirmation && spec.shot)
    if (!fired) return
    if (spec.shot?.suppress) {
      if (combatActionBlock(character) || actsAsDisabled(character)) return
      const status = persist({ ...fired, carriedWeight: carriedWeight(fired.inventory),
        abilityUses: { ...fired.abilityUses, 'round:suppression': 1 } })
      setCreationStatus(status === 'Saved.' ? spec.shot.effect : status)
      return
    }
    if (targets.includes('damage.roll')) {
      const extras = spec.extraDice ? [{ extra: spec.extraDice, name: spec.extraName ?? 'Streetfighting' }] : []
      extras.push(...(spec.mutationDice ?? []))
      for (const row of activeAbilities(character)) {
        if (!row.extraDamageDice || (row.duration === 'roll' && !row.effects.some(e => targets.includes(e.target)))) continue
        extras.push({ extra: row.extraDamageDice + 'd6', name: row.name })
      }
      for (const { extra: dice, name } of extras) {
        const bonus = rollDice(dice)
        spec = { ...spec, modifier: Number(spec.modifier) + bonus.total,
          rows: [...spec.rows, [name + ' (' + dice + ' · ' + bonus.dice.join(' + ') + ')', bonus.total,
            { extraDice: dice, name }]] }
      }
    }
    let failed
    const result = recordRoll({ ...spec, interactive: true,
      onNatural: spec.pendingField ? (_, jinx) => { failed = jinx } : spec.onNatural })
    if (result != null) {
      let updated = consumeRoll(fired, targets)
      // Save pending skill outcomes with their spent effects, just as later
      // adjustments save the revised total with the points used to buy it.
      if (spec.pendingField) updated = { ...updated, [spec.pendingField]: { ...spec.pendingData, total: result, failed } }
      if (attack && actsAsDisabled(character)) updated = reserveAttack(updated)
      if (boost) updated = { ...updated, abilityUses: { ...updated.abilityUses, [boost.key]: boost.used + 1 } }
      if (spec.mutationUse) updated = { ...updated, abilityUses: { ...updated.abilityUses, ['round:' + spec.mutationUse]: 1 } }
      if (spec.fastShot) updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:fast-shot': 1 } }
      if (spec.scourge) updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:scourge': 1 } }
      if (spec.cleave) updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:cleave': 1 } }
      if (spec.extraDice && (!spec.extraName || spec.extraName === 'Streetfighting')) {
        updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:streetfighting': 1 } }
      }
      if (targets.includes('initiative.check')) updated = { ...updated, initiativeCount: result, initiativeModifier: checkModifier(spec.modifier), initiativePlan: undefined }
      if (updated !== character) {
        const status = persist(updated.inventory === character.inventory ? updated
          : { ...updated, carriedWeight: carriedWeight(updated.inventory) })
        if (status !== 'Saved.') setCreationStatus(status)
      }
    }
    return result
  }

  function recordRoll({ label, dice, modifier, rows = [], minimum, targets, interactive = false, onNatural, pendingField, critical, multiplier, copies, strengthDamage, plasma, gravityModel, snareKey }) {
    const outcome = rollWithTraits(character, { dice, modifier, rows, targets, critical, multiplier, copies })
    const roll = outcome?.roll
    if (!roll) return
    const exposed = hasJinx(character, nearbyJinx) && roll.count === 1 && roll.sides === 20 &&
      targets?.some(target => target === 'skill.check' || target === 'attack.roll')
    const entry = {
      id: ++rollId.current, label, roll, rows: outcome.rows, minimum, targets, critical, multiplier, copies, resolved: !interactive,
      exposed, pendingField, plasma, gravityModel, snareKey,
      result: minimum == null ? roll.total : Math.max(minimum, roll.total),
    }
    const failed = jinxedFailure(exposed, roll.dice[0])
    onNatural?.(roll.dice[0], failed, entry.result)
    latestCheck.current = interactive && onNatural && !pendingField ? { id: entry.id, onNatural } : null
    if (strengthDamage && character.classes?.some(c => c.name === 'Dreadnought' && c.levels >= 5)) {
      entry.knockdown = true
    }
    setRolls(previous => {
      const next = new Map(previous)
      next.set(character.id, [entry, ...(previous.get(character.id) ?? [])])
      return next
    })
    return entry.result
  }

  return {
    history, combatChoices, onCombatChange, resetTurn, removeHistory, nearbyJinx, setNearbyJinx,
    modifyRoll, handleAbility, saveAbility, sheetRoll, recordRoll, resolveRoll, customRoll,
  }
}
