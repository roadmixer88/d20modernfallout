import React, { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { CharacterHeader } from '../components/character-header.jsx'
import { RollHistory } from '../components/rolls.jsx'
import { rollDice } from '../../../../packages/rules/dice.js'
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

  function saveInventory(inventory) {
    const updated = { ...character, inventory, carriedWeight: carriedWeight(inventory),
      equipped: equipmentSelection(character, inventory) }
    setCharacter(updated)
    const message = saveCharacter(storage, updated)
    return { ok: true, message: message === 'Saved.' ? undefined : message }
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
        <RollHistory entries={rolls.get(character.id) ?? []} />
        <main>
          <Suspense fallback={<p className="panel" role="status">Loading skills…</p>}>
            <View character={character} onNavigate={navigate} onEdit={edit} onPreviewSearch={searchFromPreview}
              query={query} filter={filter} onSearch={setQuery} onFilter={setFilter} skillsLocation={location}
              loadCatalog={loadCatalog} onAddInventory={addInventory}
              onEditInventory={editInventory} onRemoveInventory={removeInventory} onSaveSkillModifiers={saveSkillModifiers}
              equipment={{ ...equipment, catalog }} activeArmor={equipment.activeArmor} onToggleEquipment={toggleEquipment}
              onRoll={recordRoll} />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
