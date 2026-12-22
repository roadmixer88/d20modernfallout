import { expect, test, vi } from 'vitest'
import { applyCharacterEdit, loadCharacter, refreshStoredGear, removeSavedCharacter, saveCharacter, savedCharacters } from './character-storage.js'

const rosterKey = 'd20-modern-fallout-created-v1'
const sampleKey = 'd20-modern-fallout-rowan-v1'
const hero = { ...loadCharacter(), created: true, id: 'one', inventory: [
  { id: 'coat', name: 'Coat', quantity: 1, stockUnit: 'armor', catalogId: 'homebrew.armor.coat' },
] }
const ally = { ...hero, id: 'two' }

test('legacy half ranks round up once on roster and sample sheets', () => {
  const legacy = { ...hero, level: hero.level + 1, advancementHistory: [],
    skills: [{ name: 'Survival', ranks: 3.5, grantedRanks: 1, purchasedRanks: 2.5, total: '+4' }] }
  for (const storage of [
    memory(rosterKey, JSON.stringify({ characters: [legacy] })),
    memory(sampleKey, JSON.stringify({ progression: legacy })),
  ]) {
    const restored = loadCharacter(storage)
    expect(restored.skills[0]).toMatchObject({ ranks: 4, grantedRanks: 1, purchasedRanks: 3, total: '+5' })
    expect(storage.setItem).not.toHaveBeenCalled()
    saveCharacter(storage, restored)
    expect(loadCharacter(storage).skills).toEqual(restored.skills)
  }
})

function memory(key, raw) {
  const data = new Map([[key, raw]])
  return { getItem: name => data.get(name) ?? null, setItem: vi.fn((name, value) => data.set(name, value)) }
}

test.each([
  ['broken JSON', '{"characters":'],
  ['stored null', 'null'],
  ['missing characters', '{}'],
  ['mixed roster', JSON.stringify({ characters: [hero, null, ally] })],
  ['blank name', JSON.stringify({ characters: [hero, { ...ally, name: ' ' }] })],
  ['invalid advancement history', JSON.stringify({ characters: [hero, { ...ally, advancementHistory: {} }] })],
  ['invalid feats', JSON.stringify({ characters: [hero, { ...ally, feats: [null] }] })],
  ['invalid inventory', JSON.stringify({ characters: [hero, { ...ally, inventory: [null] }] })],
  ['duplicate IDs', JSON.stringify({ characters: [hero, ally, { ...ally, hp: 3 }] })],
  ['empty ID', JSON.stringify({ characters: [hero, { ...ally, id: ' ' }] })],
])('%s survives creation, switching, ally changes, catalog refresh and removal', (_, raw) => {
  const storage = memory(rosterKey, raw)
  expect(saveCharacter(storage, { ...hero, id: 'new' })).toMatch(/session/i)
  expect(saveCharacter(storage, ally)).toMatch(/session/i)
  expect(saveCharacter(storage, hero, [{ ...ally, hp: 7 }])).toMatch(/session/i)
  const profiles = new Map([['homebrew.armor.coat', { name: 'New coat', stockUnit: 'armor', weightLb: 3 }]])
  expect(refreshStoredGear(storage, profiles)).toMatch(/session/i)
  expect(removeSavedCharacter(storage, hero.id, savedCharacters(storage)).error).toBeTruthy()
  expect(storage.setItem).not.toHaveBeenCalled()
  expect(storage.getItem(rosterKey)).toBe(raw)
})

test.each(['{', 'null', '[]', '{"inventory":"broken"}', '{"inventory":[null]}',
  '{"notebook":[{"id":"x","title":"A","body":{}}]}', '{"notebook":[{"id":"x","title":2,"body":"B"}]}',
  '{"skillModifiers":{"search":[{"source":"Fog","amount":-1},{"source":"Rain","amount":"bad"}]}}',
  '{"skillModifiers":{"search":{}}}', '{"skillModifiers":[]}', '{"progression":{"rankCaps":null}}',
  '{"progression":{"rankCaps":{"class":4,"crossClass":"2"}}}',
  '{"progression":[]}', '{"progression":{"level":7}}'])('preserves an unsafe sample save %s', raw => {
  const storage = memory(sampleKey, raw)
  expect(saveCharacter(storage, loadCharacter(storage))).toMatch(/session/i)
  expect(storage.setItem).not.toHaveBeenCalled()
  expect(storage.getItem(sampleKey)).toBe(raw)
})

