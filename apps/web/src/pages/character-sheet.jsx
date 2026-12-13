import React, { useLayoutEffect, useRef, useState } from 'react'
import { useCatalog } from '../catalog.js'
import { CharacterHeader } from '../components/character-header.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import { RollHistory } from '../components/rolls.jsx'
import { rollDice } from '../../../../packages/rules/dice.js'
import { addictionEvent, changeConditions, endDose, startWithdrawal, takeDose } from '../../../../packages/rules/chem-effects.js'
import { maximumHpChange } from '../../../../packages/rules/character-totals.js'
import { conditionTotal } from '../../../../packages/rules/conditions.js'
import { spendTemporaryHp } from '../../../../packages/rules/damage.js'
import { SectionNav } from '../components/section-nav.jsx'
import { Campaign } from '../views/campaign.jsx'
import { Combat } from '../views/combat.jsx'
import { Gear } from '../views/gear.jsx'
import { Overview } from '../views/overview.jsx'
import { Progression } from '../views/progression.jsx'
import { applyCharacterEdit, browserStorage, loadCharacter, refreshStoredGear, removeSavedCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { carriedWeight, combineDoses, linkEquipment, prepareInventoryRow, refreshCatalogGear } from '../character-inventory.js'
import { fetchEquipmentCatalog } from '../equipment-catalog.js'
import { equipmentLoadout, equipmentSelection } from '../equipment.js'
import { consumableProfile, consumableProfiles } from '../consumables.js'
import { Catalog } from '../views/equipment-catalog.jsx'
import { RulesCompendium } from '../views/rules-compendium.jsx'
import { CharacterCreation } from './character-creation.jsx'
import { Skills } from '../views/skills.jsx'

const views = {
  overview: Overview,
  skills: Skills,
  combat: Combat,
  gear: Gear,
  progression: Progression,
  campaign: Campaign,
  catalog: Catalog,
  rules: RulesCompendium,
}

export function CharacterSheet({ storage = browserStorage(), loadCatalog = fetchEquipmentCatalog } = {}) {
  const [character, setCharacter] = useState(() => loadCharacter(storage))
  const [location, setLocation] = useState({ section: 'overview' })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [creating, setCreating] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [creationStatus, setCreationStatus] = useState('')
  const [roster, setRoster] = useState(() => savedCharacters(storage))
  const [gearNotice, setGearNotice] = useState('')
  const [rolls, setRolls] = useState(() => new Map())
  const rollId = useRef(0)
  const sheet = useRef(null)
  const View = views[location.section]
  const needsCatalog = ['gear', 'catalog'].includes(location.section) || character.inventory.some(item =>
    item.catalogId && item.stockUnit !== 'finished-dose') ||
    roster.some(record => record.inventory.some(item => item.catalogId?.startsWith('homebrew.')))
  const catalog = useCatalog(needsCatalog && !creating ? loadCatalog : undefined)
  const equipment = equipmentLoadout(character, catalog.items)
  const consumables = consumableProfiles(catalog.items)

  useLayoutEffect(() => {
    if (catalog.status !== 'ready') return
    const profiles = new Map(catalog.items.filter(item => item.id.startsWith('homebrew.')).map(item => [item.id, item]))
    if (!profiles.size) return
    const notices = []
    const updated = refreshCatalogGear(character, profiles, notices)
    const members = roster.map(record => record.id === character.id ? updated : refreshCatalogGear(record, profiles, notices))
    if (updated === character && members.every((member, i) => member === roster[i])) return
    setCharacter(updated)
    setRoster(members)
    const warning = refreshStoredGear(storage, profiles)
    if (warning) notices.push(warning)
    if (notices.length) setGearNotice(notices.join(' '))
  }, [catalog.status, catalog.items, storage])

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

    if (key === 'temporary-CON') updated.hp += maximumHpChange(character, updated)
    setCharacter(updated)
    return {
      ok: true,
      message: saveCharacter(storage, updated),
      value: key.startsWith('temporary-') ? updated.temporary[key.slice('temporary-'.length)] : updated[key],
    }
  }

  function saveInventory(inventory, changes = {}) {
    const updated = { ...character, ...changes, inventory, carriedWeight: carriedWeight(inventory),
      equipped: changes.equipped ?? equipmentSelection(character, inventory) }
    setCharacter(updated)
    const message = saveCharacter(storage, updated)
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
    setCharacter(updated)
    const status = saveCharacter(storage, updated)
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

  function addWithdrawal(sourceId) {
    const profile = consumables.find(profile => profile.id === sourceId)
    return saveEffect(startWithdrawal(character, profile, recordRoll))
  }

  function handleAddiction(id, event, treated) {
    const condition = character.conditions.find(c => c.id === id)
    if (event === 'withdraw') return addWithdrawal(condition.sourceId)
    return saveEffect(addictionEvent(character, condition, event, treated, recordRoll))
  }

  function useConsumable(id, recoveryId, herbal) {
    const item = character.inventory.find(item => item.id === id)
    const profile = item && consumableProfile(item, consumables)
    if (!profile || !item.quantity) return { ok: false, message: 'No units of this consumable are available.' }
    if (profile.kind === 'chem' && character.specialAbilities?.some(({ name }) => name === 'Rabid')) {
      return { ok: false, message: 'Chems have no effect on this character because of Rabid.' }
    }
    const { conditions, hp, error, message } = takeDose(character, profile, recordRoll, recoveryId, herbal)
    if (error) return { ok: false, message: error }
    const result = saveInventory(character.inventory.map(row => row.id === id
      ? { ...row, quantity: row.quantity - 1 }
      : row), { conditions, hp })
    return { ...result, message: result.message ?? message }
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
    const inventory = combineDoses([...character.inventory, { ...row, id }])
    if (!inventory) return { ok: false, message: 'The combined dose quantity is too large.' }
    return saveInventory(inventory)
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

  function linkInventory(id, catalogId) {
    const item = character.inventory.find(row => row.id === id)
    const profile = catalog.status === 'ready' && catalog.items.find(entry => entry.id === catalogId)
    const linked = linkEquipment(item, profile)
    if (!linked) return { ok: false, message: 'This item cannot be linked. Refresh the catalog and choose again.' }
    return saveInventory(character.inventory.map(row => row === item ? linked : row), { equipped: character.equipped })
  }

  function toggleFavorite(name) {
    const favorites = character.favoriteSkills ?? []
    const favoriteSkills = favorites.includes(name)
      ? favorites.filter(skill => skill !== name)
      : [...favorites, name]
    const updated = { ...character, favoriteSkills }
    setCharacter(updated)
    const message = saveCharacter(storage, updated)
    setCreationStatus(message === 'Saved.' ? '' : message)
  }

  function saveSkillModifiers(id, entries) {
    const updated = { ...character, skillModifiers: { ...character.skillModifiers, [id]: entries } }
    setCharacter(updated)
    return saveCharacter(storage, updated)
  }

  function finishRemoval(confirmed) {
    setRemoving(false)
    if (!confirmed) return
    const result = removeSavedCharacter(storage, character.id, roster)
    if (result.error) {
      setCreationStatus(result.error)
      return
    }
    setRoster(result.roster)
    setCharacter(result.character)
    setRolls(previous => {
      const next = new Map(previous)
      next.delete(character.id)
      return next
    })
    setQuery('')
    setFilter('all')
    setGearNotice('')
    setCreationStatus(`Removed ${character.name}. Now showing ${result.character.name}.`)
    navigate('overview')
  }

  if (creating) return <CharacterCreation onCancel={() => {
    setCreating(false)
    setCreationStatus('')
    navigate('overview')
  }} onCreate={created => {
    setCreationStatus(saveCharacter(storage, created))
    setRoster(previous => [...previous.map(record => record.id === character.id ? character : record), created])
    setCharacter(created)
    setQuery('')
    setFilter('all')
    setCreating(false)
    navigate('overview')
  }} />

  const names = roster.map(row => row.id === character.id ? character.name : row.name)
  function rosterLabel(index) {
    const name = names[index]
    return names.indexOf(name) === names.lastIndexOf(name) ? name : `${name} (slot ${index + 1})`
  }

  return (
    <div className="sheet" ref={sheet}>
      <CharacterHeader key={character.id} character={character} onNavigate={navigate} onEdit={edit} />
      <div className="creation-entry">
        <button id="create-character" type="button" onClick={() => setCreating(true)}>Create character</button>
        {roster.length > 1 && <label>Active character <select value={character.id ?? ''} onChange={event => {
          const next = roster.find(record => record.id === event.target.value)
          if (!next) return
          setRoster(previous => previous.map(record => record.id === character.id ? character : record))
          setCharacter(next)
          setQuery('')
          setFilter('all')
          setCreationStatus(saveCharacter(storage, next))
          navigate('overview')
        }}>
          {roster.map((record, index) => <option key={record.id} value={record.id}>{rosterLabel(index)}</option>)}
        </select></label>}
        {character.created && <button type="button" aria-haspopup="dialog" className="remove-character"
          onClick={() => setRemoving(true)}>Remove character</button>}
        {removing && <OptionDialog title="Remove saved character?" onFinish={finishRemoval}>
          {finish => <div className="remove-character-confirm">
            <strong>{rosterLabel(roster.findIndex(row => row.id === character.id))}</strong>
            <p>{[character.player && 'Player ' + character.player, 'Level ' + character.level,
              character.classes.map(entry => entry.name).join(', '), character.species].filter(Boolean).join(' · ')}</p>
            <p>Removing this character also deletes their gear, notes and saved conditions from this browser. This cannot be undone.</p>
            {roster.length === 1 && <p>The sample character will open.</p>}
            <button type="button" onClick={finish}>Permanently remove</button>
          </div>}
        </OptionDialog>}
        {creationStatus && <span className="status" role="status">{creationStatus}</span>}
      </div>
      <SectionNav active={location.section} onNavigate={navigate} />
      {gearNotice && <p role="status" className="status">{gearNotice}{' '}
        <button type="button" onClick={() => setGearNotice('')}>Dismiss</button>
      </p>}
      <div className="sheet-content">
        <RollHistory character={character} entries={rolls.get(character.id) ?? []} onRoll={recordRoll} />
        <main>
          <View key={character.id} character={character} onNavigate={navigate} onEdit={edit} onPreviewSearch={searchFromPreview}
            query={query} filter={filter} onSearch={setQuery} onFilter={setFilter} skillsLocation={location}
            loadCatalog={loadCatalog} onAddInventory={addInventory}
            onEditInventory={editInventory} onRemoveInventory={removeInventory} onLinkInventory={linkInventory}
            favoriteSkills={character.favoriteSkills ?? []} onToggleFavorite={toggleFavorite}
            onSaveSkillModifiers={saveSkillModifiers}
            equipment={{ ...equipment, catalog }} activeArmor={equipment.activeArmor} onToggleEquipment={toggleEquipment}
            consumables={consumables} onUseConsumable={useConsumable} onAddWithdrawal={addWithdrawal} onDismissCondition={dismissCondition}
            onDamageChange={(conditions, hp) => saveEffect(changeConditions(character, conditions, hp))}
            onSaveCondition={saveCustomCondition}
            onAddictionEvent={handleAddiction} onUpdateTemporaryHp={updateTemporaryHp} onRoll={recordRoll} />
        </main>
      </div>
    </div>
  )
}
