import React, { useLayoutEffect, useRef, useState } from 'react'
import { CharacterHeader } from '../components/character-header.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import { RollHistory } from '../components/rolls.jsx'
import { maximumHpChange } from '../../../../packages/rules/character-totals.js'
import { SectionNav } from '../components/section-nav.jsx'
import { Overview } from '../views/overview.jsx'
import { PendingScreen } from './screens.jsx'
import { applyCharacterEdit, browserStorage } from '../character-storage.js'
import { useRoster } from '../use-roster.js'
import { fetchEquipmentCatalog } from '../equipment-catalog.js'
import { inventoryActions } from '../inventory-actions.js'
import { useSheetGear } from '../use-sheet-gear.js'
import { useRolls } from '../use-rolls.js'
import { SituationalAbilities } from '../views/situational-abilities.jsx'

export function CharacterSheet({ storage = browserStorage(), loadCatalog = fetchEquipmentCatalog, initialScreens } = {}) {
  const { character, roster, persist, createCharacter, switchCharacter, removeCharacter,
    refreshGear, creationStatus, setCreationStatus } = useRoster(storage)
  const [location, setLocation] = useState({ section: 'overview' })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [creating, setCreating] = useState(false)
  const [removing, setRemoving] = useState(false)
  const noteDrafts = useRef(new Map())
  const sheet = useRef(null)
  const [screens, setScreens] = useState(() => ({ overview: Overview, ...initialScreens }))
  const View = screens[creating ? 'creation' : location.section]
  const { catalog, equipment, consumables, gearNotice, dismissGearNotice } = useSheetGear({
    section: location.section, character, roster, loadCatalog: creating ? undefined : loadCatalog, refreshGear,
  })

  useLayoutEffect(() => {
    if (!View || creating || !location.target || !sheet.current) return
    if (location.section === 'skills' && !['section', 'create-character'].includes(location.target)) return
    const destination = sheet.current.querySelector(`[id="${location.target}"]`)
      ?? sheet.current.querySelector('#section-heading')
    if (destination?.matches('details')) {
      destination.open = true
      destination.querySelector('summary').focus()
    } else {
      destination?.focus()
    }
  }, [location, creating, View])

  function navigate(section, target = 'section-heading') {
    setLocation({ section, target })
  }

  function searchFromPreview(value) {
    setQuery(value)
    setFilter('all')
    navigate('skills', 'skill-search')
  }

  const { history, combatChoices, onCombatChange, resetTurn, removeHistory, modifyRoll, handleAbility,
    saveAbility, sheetRoll, recordRoll, resolveRoll, customRoll } = useRolls({
    character, roster, equipment, catalog, persist, setCreationStatus,
  })

  function edit(key, rawValue) {
    const updated = { ...character, temporary: { ...character.temporary } }
    const problem = applyCharacterEdit(updated, key, rawValue)
    if (problem) return { ok: false, message: problem }

    if (key === 'temporary-CON') updated.hp += maximumHpChange(character, updated)
    return {
      ok: true,
      message: persist(updated),
      value: key.startsWith('temporary-') ? updated.temporary[key.slice('temporary-'.length)] : updated[key],
    }
  }

  const { addInventory, editInventory, removeInventory, linkInventory, toggleEquipment, useConsumable,
    addWithdrawal, dismissCondition, saveCustomCondition, handleAddiction, updateTemporaryHp, onDamageChange } =
    inventoryActions({ character, equipment, catalog, consumables, recordRoll, persist })

  function toggleFavorite(name) {
    const favorites = character.favoriteSkills ?? []
    const favoriteSkills = favorites.includes(name)
      ? favorites.filter(skill => skill !== name)
      : [...favorites, name]
    const updated = { ...character, favoriteSkills }
    const message = persist(updated)
    setCreationStatus(message === 'Saved.' ? '' : message)
  }

  function saveSkillModifiers(id, entries) {
    const updated = { ...character, skillModifiers: { ...character.skillModifiers, [id]: entries } }
    return persist(updated)
  }

  function saveNotebook(notebook) {
    const updated = { ...character, notebook, notes: '' }
    return persist(updated)
  }

  function finishRemoval(confirmed) {
    setRemoving(false)
    if (!confirmed || !removeCharacter()) return
    noteDrafts.current.delete(character.id)
    removeHistory()
    setQuery('')
    setFilter('all')
    dismissGearNotice()
    navigate('overview')
  }

  function cancelCreation() {
    setCreating(false)
    navigate('overview')
  }

  if (creating && !View) return <main className="sheet">
    <PendingScreen name="creation" setScreens={setScreens} onCancel={cancelCreation} />
  </main>

  if (creating) return <View onCancel={cancelCreation} onCreate={created => {
    createCharacter(created)
    resetTurn()
    setQuery('')
    setFilter('all')
    setCreating(false)
    navigate('overview')
  }} />

  const names = roster.map(row => row.name)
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
          if (!switchCharacter(event.target.value)) return
          resetTurn()
          setQuery('')
          setFilter('all')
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
        <button type="button" onClick={dismissGearNotice}>Dismiss</button>
      </p>}
      <div className="sheet-content">
        <RollHistory character={character} entries={history} roster={roster} onModify={modifyRoll}
          onRoll={customRoll} />
        <main>
          {!View ? <PendingScreen key={location.section} name={location.section} setScreens={setScreens} /> :
          <View key={character.id} character={character} latestRoll={history[0]}
            onDelayDamage={saveAbility} onResolveRoll={resolveRoll}
            combatChoices={combatChoices} onCombatChange={onCombatChange} onNavigate={navigate} onEdit={edit} onPreviewSearch={searchFromPreview}
            query={query} filter={filter} onSearch={setQuery} onFilter={setFilter} skillsLocation={location}
            loadCatalog={loadCatalog} onAddInventory={addInventory} onSaveProgression={persist}
            onEditInventory={editInventory} onRemoveInventory={removeInventory} onLinkInventory={linkInventory}
            favoriteSkills={character.favoriteSkills ?? []} onToggleFavorite={toggleFavorite}
            onSaveSkillModifiers={saveSkillModifiers}
            noteDrafts={noteDrafts} onSaveNotebook={saveNotebook}
            equipment={{ ...equipment, catalog }} activeArmor={equipment.activeArmor} onToggleEquipment={toggleEquipment}
            consumables={consumables} onUseConsumable={useConsumable} onAddWithdrawal={addWithdrawal} onDismissCondition={dismissCondition}
            onDamageChange={onDamageChange}
            onSaveCondition={saveCustomCondition}
            onAddictionEvent={handleAddiction} onUpdateTemporaryHp={updateTemporaryHp} onRoll={sheetRoll}
            situationalAbilities={<SituationalAbilities hasTurn={!!Object.keys(combatChoices ?? {}).length} character={character} roster={roster} equipment={equipment}
              onAction={handleAbility} />} />}
        </main>
      </div>
    </div>
  )
}
