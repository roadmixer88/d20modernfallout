import { SheetRoll } from '../components/inline-roll.jsx'
import React, { useLayoutEffect, useRef, useState } from 'react'
import { updateOaths } from '../../../../packages/rules/allegiances.js'
import { CharacterHeader } from '../components/character-header.jsx'
import { SheetBrand } from '../components/sheet-brand.jsx'
import { RosterControls } from '../components/roster-controls.jsx'
import { RollHistory } from '../components/rolls.jsx'
import { maximumHpChange } from '../../../../packages/rules/character-totals.js'
import { SectionNav } from '../components/section-nav.jsx'
import { Overview } from '../views/overview.jsx'
import { PendingScreen } from './screens.jsx'
import { applyCharacterEdit, browserStorage } from '../character-storage.js'
import { useNotebookDrafts } from '../use-notebook-drafts.js'
import { useRoster } from '../use-roster.js'
import { createSharedCatalog } from '../catalog.js'
import { fetchEquipmentCatalog } from '../equipment-catalog.js'
import { inventoryActions } from '../inventory-actions.js'
import { useSheetGear } from '../use-sheet-gear.js'
import { useRolls } from '../use-rolls.js'
import { SituationalAbilities } from '../views/situational-abilities.jsx'

export function CharacterSheet({ storage = browserStorage(), loadCatalog = fetchEquipmentCatalog, initialScreens } = {}) {
  const { character, roster, persist, createCharacter, switchCharacter, removeCharacter,
    refreshGear, creationStatus, setCreationStatus, importCharacter, hasPendingAllies } = useRoster(storage)
  const [location, setLocation] = useState({ section: 'overview' })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [creating, setCreating] = useState(false)
  const { noteDrafts, forgetDraft, saveNotebook } = useNotebookDrafts(character, persist)
  const sheet = useRef(null)
  const [historyView, setHistoryView] = useState(() =>
    globalThis.matchMedia?.('(max-width: 54rem)').matches ? 'collapsed' : 'expanded')
  const fullHistory = historyView === 'full'
  const historyReturnY = useRef(null)

  function cycleHistory() {
    if (historyView === 'expanded') historyReturnY.current = window.scrollY
    setHistoryView({ collapsed: 'expanded', expanded: 'full', full: 'collapsed' }[historyView])
  }

  useLayoutEffect(() => {
    if (fullHistory) {
      sheet.current?.querySelector('.section-nav')?.scrollIntoView?.({ block: 'nearest' })
    } else if (historyReturnY.current !== null) {
      if (window.scrollY !== historyReturnY.current) window.scrollTo(0, historyReturnY.current)
      historyReturnY.current = null
    }
  }, [fullHistory])
  const [screens, setScreens] = useState(() => ({ overview: Overview, ...initialScreens }))
  const [rulesCatalog] = useState(createSharedCatalog)
  const View = screens[creating ? 'creation' : location.section]
  const { catalog, equipment, consumables, gearNotice, dismissGearNotice } = useSheetGear({
    section: location.section, character, roster, loadCatalog: creating ? undefined : loadCatalog, refreshGear,
  })

  useLayoutEffect(() => {
    if (!View || creating || !location.target || !sheet.current) return
    if (location.section === 'skills' && !['section', 'create-character'].includes(location.target)) return
    const match = document.getElementById(location.target)
    const destination = sheet.current.contains(match) ? match : sheet.current.querySelector('#section-heading')
    if (destination?.matches('details')) {
      destination.open = true
      destination.querySelector('summary').focus()
    } else {
      destination?.focus()
    }
  }, [location, creating, View])

  function navigate(section, target = 'section-heading', gearReturnTarget) {
    historyReturnY.current = null
    if (fullHistory) setHistoryView('expanded')
    if (section === 'gear' && location.section === 'combat' && location.gearReturnTarget) {
      target = location.gearReturnTarget
    }
    setLocation({ section, target, gearReturnTarget })
  }

  function searchFromPreview(value) {
    setQuery(value)
    setFilter('all')
    navigate('skills', 'skill-search')
  }

  const { history, combatChoices, onCombatChange, resetTurn, removeHistory, modifyRoll, handleAbility,
    saveAbility, sheetRoll, recordRoll, resolveRoll, customRoll, nearbyJinx, setNearbyJinx } = useRolls({
    character, roster, equipment, catalog, persist, setCreationStatus,
  })

  function edit(key, rawValue) {
    const updated = { ...character, temporary: { ...character.temporary } }
    const problem = applyCharacterEdit(updated, key, rawValue)
    if (problem) return { ok: false, message: problem }

    if (key === 'temporary-CON') updated.hp += maximumHpChange(character, updated)
    return {
      ok: true,
      message: persist(updated, [], { editHP: key === 'hp' }),
      value: key.startsWith('temporary-') ? updated.temporary[key.slice('temporary-'.length)] : updated[key],
    }
  }

  const inventory = inventoryActions({ character, equipment, catalog, consumables, recordRoll, persist })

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

  function resetSection(target) {
    setQuery('')
    setFilter('all')
    navigate('overview', target)
  }

  function selectCharacter(id) {
    const result = switchCharacter(id)
    if (!result) return
    resetTurn()
    resetSection(result.warning ? 'roster-status' : 'section-heading')
  }

  function removeActive() {
    if (!removeCharacter()) return
    forgetDraft()
    removeHistory()
    dismissGearNotice()
    resetSection()
  }

  function addFromFile(record) {
    if (!character.created && noteDrafts.read()?.draft) {
      return { ok: false, message: 'Finish the sample note before opening another character.' }
    }
    const result = importCharacter(record)
    if (result.ok) {
      resetTurn()
      dismissGearNotice()
      resetSection('section-heading')
    }
    return result
  }

  function cancelCreation() {
    setCreating(false)
    navigate('overview')
  }

  if (creating && !View) return <main className="sheet">
    <SheetBrand />
    <PendingScreen name="creation" setScreens={setScreens} onCancel={cancelCreation} />
  </main>

  if (creating) return <View onCancel={cancelCreation} onCreate={created => {
    createCharacter(created)
    resetTurn()
    setCreating(false)
    resetSection()
  }} />

  function viewProps() {
    const loadout = { ...equipment, catalog }
    const rolls = { character, onRoll: sheetRoll }
    const combat = { combatChoices, onCombatChange, equipment: loadout }
    const skills = { favoriteSkills: character.favoriteSkills ?? [], onToggleFavorite: toggleFavorite,
      activeArmor: equipment.activeArmor }
    const situationalAbilities = <SituationalAbilities overview={location.section === 'overview'} combatView={location.section === 'combat'} hasTurn={!!Object.keys(combatChoices ?? {}).length}
      nearbyJinx={nearbyJinx} onNearbyJinx={setNearbyJinx}
      character={character} roster={roster} equipment={equipment} onAction={handleAbility} />

    switch (location.section) {
      case 'overview':
        return { ...rolls, ...combat, ...skills, situationalAbilities,
          latestRoll: history[0], onResolveRoll: resolveRoll, onRecovery: saveAbility,
          onNavigate: navigate, onEdit: edit, onPreviewSearch: searchFromPreview,
          onSaveCondition: inventory.saveCustomCondition, onDismissCondition: inventory.dismissCondition,
          onAddictionEvent: inventory.handleAddiction, onUpdateTemporaryHp: inventory.updateTemporaryHp }
      case 'skills':
        return { ...rolls, ...skills, recordRoll, onSaveWork: persist, combatChoices, onCombatChange, situationalAbilities, skillsLocation: location,
          roster, latestRoll: history[0], resolveRoll, nearbyJinx,
          query, filter, onSearch: setQuery, onFilter: setFilter, onSaveSkillModifiers: saveSkillModifiers }
      case 'combat':
        return { ...rolls, ...combat, onNavigate: navigate, recordRoll, roster, history, situationalAbilities, loadCatalog, latestRoll: history[0],
          onDamageChange: inventory.onDamageChange, onSaveTiming: saveAbility, onDelayDamage: saveAbility, onResolveRoll: resolveRoll }
      case 'gear':
        return { ...rolls, recordRoll, onSaveTrade: persist, onNavigate: navigate, loadCatalog, equipment: loadout, consumables,
          onAddInventory: inventory.addInventory, onEditInventory: inventory.editInventory,
          onRemoveInventory: inventory.removeInventory, onLinkInventory: inventory.linkInventory,
          onToggleEquipment: inventory.toggleEquipment, onUseConsumable: inventory.useConsumable,
          onAddWithdrawal: inventory.addWithdrawal, onUsePrototype: inventory.usePrototype, onReloadWeapon: inventory.reloadWeapon }
      case 'catalog':
        return { character, equipment: loadout, onAddInventory: inventory.addInventory, onNavigate: navigate }
      case 'progression':
        return { ...rolls, onSaveProgression: persist, rulesCatalog }
      case 'campaign':
        return { ...rolls, activeArmor: equipment.activeArmor, recordRoll, noteDrafts, onSaveNotebook: saveNotebook,
          onBreakOath: () => setCreationStatus(persist(updateOaths(character, character.allegiances, true))),
          onAbandon: index => setCreationStatus(persist(updateOaths(character, character.allegiances.filter((_, i) => i !== index)))) }
      case 'rules':
        return { rulesCatalog }
    }
  }

  return (
    <div className={fullHistory ? 'sheet sheet-full-history' : 'sheet'} ref={sheet}>
      <CharacterHeader key={character.id} character={character} onNavigate={navigate} onEdit={edit} />
      <RosterControls character={character} roster={roster} status={creationStatus}
        catalog={catalog} onImport={addFromFile} hasPendingAllies={hasPendingAllies}
        getNoteDraft={() => Boolean(noteDrafts.read()?.draft)} onReturnToNotes={() => navigate('campaign', 'edit-notes')}
        onCreate={() => setCreating(true)} onSwitch={selectCharacter} onRemove={removeActive} />
      <SectionNav active={fullHistory ? '' : location.section} onNavigate={navigate} />
      {!fullHistory && gearNotice && <p role="status" className="status">{gearNotice}{' '}
        <button type="button" onClick={dismissGearNotice}>Dismiss</button>
      </p>}
      <SheetRoll.Provider value={recordRoll}>
        <div className="sheet-content">
          <RollHistory character={character} entries={history} roster={roster} onModify={modifyRoll}
            onRoll={customRoll} view={historyView} onCycle={cycleHistory} />
          <main hidden={fullHistory}>
            {!View ? <PendingScreen key={location.section} name={location.section} setScreens={setScreens} /> :
              <View key={character.id} {...viewProps()} />}
          </main>
        </div>
      </SheetRoll.Provider>
    </div>
  )
}
