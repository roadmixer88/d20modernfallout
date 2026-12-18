import { expect, test } from 'vitest'
import { loadCharacter, loadSheet, refreshStoredGear, saveCharacter } from './character-storage.js'

const roster = 'd20-modern-fallout-created-v1'
const sample = 'd20-modern-fallout-rowan-v1'
const hero = { ...loadCharacter(), id: 'good', created: true }

function store(key, value) {
  const data = new Map([[key, JSON.stringify(value)]])
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
}

test.each([{ mutations: [null] }, { drawbacks: 'bad' }, { drawbacks: [{}] }, { hp: 1.5 }])(
  'Storage integrity · mixed roster preserves unreadable ally %j', invalid => {
    const storage = store(roster, { activeId: 'bad', characters: [{ ...hero, id: 'bad', ...invalid }, hero] })
    const before = storage.getItem(roster)
    const { character, blocked } = loadSheet(storage)
    expect(character.id).toBe('good')
    expect(blocked.roster).toBe(true)
    expect(saveCharacter(storage, { ...character, notes: 'changed' })).toMatch(/session/i)
    refreshStoredGear(storage, [])
    expect(storage.getItem(roster)).toBe(before)
  })

test.each([{ actionPoints: 1.5 }, { hp: 'bad' }, { temporary: { STR: 1.5 } }, { temporary: [] },
  { progression: { mutations: [null] } }])('Storage integrity · preserve unreadable sample %j', invalid => {
  const storage = store(sample, invalid)
  const before = storage.getItem(sample)
  const { character, blocked } = loadSheet(storage)
  expect(blocked.sample).toBe(true)
  expect(saveCharacter(storage, { ...character, notes: 'changed' })).toMatch(/session/i)
  refreshStoredGear(storage, [])
  expect(storage.getItem(sample)).toBe(before)
})

test.each([sample, roster])('Storage integrity · legacy strings and cleared temporary scores in %s', key => {
  const values = { hp: '-1', actionPoints: '5', temporary: { STR: '16', DEX: null } }
  const storage = store(key, key === sample ? values : { characters: [{ ...hero, ...values,
    mutations: ['Fangs', { name: 'Elasticity' }], drawbacks: ['Frailty'] }] })
  const { character, blocked, versions } = loadSheet(storage)
  expect(character).toMatchObject({ hp: -1, actionPoints: 5, temporary: { STR: 16 } })
  expect(character.temporary.DEX ?? null).toBeNull()
  expect(saveCharacter(storage, character, [], blocked, versions)).toBe('Saved.')
  expect(loadCharacter(storage).actionPoints).toBe(5)
})
