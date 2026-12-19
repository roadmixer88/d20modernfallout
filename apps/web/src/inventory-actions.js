import { addictionEvent, changeConditions, endDose, startWithdrawal, takeDose } from '../../../packages/rules/chem-effects.js'
import { conditionTotal } from '../../../packages/rules/conditions.js'
import { spendTemporaryHp } from '../../../packages/rules/damage.js'
import { carriedWeight, combineDoses, linkEquipment, prepareInventoryRow, refreshCatalogGear } from './character-inventory.js'
import { equipmentSelection } from './equipment.js'
import { armorFitting } from '../../../packages/rules/armor-fitting.js'
import { combatActionBlock, isDefending } from '../../../packages/rules/total-defense.js'
import { consumableProfile } from './consumables.js'

export function inventoryActions({ character, equipment, catalog, consumables, recordRoll, persist }) {
  function saveInventory(inventory, changes = {}) {
    const updated = { ...character, ...changes, inventory, carriedWeight: carriedWeight(inventory),
      equipped: changes.equipped ?? equipmentSelection(character, inventory) }
    const message = persist(updated)
    return { ok: true, message: message === 'Saved.' ? undefined : message }
  }

  function saveEffect({ conditions, hp, message, error }) {
    if (error) return { ok: false, message: error }
    if (!conditions) return { ok: true, message }
    const actionPoints = character.actionPoints + (conditionTotal({ conditions }, 'stat.action-points')
      - conditionTotal(character, 'stat.action-points'))
    if (!Number.isSafeInteger(hp) || !Number.isSafeInteger(actionPoints)) {
      return { ok: false, message: 'Use smaller adjustments for HP and Action Points.' }
    }
    const updated = { ...character, conditions, hp, actionPoints }
    const status = persist(updated)
    return { ok: true, message: status === 'Saved.' ? message : status }
  }

  function saveCustomCondition(draft, id) {
    const current = character.conditions ?? []
    const conditions = id
      ? current.map(row => row.kind === 'custom' && row.id === id ? { ...row, ...draft } : row)
      : [...current, { ...draft, kind: 'custom', id: crypto.randomUUID() }]
    return saveEffect(changeConditions(character, conditions))
  }

  function dismissCondition(id) {
    const ending = character.conditions.find(c => c.id === id)
    if (!ending || ending.kind === 'failed-miracle') return
    if (ending.kind === 'custom') {
      return saveEffect(changeConditions(character, character.conditions.filter(row => row !== ending)))
    }
    return saveEffect(endDose(character, ending, recordRoll, equipment.activeArmor))
  }

  function updateTemporaryHp(id, rawValue) {
    const amount = Number(rawValue)
    const current = character.conditions ?? []
    const dose = current.find(condition => condition.id === id)
    if (!rawValue.trim() || !Number.isSafeInteger(amount) || amount < 0 || dose?.temporaryHp == null || amount > dose.temporaryHp) {
      return { ok: false, message: `Enter a whole number from 0 to ${dose?.temporaryHp ?? 0}.` }
    }
    const result = saveEffect(changeConditions(character, spendTemporaryHp(current, id, dose.temporaryHp - amount)))
    return { ...result, value: amount, message: result.message ?? 'Saved.' }
  }

  function addWithdrawal(sourceId, manual = true) {
    const profile = consumables.find(profile => profile.id === sourceId)
    return saveEffect(startWithdrawal(character, profile, recordRoll, { manual }))
  }

  function handleAddiction(id, event, treated) {
    const condition = character.conditions.find(c => c.id === id)
    if (event === 'withdraw') return addWithdrawal(condition.sourceId, false)
    return saveEffect(addictionEvent(character, condition, event, treated, recordRoll))
  }

  function useConsumable(id, recoveryId, herbal) {
    if (isDefending(character)) return { ok: false, message: 'Only movement is allowed during Total Defense.' }
    const item = character.inventory.find(item => item.id === id)
    const profile = item && consumableProfile(item, consumables)
    if (item?.carryStatus === 'stored') return { ok: false, message: 'Retrieve this item first.' }
    if (!profile || !item.quantity) return { ok: false, message: 'No units of this consumable are available.' }
    const { conditions, hp, error, message } = takeDose(character, profile, recordRoll, recoveryId, herbal)
    if (error) return { ok: false, message: error }
    const used = { ...item, quantity: item.quantity - 1 }
    const result = saveInventory(character.inventory.map(row => row === item ? used : row), { conditions, hp })
    // A subsequent edit replaces the row, invalidating the undo offer.
    const undoItem = profile.conditionAction === 'tracking-only' ? used : null
    return { ...result, undoItem, message: result.message ?? message }
  }

  function toggleEquipment(id, kind) {
    const messageBlocked = combatActionBlock(character)
    if (messageBlocked) return { ok: false, message: messageBlocked }
    const entry = equipment[kind]?.find(entry => entry.item.id === id)
    if (entry?.item.carryStatus === 'stored') return { ok: false, message: 'Retrieve this item first.' }
    if (!entry || entry.blocked || entry.item.quantity === 0) return { ok: false, message: 'This item cannot be equipped.' }
    const equipped = equipmentSelection(character)
    if (kind === 'armor') equipped.armorId = entry.equipped ? null : id
    else equipped.weaponIds = entry.equipped ? equipped.weaponIds.filter(weaponId => weaponId !== id)
      : [...equipped.weaponIds, id]
    const updated = { ...character, equipped }
    const message = persist(updated)
    return { ok: true, message: message === 'Saved.' ? undefined : message }
  }

  function addInventory(fields) {
    const { row, message } = prepareInventoryRow(fields)
    if (!row) return { ok: false, message }
    const id = globalThis.crypto.randomUUID()
    const inventory = combineDoses([...character.inventory, { ...row, id }])
    if (!inventory) return { ok: false, message: 'The combined dose quantity is too large.' }
    return saveInventory(inventory)
  }

  function usePrototype(resolve, id, outcome) {
    const item = character.inventory.find(row => row.id === id)
    if (!item) return { ok: false, message: 'Inventory item could not be found.' }
    const result = resolve(character, equipment?.activeArmor, item, outcome, recordRoll)
    if (result.error) return { ok: false, message: result.error }
    const saved = saveInventory(character.inventory.map(row => row === item ? result.row : row), result.changes)
    return { ...saved, message: [result.message, result.changes.hp != null && 'Disabled action · −1 HP.', saved.message].filter(Boolean).join(' ') }
  }

  function editInventory(id, fields) {
    const existing = character.inventory.find(item => item.id === id)
    if (!existing) return { ok: false, message: 'Inventory item could not be found.' }
    const { row, message } = prepareInventoryRow(fields, existing)
    if (!row) return { ok: false, message }
    const inventory = character.inventory.map(item => item.id === id ? row : item)
    const equipped = equipmentSelection(character, inventory)
    const armor = equipment?.armor?.find(entry => entry.item.id === id)
    if (armor && equipped.armorId === id && (armor.blocked ||
        armorFitting(character.species, armor.profile, row).blocked)) equipped.armorId = null
    return saveInventory(inventory, { equipped })
  }

  function removeInventory(id) {
    if (character.inventory.some(row => row.pl7Weapon && row.loaded > 0 && (row.id === id || row.pl7SourceId === id))) {
      return { ok: false, message: 'Unload the prototype before removing the weapon or its supply.' }
    }
    if (character.inventory.some(row => row.futureLoad && (row.id === id || row.futureLoad.sourceId === id))) {
      return { ok: false, message: 'Unload special rounds before removing the weapon or its reserve.' }
    }
    return saveInventory(character.inventory.filter(item => item.id !== id))
  }

  function linkInventory(id, catalogId) {
    const item = character.inventory.find(row => row.id === id)
    const profile = catalog.status === 'ready' && catalog.items.find(entry => entry.id === catalogId)
    const linked = linkEquipment(item, profile)
    if (!linked) return { ok: false, message: 'This item cannot be linked. Refresh the catalog and choose again.' }
    return saveInventory(character.inventory.map(row => row === item ? linked : row), { equipped: character.equipped })
  }

  return {
    addInventory, editInventory, removeInventory, linkInventory, toggleEquipment, useConsumable, usePrototype,
    reloadWeapon: (resolve, id, payload) => {
      const result = resolve(character, id, payload)
      if (result.error) return { ok: false, message: result.error }
      const before = character.inventory.find(row => row.id === id)
      if (before?.futureLoad && before.catalogId?.startsWith('homebrew.')) {
        const profile = catalog?.items.find(row => row.id === before.catalogId)
        if (profile) {
          const refreshed = refreshCatalogGear({ ...character, inventory: result.inventory }, new Map([[profile.id, profile]]))
          return saveInventory(refreshed.inventory, result.changes)
        }
      }
      return saveInventory(result.inventory, result.changes)
    },
    addWithdrawal, dismissCondition, saveCustomCondition, handleAddiction, updateTemporaryHp,
    onDamageChange: (conditions, hp) => saveEffect(changeConditions(character, conditions, hp)),
  }
}
