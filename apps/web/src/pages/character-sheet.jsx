import React, { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { CharacterHeader } from '../components/character-header.jsx'
import { RollHistory } from '../components/rolls.jsx'
import { checkModifier, rollDice } from '../../../../packages/rules/dice.js'
import { conditionHitPointAdjustment } from '../../../../packages/rules/ability-check.js'
import { SectionNav } from '../components/section-nav.jsx'
import { Campaign } from '../views/campaign.jsx'
import { Combat } from '../views/combat.jsx'
import { Gear } from '../views/gear.jsx'
import { Overview } from '../views/overview.jsx'
import { Progression } from '../views/progression.jsx'
import { applyCharacterEdit, browserStorage, loadCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { carriedWeight, prepareInventoryRow } from '../character-inventory.js'
import { fetchEquipmentCatalog } from '../equipment-catalog.js'
import { equipmentLoadout, equipmentSelection } from '../equipment.js'
import { consumableProfile, consumableProfiles, createCondition } from '../consumables.js'
import { useEquipmentCatalog } from '../views/equipment-catalog.jsx'
import { CharacterCreation } from './character-creation.jsx'

const Skills = lazy(() => import('../views/skills.jsx').then(module => ({ default: module.Skills })))

const views = {
  overview: Overview,
  skills: Skills,
  combat: Combat,
  gear: Gear,
  progression: Progression,
  campaign: Campaign,
}

export function CharacterSheet({ storage = browserStorage(), loadCatalog = fetchEquipmentCatalog } = {}) {
  const [character, setCharacter] = useState(() => loadCharacter(storage))
  const [location, setLocation] = useState({ section: 'overview' })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [creating, setCreating] = useState(false)
  const [creationStatus, setCreationStatus] = useState('')
  const [roster, setRoster] = useState(() => savedCharacters(storage))
  const [rolls, setRolls] = useState(() => new Map())
  const rollId = useRef(0)
  const sheet = useRef(null)
  const View = views[location.section]
  const needsCatalog = location.section === 'gear' || character.inventory.some(item =>
    item.catalogId && item.stockUnit !== 'finished-dose')
  const catalog = useEquipmentCatalog(needsCatalog && !creating ? loadCatalog : undefined)
  const equipment = equipmentLoadout(character, catalog.items)
  const consumables = consumableProfiles(catalog.items)

  useLayoutEffect(() => {
    if (creating || !location.target || !sheet.current) return
    if (location.section === 'skills' && !['section', 'create-character'].includes(location.target)) return
    const destination = sheet.current.querySelector(`[id="${location.target}"]`)
      ?? sheet.current.querySelector('#section-heading')
    if (destination?.matches('details')) {
      destination.open = true
      destination.querySelector('summary').focus()
    } else {
      destination?.focus()
    }
  }, [location, creating])

  function navigate(section, target = 'section-heading') {
    setLocation({ section, target })
  }

  function searchFromPreview(value) {
    setQuery(value)
    setFilter('all')
    navigate('skills', 'skill-search')
  }

  function recordRoll({ label, dice, modifier, rows, minimum }) {
    const roll = rollDice(dice, modifier)
    if (!roll) return
    const entry = {
      id: ++rollId.current, label, roll, rows, minimum,
      result: minimum == null ? roll.total : Math.max(minimum, roll.total),
    }
    setRolls(previous => {
      const next = new Map(previous)
      next.set(character.id, [entry, ...(previous.get(character.id) ?? [])])
      return next
    })
    return entry.result
  }

  function edit(key, rawValue) {
    const updated = { ...character, temporary: { ...character.temporary } }
    const problem = applyCharacterEdit(updated, key, rawValue)
    if (problem) return { ok: false, message: problem }

    setCharacter(updated)
    return {
      ok: true,
      message: saveCharacter(storage, updated),
      value: key.startsWith('temporary-') ? updated.temporary[key.slice('temporary-'.length)] : updated[key],
    }
  }

  function saveInventory(inventory, changes = {}) {
    const updated = { ...character, ...changes, inventory, carriedWeight: carriedWeight(inventory),
      equipped: equipmentSelection(character, inventory) }
    setCharacter(updated)
    const message = saveCharacter(storage, updated)
    return { ok: true, message: message === 'Saved.' ? undefined : message }
  }

  function saveConditions(conditions) {
    const updated = { ...character, conditions }
    setCharacter(updated)
    const message = saveCharacter(storage, updated)
    return { ok: true, message: message === 'Saved.' ? undefined : message }
  }

  function dismissCondition(id) {
    return saveConditions((character.conditions ?? []).filter(condition => condition?.id !== id))
  }

  function addWithdrawal(sourceId) {
    const profile = consumables.find(profile => profile.id === sourceId)
    if (!profile?.withdrawal || /^none\.?$/i.test(profile.withdrawal)) return { ok: false, message: 'Choose a chem with a withdrawal effect.' }
    const current = character.conditions ?? []
    if (current.some(condition => condition?.sourceId === sourceId && condition.kind === 'withdrawal')) {
      return { ok: false, message: 'That withdrawal is already tracked.' }
    }
    return saveConditions([...current, createCondition(profile, 'withdrawal')])
  }

  function useConsumable(id, recoveryId) {
    const item = character.inventory.find(item => item.id === id)
    const profile = item && consumableProfile(item, consumables)
    if (!profile || !item.quantity) return { ok: false, message: 'No units of this consumable are available.' }
    if (profile.kind === 'chem' && character.specialAbilities?.some(({ name }) => name === 'Rabid')) {
      return { ok: false, message: 'Chems have no effect on this character because of Rabid.' }
    }
    const current = character.conditions ?? []
    const recovery = profile.conditionAction === 'recover'
      ? current.find(condition => condition?.id === recoveryId && condition.kind === 'withdrawal')
      : undefined
    if (profile.conditionAction === 'recover' && !recovery) {
      return { ok: false, message: 'Choose the tracked withdrawal to treat.' }
    }

    const condition = profile.conditionAction === 'tracking-only' ? null : recovery
      ? { ...createCondition(profile, 'recovery'), name: `Recovered from ${recovery.name.replace(/ withdrawal$/, '')}`,
          sourceId: recovery.sourceId, description: profile.effect, effects: [] }
      : createCondition(profile)
    const conditions = current.filter(existing => existing && existing.id !== recovery?.id && (
      !condition || existing.sourceId !== profile.id || existing.kind === 'recovery'
    ))
    if (condition && (!recovery || !conditions.some(existing => existing.kind === 'recovery' && existing.sourceId === recovery.sourceId))) {
      conditions.push(condition)
    }

    let hp = character.hp
    let healing = 0
    for (const effect of profile.instantEffects ?? []) {
      if (effect.op !== 'add' || effect.target !== 'hp.current') continue
      healing += effect.value?.op === 'roll'
        ? (recordRoll({ label: `${profile.name} healing`, dice: effect.value.args[0], rows: [] }) ?? 0)
        : (Number.isSafeInteger(effect.value) ? effect.value : 0)
    }
    if (healing) {
      const recorded = checkModifier(character.play.find(([label]) => label === 'Max HP')?.[1])
      const max = recorded === null ? null : Math.max(character.level ?? 1,
        recorded + conditionHitPointAdjustment({ ...character, conditions }))
      hp = max === null ? hp + healing : hp + Math.min(healing, Math.max(0, max - hp))
    }
    const result = saveInventory(character.inventory.map(row => row.id === id
      ? { ...row, quantity: row.quantity - 1 }
      : row), { conditions, hp })
    return { ...result, message: result.message ?? (healing ? `Restored ${hp - character.hp} HP.` : undefined) }
  }

  function toggleEquipment(id, kind) {
    const entry = equipment[kind]?.find(entry => entry.item.id === id)
    if (!entry || entry.blocked || entry.item.quantity === 0) return { ok: false, message: 'This item cannot be equipped.' }
    const equipped = equipmentSelection(character)
    if (kind === 'armor') equipped.armorId = entry.equipped ? null : id
    else equipped.weaponIds = entry.equipped ? equipped.weaponIds.filter(weaponId => weaponId !== id)
      : [...equipped.weaponIds, id]
    const updated = { ...character, equipped }
    setCharacter(updated)
    const message = saveCharacter(storage, updated)
    return { ok: true, message: message === 'Saved.' ? undefined : message }
  }

  function addInventory(fields) {
    const { row, message } = prepareInventoryRow(fields)
    if (!row) return { ok: false, message }
    const id = globalThis.crypto.randomUUID()
    return saveInventory([...character.inventory, { ...row, id }])
  }

  function editInventory(id, fields) {
    const existing = character.inventory.find(item => item.id === id)
    if (!existing) return { ok: false, message: 'Inventory item could not be found.' }
    const { row, message } = prepareInventoryRow(fields, existing)
    if (!row) return { ok: false, message }
    return saveInventory(character.inventory.map(item => item.id === id ? row : item))
  }

  function removeInventory(id) {
    return saveInventory(character.inventory.filter(item => item.id !== id))
  }

  function saveSkillModifiers(id, entries) {
    const updated = { ...character, skillModifiers: { ...character.skillModifiers, [id]: entries } }
    setCharacter(updated)
    return saveCharacter(storage, updated)
  }

  if (creating) return <CharacterCreation onCancel={() => {
    setCreating(false)
    setLocation({ section: location.section, target: 'create-character' })
  }} onCreate={created => {
    setCreationStatus(saveCharacter(storage, created))
    setRoster(previous => [...previous.map(record => record.id === character.id ? character : record), created])
    setCharacter(created)
    setQuery('')
    setFilter('all')
    setCreating(false)
    navigate('overview')
  }} />

  return (
    <div className="sheet" ref={sheet}>
      <CharacterHeader character={character} onNavigate={navigate} onEdit={edit} />
      <div className="creation-entry">
        <button id="create-character" type="button" onClick={() => setCreating(true)}>Create character</button>
        {roster.length > 1 && <label>Active character <select value={character.id ?? ''} onChange={event => {
          const next = roster.find(record => record.id === event.target.value)
          if (!next) return
          setRoster(previous => previous.map(record => record.id === character.id ? character : record))
          setCharacter(next)
          setCreationStatus(saveCharacter(storage, next))
          navigate('overview')
        }}>
          {roster.map(record => <option key={record.id} value={record.id}>{record.id === character.id ? character.name : record.name}</option>)}
        </select></label>}
        {creationStatus && <span className="status" role="status">{creationStatus}</span>}
      </div>
      <SectionNav active={location.section} onNavigate={navigate} />
      <div className="sheet-content">
        <RollHistory entries={rolls.get(character.id) ?? []} onRoll={recordRoll} />
        <main>
          <Suspense fallback={<p className="panel" role="status">Loading skills…</p>}>
            <View character={character} onNavigate={navigate} onEdit={edit} onPreviewSearch={searchFromPreview}
              query={query} filter={filter} onSearch={setQuery} onFilter={setFilter} skillsLocation={location}
              loadCatalog={loadCatalog} onAddInventory={addInventory}
              onEditInventory={editInventory} onRemoveInventory={removeInventory} onSaveSkillModifiers={saveSkillModifiers}
              equipment={{ ...equipment, catalog }} activeArmor={equipment.activeArmor} onToggleEquipment={toggleEquipment}
              consumables={consumables} onUseConsumable={useConsumable} onAddWithdrawal={addWithdrawal} onDismissCondition={dismissCondition}
              onRoll={recordRoll} />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
