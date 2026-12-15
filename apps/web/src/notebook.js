export const categories = ['General', 'Session Log', 'Quests', 'NPCs', 'Locations', 'Factions']

function restoreDate(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null
}

export function restoreNotebook(entries) {
  if (!Array.isArray(entries)) return undefined
  const ids = new Set()
  const notes = []
  for (const entry of entries) {
    if (typeof entry?.id !== 'string' || !entry.id.trim() || ids.has(entry.id)) continue
    const title = typeof entry.title === 'string' ? entry.title : ''
    const body = typeof entry.body === 'string' ? entry.body : ''
    if (!title.trim() && !body.trim()) continue
    ids.add(entry.id)
    notes.push({
      id: entry.id, title, body,
      category: categories.includes(entry.category) ? entry.category : 'General',
      pinned: entry.pinned === true,
      createdAt: restoreDate(entry.createdAt), updatedAt: restoreDate(entry.updatedAt),
    })
  }
  return notes
}

export function notesFor(character) {
  // An empty notebook means the player deleted the last note.
  if (character.notebook !== undefined) return character.notebook
  if (typeof character.notes !== 'string' || !character.notes.trim()) return []
  return [{
    id: 'legacy', title: 'Campaign notes', body: character.notes,
    category: 'General', pinned: false, createdAt: null, updatedAt: null,
  }]
}
