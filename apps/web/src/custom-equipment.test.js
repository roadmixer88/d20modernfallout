import { expect, test } from 'vitest'
import { listCampaignEquipment } from '../../../packages/compendium/campaign-equipment.js'
import { customEquipment, parseEquipment, serializeEquipment } from './custom-equipment.js'
import { linkEquipment, prepareInventoryRow, restoreInventory } from './character-inventory.js'

test('each equippable template round trips without inventory or publication metadata', () => {
  const items = listCampaignEquipment().filter(item => ['armor', 'weapon'].includes(item.stockUnit))
  expect(items.length).toBeGreaterThan(0)
  for (const item of items) {
    const text = serializeEquipment({ ...item, quantity: 10, loaded: 2, equipped: true })
    const copy = parseEquipment(text, item.stockUnit)
    expect(copy).toEqual(customEquipment(item))
    for (const [key, value] of Object.entries(item)) {
      if (value != null && !['id', 'stockSources', 'source'].includes(key)) expect(String(copy[key])).toBe(String(value))
    }
    for (const key of ['id', 'quantity', 'loaded', 'source', 'stockSources', 'equipped']) expect(copy).not.toHaveProperty(key)
  }
})

test('invalid files and unsupported values cannot populate the sheet', () => {
  const profile = { name: 'Star', stockUnit: 'weapon', kind: 'melee', damage: '1d6' }
  const data = JSON.parse(serializeEquipment(profile))
  expect(() => parseEquipment('{', 'weapon')).toThrow(/JSON/)
  expect(() => parseEquipment(JSON.stringify({ ...data, version: 2 }), 'weapon')).toThrow(/version/)
  for (const invalid of [{ weightLb: -1 }, { damage: '500d6' }, { name: {} }, { magazineCapacity: 0 }]) {
    expect(() => parseEquipment(JSON.stringify({ ...data, item: { ...profile, ...invalid } }), 'weapon')).toThrow()
  }
})

test('editing capacity cannot silently lose loaded rounds', () => {
  const profile = { name: 'Star', stockUnit: 'weapon', kind: 'firearm', damage: '1d6', magazineCapacity: 4 }
  const [row] = restoreInventory([{ id: 'one', customEquipment: profile, loaded: 3 }], [])
  expect(row.loaded).toBe(3)
  for (const magazineCapacity of [2, undefined]) {
    expect(prepareInventoryRow({ customEquipment: { ...profile, magazineCapacity } }, row).message).toMatch(/loaded/)
  }
  expect(prepareInventoryRow({ customEquipment: { ...profile, magazineCapacity: 5 } }, row).row)
    .toMatchObject({ id: 'one', capacity: 5, loaded: 3 })
})

test('linking accepts only a matching homebrew unit and keeps a depleted row independent of its source', () => {
  const customEquipment = { name: 'Shard', stockUnit: 'weapon', kind: 'melee', damage: '1d6', weightLb: 0 }
  const [item] = restoreInventory([{ id: 'saved', customEquipment, quantity: 0 }], [])
  const profile = { id: 'homebrew.weapon.shard', name: 'New shard', stockUnit: 'weapon', kind: 'firearm',
    damage: '1d4', magazineCapacity: 2 }
  for (const target of [undefined, { ...profile, id: 'campaign.weapon.shard' }, { ...profile, stockUnit: 'armor' }]) {
    expect(linkEquipment(item, target)).toBeNull()
  }
  const linked = linkEquipment(item, profile)
  expect(linked).toEqual({ id: item.id, name: profile.name, stockUnit: 'weapon', catalogId: profile.id,
    quantity: 0, capacity: 2, loaded: 0, weight: '0 lb', localWeight: true })
  expect(restoreInventory([linked], [])).toEqual([linked])
  expect(linkEquipment(linked, profile)).toBeNull()
  expect(item.customEquipment.name).toBe('Shard')
  expect(item.catalogId).toBeUndefined()
})
