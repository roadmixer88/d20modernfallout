import { expect, test } from 'vitest'
import { applyCharacterEdit, loadCharacter, saveCharacter } from './character-storage.js'

test('accepts whole numbers, clears temporary values and rejects invalid edits', () => {
  const character = loadCharacter()
  expect(applyCharacterEdit(character, 'hp', '1.5')).toBe('Enter a whole number.')
  expect(character.hp).toBe(18)
  expect(applyCharacterEdit(character, 'hp', '-2')).toBe('')
  expect(character.hp).toBe(-2)
  expect(applyCharacterEdit(character, 'temporary-STR', '16')).toBe('')
  expect(character.temporary.STR).toBe(16)
  expect(applyCharacterEdit(character, 'temporary-STR', '')).toBe('')
  expect(character.temporary.STR).toBeNull()
  expect(applyCharacterEdit(character, 'temporary-other', '16')).toBeTruthy()
  expect(applyCharacterEdit(character, 'occupation', 'Unknown')).toBeTruthy()
  expect(applyCharacterEdit(character, 'name', '   ')).toBeTruthy()
  applyCharacterEdit(character, 'notes', '  field notes\n')
  expect(character.notes).toBe('  field notes\n')
})

test('restores valid saved fields and falls back safely when storage fails', () => {
  const storage = { getItem: () => '{"hp":12,"temporary":{"STR":16},"name":" ","level":99}' }
  const character = loadCharacter(storage)
  expect(character.hp).toBe(12)
  expect(character.temporary.STR).toBe(16)
  expect(character.name).toBe('Rowan Vale')
  expect(character.level).toBe(3)
  expect(loadCharacter({ getItem: () => '{' }).hp).toBe(18)
  expect(loadCharacter({ getItem: () => { throw new Error() } }).hp).toBe(18)
  expect(saveCharacter({ setItem: () => { throw new Error() } }, character)).toBe(
    'Saved for this session. Browser storage is unavailable.',
  )
})

test('restores matching doses as one row, keeping the original ID, variants and ingredients separate', () => {
  const dose = { name: 'Voodoo', stockUnit: 'finished-dose', catalogId: 'drugs.drug.voodoo' }
  const inventory = [
    { ...dose, id: 'first', quantity: 0 },
    { ...dose, id: 'later', quantity: 2 },
    { ...dose, id: 'last', quantity: 3 },
    { ...dose, id: 'plus', name: 'Voodoo Plus', catalogId: 'drugs.drug.voodoo-plus', quantity: 1 },
    { id: 'other', name: 'Voodoo', stockType: 'ingredient', quantity: 7 },
  ]
  const storage = { getItem: () => JSON.stringify({ inventory }) }
  expect(loadCharacter(storage).inventory).toEqual([{ ...inventory[0], quantity: 5 }, ...inventory.slice(3)])
})
