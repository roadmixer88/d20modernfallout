import { expect, test } from 'vitest'
import { loadCharacter, saveCharacter, savedCharacters } from './character-storage.js'
import { notesFor, restoreNotebook } from './notebook.js'

function memoryStorage() {
  const values = new Map()
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) }
}

const note = {
  id: 'first', title: '', body: '  Ask about the map.\n', category: 'Quests', pinned: true,
  createdAt: '2026-04-01T10:00:00.000Z', updatedAt: '2026-04-01T10:10:00.000Z',
}

test.each(['sample', 'created'])('%s saves preserve old notes until replaced and respect an empty notebook', kind => {
  const storage = memoryStorage()
  const character = loadCharacter(storage)
  if (kind === 'created') Object.assign(character, { id: 'created', created: true })
  expect(notesFor(character)).toEqual([])
  character.notes = '  GM ruling\n  Bring a map\n'
  saveCharacter(storage, character)
  const loaded = loadCharacter(storage)
  const legacy = notesFor(loaded)
  expect(legacy).toEqual([{
    id: 'legacy', title: 'Campaign notes', body: character.notes, category: 'General',
    pinned: false, createdAt: null, updatedAt: null,
  }])
  const notebook = [note, ...legacy]
  saveCharacter(storage, { ...loaded, notebook, notes: '' })
  expect(notesFor(loadCharacter(storage))).toEqual(notebook)
  saveCharacter(storage, { ...loaded, notebook: [] })
  expect(notesFor(loadCharacter(storage))).toEqual([])
})

test('roster members keep independent notebooks', () => {
  const storage = memoryStorage()
  const character = { ...loadCharacter(storage), created: true }
  saveCharacter(storage, { ...character, id: 'one', notebook: [note] })
  saveCharacter(storage, { ...character, id: 'two', notebook: [{ ...note, body: 'Second player' }] })
  expect(savedCharacters(storage).map(member => notesFor(member)[0].body)).toEqual([note.body, 'Second player'])
})

test('invalid entries and duplicate IDs do not break valid notes', () => {
  expect(notesFor({ notes: 'Legacy', notebook: restoreNotebook(null) })[0].body).toBe('Legacy')
  expect(restoreNotebook([null, {}, note, note, { id: 'blank', body: ' ' },
    { id: 'another', title: 'Clue', category: 'Unknown', pinned: 'false', updatedAt: 'invalid' }]))
    .toEqual([note, { id: 'another', title: 'Clue', body: '', category: 'General',
      pinned: false, createdAt: null, updatedAt: null }])
})
