import { useRef, useState } from 'react'
import { rollDice } from '../../../packages/rules/dice.js'
import { applySpecialRoll, rollWithTraits, transferPoints } from '../../../packages/rules/special-rolls.js'
import { activateAbility, rollTargetCount, advanceAbilities, consumeRoll, activeAbilities } from '../../../packages/rules/activations.js'
import { activationCheck, activationChoices } from './ability-activation.js'
import { carriedWeight } from './character-inventory.js'
import { equipmentLoadout } from './equipment.js'
import { isDefending, startTotalDefense } from '../../../packages/rules/total-defense.js'

export function useRolls({ character, roster, equipment, catalog, persist, setCreationStatus }) {
  const [rolls, setRolls] = useState(() => new Map())
  const rollId = useRef(0)
  const history = rolls.get(character.id) ?? []
  const [turn, setTurn] = useState({})
  const combatChoices = turn.id === character.id ? turn.choices : undefined
  const onCombatChange = choices => setTurn({ id: character.id, choices })

  function resetTurn() {
    setTurn({})
  }

  function removeHistory() {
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
    if (result.entry.targets?.includes('initiative.check')) result.updated = { ...result.updated, initiativeCount: result.entry.result }
    replaceLatest(result.entry)
    return saveAbility(result)
  }

  function handleAbility(event) {
    if (event.type === 'total-defense') {
      const result = startTotalDefense(character)
      if (!result.error) {
        resolveRoll()
        onCombatChange({ defense: combatChoices?.defense })
      }
      return saveAbility(result)
    }
    if (isDefending(character) && ['transfer', 'count', 'start'].includes(event.type)) {
      return 'Only movement is allowed during Total Defense.'
    }
    if (event.type === 'transfer') return saveAbility(transferPoints(character, roster, event.recipient, event.amount))
    if (event.type === 'count') return saveAbility(rollTargetCount(character, event.id, recordRoll))
    const result = event.type === 'activate'
      ? activateAbility(character, roster, event, {
        roll: recordRoll,
        choices: (ability, target) => activationChoices(target, target === character ? equipment : undefined, ability),
        resolveCheck: (actor, check) => activationCheck(actor, check,
          actor === character ? equipment.activeArmor : equipmentLoadout(actor, catalog.items).activeArmor),
      })
      : advanceAbilities(character, event, recordRoll)
    const advancesTurn = ['round', 'combat', 'day', 'week'].includes(event.type)
    if (!result.error && (advancesTurn || event.id === 'core.sudden-action')) resolveRoll()
    if (!result.error && advancesTurn) resetTurn()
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
    const { targets = [] } = spec
    if (isDefending(character) && targets.some(target => /^(attack|damage)\./.test(target))) return
    if (targets.includes('damage.roll')) {
      const extras = spec.extraDice ? [{ extra: spec.extraDice, name: spec.extraName ?? 'Streetfighting' }] : []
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
    const result = recordRoll({ ...spec, interactive: true })
    if (result != null) {
      let updated = consumeRoll(character, targets)
      if (spec.scourge) updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:scourge': 1 } }
      if (spec.cleave) updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:cleave': 1 } }
      if (spec.extraDice && (!spec.extraName || spec.extraName === 'Streetfighting')) {
        updated = { ...updated, abilityUses: { ...updated.abilityUses, 'round:streetfighting': 1 } }
      }
      if (targets.includes('initiative.check')) updated = { ...updated, initiativeCount: result }
      if (updated !== character) {
        const status = persist(updated)
        if (status !== 'Saved.') setCreationStatus(status)
      }
    }
    return result
  }

  function recordRoll({ label, dice, modifier, rows = [], minimum, targets, interactive = false, onNatural, critical, multiplier, copies, strengthDamage }) {
    const outcome = rollWithTraits(character, { dice, modifier, rows, targets, critical, multiplier, copies })
    const roll = outcome?.roll
    if (!roll) return
    onNatural?.(roll.dice[0])
    const entry = {
      id: ++rollId.current, label, roll, rows: outcome.rows, minimum, targets, critical, multiplier, copies, resolved: !interactive,
      result: minimum == null ? roll.total : Math.max(minimum, roll.total),
    }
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
    history, combatChoices, onCombatChange, resetTurn, removeHistory,
    modifyRoll, handleAbility, saveAbility, sheetRoll, recordRoll, resolveRoll, customRoll,
  }
}
