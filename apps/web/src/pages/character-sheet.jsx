import React, { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { CharacterHeader } from '../components/character-header.jsx'
import { SectionNav } from '../components/section-nav.jsx'
import { Campaign } from '../views/campaign.jsx'
import { Combat } from '../views/combat.jsx'
import { Gear } from '../views/gear.jsx'
import { Overview } from '../views/overview.jsx'
import { Progression } from '../views/progression.jsx'
import { applyCharacterEdit, browserStorage, loadCharacter, saveCharacter } from '../character-storage.js'
import { carriedWeight, prepareInventoryRow } from '../character-inventory.js'
import { fetchEquipmentCatalog } from '../equipment-catalog.js'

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
  const sheet = useRef(null)
  const View = views[location.section]

  useLayoutEffect(() => {
    if (!location.target) return
    if (location.section === 'skills' && location.target !== 'section') return
    const destination = sheet.current.querySelector(`[id="${location.target}"]`)
      ?? sheet.current.querySelector('#section-heading')
    if (destination.matches('details')) {
      destination.open = true
      destination.querySelector('summary').focus()
    } else {
      destination.focus()
    }
  }, [location])

  function navigate(section, target = 'section-heading') {
    setLocation({ section, target })
  }

  function searchFromPreview(value) {
    setQuery(value)
    setFilter('all')
    navigate('skills', 'skill-search')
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
    const updated = { ...character, inventory, carriedWeight: carriedWeight(inventory) }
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

  return (
    <div className="sheet" ref={sheet}>
      <CharacterHeader character={character} onNavigate={navigate} onEdit={edit} />
      <SectionNav active={location.section} onNavigate={navigate} />
      <main>
        <Suspense fallback={<p className="panel" role="status">Loading skills…</p>}>
          <View character={character} onNavigate={navigate} onEdit={edit} onPreviewSearch={searchFromPreview}
            query={query} filter={filter} onSearch={setQuery} onFilter={setFilter} skillsLocation={location}
            loadCatalog={loadCatalog} onAddInventory={addInventory}
            onEditInventory={editInventory} onRemoveInventory={removeInventory} onSaveSkillModifiers={saveSkillModifiers} />
        </Suspense>
      </main>
    </div>
  )
}
