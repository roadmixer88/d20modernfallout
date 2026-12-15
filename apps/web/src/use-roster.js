import { useState } from 'react'
import { refreshCatalogGear } from './character-inventory.js'
import {
  loadSheet, refreshStoredGear, removeSavedCharacter, saveCharacter, selectSavedCharacter, unsafeSave,
} from './character-storage.js'

function session({ character, roster, blocked, versions }, pending = new Map()) {
  return { activeId: character.id, sample: character.created ? null : character, roster, blocked, versions, pending }
}

export function useRoster(storage) {
  const [state, setSession] = useState(() => session(loadSheet(storage)))
  const { activeId, sample, roster, blocked, versions, pending } = state
  const [creationStatus, setCreationStatus] = useState(blocked.sample || blocked.roster ? unsafeSave : '')
  const character = sample ?? roster.find(member => member.id === activeId)

  function persist(updated, others = []) {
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
    setSession(session({ character: updated, roster: members, blocked, versions: nextVersions }, nextPending))
    setCreationStatus('')
    return status
  }

  function createCharacter(created) {
    setCreationStatus(persist(created))
  }

  function switchCharacter(id) {
    if (!roster.some(member => member.id === id)) return false
    const status = selectSavedCharacter(storage, id, blocked, versions)
    setSession(previous => ({ ...previous, activeId: id }))
    const message = status === 'Saved.' && pending.has(id)
      ? 'Session only. This character has unsaved changes.' : status
    setCreationStatus(message)
    return { warning: message !== 'Saved.' }
  }

  function removeCharacter() {
    if (storage && pending.get(activeId)?.length > 1) {
      setCreationStatus('Could not remove the character. Changes involving other characters are still unsaved.')
      return false
    }
    const nextVersions = new Map(versions)
    const result = removeSavedCharacter(storage, activeId, roster, blocked, { versions: nextVersions, pending })
    if (result.error) {
      setCreationStatus(result.error)
      return false
    }
    const nextPending = new Map(pending)
    nextPending.delete(activeId)
    setSession(session({ ...result, versions: nextVersions }, nextPending))
    setCreationStatus(`Removed ${character.name}. Now showing ${result.character.name}.` +
      (result.blocked.sample ? ' ' + unsafeSave : ''))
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

  return { character, roster, persist, switchCharacter, createCharacter, removeCharacter, refreshGear,
    creationStatus, setCreationStatus }
}