test('created characters require usable rank caps and allow fractional cross-class caps', () => {
  const valid = { ...hero, rankCaps: { class: 7, crossClass: 3.5 } }
  for (const rankCaps of [undefined, null, {}, { class: 7, crossClass: -1 }, { class: '7', crossClass: 3.5 }]) {
    const storage = memory(rosterKey, JSON.stringify({ characters: [{ ...ally, rankCaps }, valid] }))
    expect(savedCharacters(storage).map(row => row.id)).toEqual([hero.id])
  }
})

test.each([{ xp: 3200 }, { level: 3, xp: 4000 }])('round-trips base sample progression %j', progression => {
  const storage = memory(sampleKey, JSON.stringify({ progression }))
  const loaded = loadCharacter(storage)
  expect(loaded.xp).toBe(progression.xp)
  expect(saveCharacter(storage, { ...loaded, hp: 15 })).toBe('Saved.')
  expect(loadCharacter(storage)).toMatchObject({ xp: progression.xp, hp: 15, level: 3 })
})

test.each([
  ['advancementHistory', null], ['advancementHistory', {}],
  ['abilities', {}], ['classes', {}], ['feats', {}], ['attacks', {}], ['notebook', {}],
  ['conditions', { kind: 'custom', name: 'Custom', id: '1' }],
])('skips a damaged %s entry without losing other characters or overwriting the roster', (key, entry) => {
  const damaged = { ...hero, [key]: [entry] }
  const raw = JSON.stringify({ activeId: hero.id, characters: [damaged, ally] })
  const storage = memory(rosterKey, raw)
  expect(loadCharacter(storage).id).toBe(ally.id)
  expect(saveCharacter(storage, ally)).toMatch(/session/i)
  expect(storage.getItem(rosterKey)).toBe(raw)
})

test('a failed read or quota error keeps the original roster intact', () => {
  const raw = JSON.stringify({ characters: [hero] })
  const storage = memory(rosterKey, raw)
  const fail = () => { throw new Error('unavailable') }
  expect(saveCharacter({ ...storage, getItem: fail }, hero)).toMatch(/session/i)
  expect(storage.setItem).not.toHaveBeenCalled()
  storage.setItem.mockImplementation(fail)
  expect(saveCharacter(storage, ally)).toMatch(/session/i)
  expect(storage.setItem).toHaveBeenCalledOnce()
  expect(storage.getItem(rosterKey)).toBe(raw)
})

test('an absent key accepts new characters and subsequent updates to both participants', () => {
  const storage = memory(rosterKey, null)
  expect(saveCharacter(storage, hero)).toBe('Saved.')
  // Without version tracking, a missing ally could have been deleted elsewhere.
  expect(saveCharacter(storage, hero, [ally])).toMatch(/another tab/i)
  expect(saveCharacter(storage, ally)).toBe('Saved.')
  expect(saveCharacter(storage, { ...hero, hp: 9 }, [{ ...ally, hp: 10 }])).toBe('Saved.')
  expect(loadCharacter(storage).id).toBe(hero.id)
  expect(savedCharacters(storage).map(record => record.hp)).toEqual([9, 10])
})

test('older Human backgrounds and their packages load as Wastelander without rewriting notes', () => {
  const character = { ...loadCharacter(), id: 'old', created: true, species: 'Human', background: 'Outsider', notes: 'An Outsider',
    startingGear: { packageName: 'Outsider', selections: { water: 'canteen' } } }
  let data = JSON.stringify({ activeId: character.id, characters: [character] })
  const storage = { getItem: () => data, setItem: (_, value) => { data = value } }
  const loaded = loadCharacter(storage)
  expect(loaded).toMatchObject({ ...character, background: 'Wastelander',
    startingGear: { ...character.startingGear, packageName: 'Wastelander' } })
  expect(savedCharacters(storage)[0]).toEqual(loaded)
  saveCharacter(storage, loaded)
  expect(JSON.parse(data).characters[0].background).toBe('Wastelander')
})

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
