import { useState } from 'react'
import { reconcileCombatState } from '../../../packages/rules/total-defense.js'
import { preserveDeath } from '../../../packages/rules/injury-recovery.js'
import { wreckKey } from '../../../packages/rules/salvage-identity.js'
import { refreshCatalogGear } from './character-inventory.js'
import {
  loadSheet, refreshStoredGear, removeSavedCharacter, saveCharacter, selectSavedCharacter, unsafeSave,
} from './character-storage.js'

const unsaved = 'Session only. This character has unsaved changes.'

function session({ character, roster, blocked, versions, sample = null, pending = new Map() }) {
  // The sample has no ID. Retain a local copy only if reloading it would lose edits.
  const fallback = pending.has(undefined) || blocked.sample ? sample : null
  return { activeId: character.id, sample: character.created ? fallback : character, roster, blocked, versions, pending }
}

export function useRoster(storage) {
  const [state, setSession] = useState(() => session(loadSheet(storage)))
  const { activeId, sample, roster, blocked, versions, pending } = state
  const [creationStatus, setCreationStatus] = useState(blocked.sample || blocked.roster ? unsafeSave : '')
  const character = roster.find(member => member.id === activeId) ?? sample

  function persist(updated, others = [], { editHP = false } = {}) {
    // Direct HP corrections are explicit. Medical miracles are resolved
    // separately on the caregiver's sheet and delivered through others.
    if (character.id === updated.id) {
      if (!editHP) updated = preserveDeath(character, updated)
      else if (updated.injuryRecovery?.phase === 'dead') updated = { ...updated, injuryRecovery: undefined }
    }
    updated = reconcileCombatState(character, updated)
    others = others.map(ally => reconcileCombatState(roster.find(member => member.id === ally.id), ally))
    // Retry a failed transfer as one unit, even if only one participant edits next.
    const changes = [updated, ...others]
    const ids = new Set(changes.flatMap(({ id }) => pending.get(id) ?? [id]))
    const nextVersions = new Map(versions)
    const nextPending = new Map(pending)
    const members = roster.map(member => changes.find(row => row.id === member.id) ?? member)
    if (updated.created && !members.some(member => member.id === updated.id)) members.push(updated)
    const allies = members.filter(member => member.id !== updated.id && ids.has(member.id))
    const status = saveCharacter(storage, updated, allies, blocked, nextVersions)
    for (const id of ids) {
      if (status === 'Saved.') nextPending.delete(id)
      else nextPending.set(id, [...ids])
    }
    setSession(session({ character: updated, roster: members, sample, blocked, versions: nextVersions, pending: nextPending }))
    setCreationStatus('')
    return status
  }

  function createCharacter(created) {
    setCreationStatus(persist(created))
  }

  // Unlike an edit, an import must not enter the session until the write succeeds.
  function importCharacter(record) {
    if (!storage || blocked.roster || blocked.sample) {
      return { ok: false, message: 'Browser storage is unavailable or unreadable. Check it before adding a character.' }
    }
    if (!character.created && pending.has(activeId)) {
      return { ok: false, message: 'The sample has session-only edits. Download it first, then reload the sheet before importing.' }
    }
    if (!record.created || versions.has(record.id) || roster.some(member => member.id === record.id)) {
      return { ok: false, message: 'Character ID already in use. Try adding the character again.' }
    }
    const claimed = new Set(roster.flatMap(member => member.salvaged?.map(row => wreckKey(row.name)) ?? []))
    if (record.salvaged?.some(row => claimed.has(wreckKey(row.name)))) {
      return { ok: false, message: 'A wreck in this file has already been salvaged by a roster member.' }
    }
    const next = new Map(versions)
    const status = saveCharacter(storage, record, [], blocked, next)
    if (status !== 'Saved.') {
      return { ok: false, message: 'Character not added. Check browser storage, available space and roster conflicts.' }
    }
    setSession(session({ ...state, character: record, roster: [...roster, record], versions: next }))
    const message = `Added ${record.name} to this browser.`
    setCreationStatus(message)
    return { ok: true, message }
  }

  function switchCharacter(id) {
    if (!roster.some(member => member.id === id)) return false
    const status = versions.has(id) ? selectSavedCharacter(storage, id, blocked, versions) : unsaved
    setSession(previous => ({ ...previous, activeId: id }))
    const message = status === 'Saved.' && pending.has(id) ? unsaved : status
    setCreationStatus(message)
    return { warning: message !== 'Saved.' }
  }

  function removeCharacter() {
    if (storage && pending.get(activeId)?.length > 1) {
      setCreationStatus('Could not remove the character. Changes involving other characters are still unsaved.')
      return false
    }
    const nextVersions = new Map(versions)
    const result = removeSavedCharacter(storage, activeId, roster, blocked, { versions: nextVersions, pending, sample })
    if (result.error) {
      setCreationStatus(result.error)
      return false
    }
    const nextPending = new Map(pending)
    nextPending.delete(activeId)
    setSession(session({ ...result, sample, versions: nextVersions, pending: nextPending }))
    const warning = result.blocked.sample || result.blocked.roster ? unsafeSave
      : nextPending.has(result.character.id) ? unsaved : ''
    setCreationStatus(`Removed ${character.name}. Now showing ${result.character.name}.` +
      (warning ? ' ' + warning : ''))
    return true
  }

  function refreshGear(profiles) {
    const notices = []
    const refreshed = sample && refreshCatalogGear(sample, profiles, notices)
    const members = roster.map(member => refreshCatalogGear(member, profiles, notices))
    if (refreshed === sample && members.every((member, i) => member === roster[i])) return notices
    const nextVersions = new Map(versions)
    const warning = refreshStoredGear(storage, profiles, blocked, nextVersions)
    setSession({ ...state, sample: refreshed, roster: members, versions: nextVersions })
    if (warning && warning !== creationStatus) notices.push(warning)
    return notices
  }

  return { character, roster, persist, switchCharacter, createCharacter, removeCharacter, refreshGear, importCharacter,
    hasPendingAllies: pending.get(activeId)?.length > 1,
    creationStatus, setCreationStatus }
}
