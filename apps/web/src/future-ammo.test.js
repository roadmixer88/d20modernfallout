import { expect, test } from 'vitest'
import { carrying } from '../../../packages/rules/carrying.js'
import { equipmentLoadout } from './equipment.js'
import { refreshCatalogGear } from './character-inventory.js'
import { inventoryActions } from './inventory-actions.js'
import { STARTING_GEAR_ITEMS } from '../../../packages/compendium/starting-equipment.js'
import { eligibleWeapon, lotName, normalizeLot, transferAction, transferFuture, types } from '../../../packages/rules/future-ammo.js'

const lot = { type: 'Seeker', designation: 'Echo', caliber: '9mm' }
const reserve = { id: 'a', quantity: 20, name: lotName(lot), futureLot: lot, stockType: 'ammunition', weight: '0.2 lb' }
const gun = { id: 'g', name: 'Guard pistol', quantity: 1, capacity: 6, loaded: 0 }
const profile = { kind: 'firearm', damageType: 'Ballistic', ammunition: ' 9MM ', magazineType: 'box' }
const actor = { hp: 9, inventory: [gun, reserve] }
const load = (changes = {}, rounds = 5, host = profile, ready = false) =>
  transferFuture({ ...actor, ...changes }, 'g', 'a', rounds, host, false, ready)

test('Future ammunition · loaded rounds preserve known weight in an unknown-weight firearm', () => {
  const { inventory } = load({ inventory: [gun, { ...reserve, quantity: 5 }] })
  expect(carrying({ inventory })).toMatchObject({ weight: 1, unknown: 1 })
})

test('Future ammunition · lot identity and ballistic firearm boundaries (Future pp. 73–74)', () => {
  expect(types).toEqual(['Deflecting', 'Plasma-coated', 'Seeker'])
  for (const type of types) {
    expect(normalizeLot({ type, designation: ' Echo ', caliber: ' 9mm ', quantity: 999 })).toEqual({ ...lot, type })
  }
  for (const bad of [null, {}, { ...lot, type: 'Rail gun shards' }, { ...lot, designation: '  ' }, { ...lot, caliber: 9 }]) {
    expect(normalizeLot(bad)).toBeUndefined()
  }
  expect(eligibleWeapon(gun, STARTING_GEAR_ITEMS['browning-high-power'])).toBe(true)
  for (const id of ['medium-bolt-action-hunting-rifle', 'bolt-action-hunting-rifle']) {
    const rifle = STARTING_GEAR_ITEMS[id]
    expect(eligibleWeapon({ ...gun, ...rifle }, rifle)).toBe(true)
    const linked = equipmentLoadout({ inventory: [{ ...gun, ...rifle }] }).weapons[0]
    expect(eligibleWeapon(linked.item, linked.profile)).toBe(true)
  }
  expect(eligibleWeapon(gun, { ...profile, ammunition: 'Crossbow bolts' })).toBe(false)
  expect(eligibleWeapon(gun, profile)).toBe(true)
  for (const other of [{ kind: 'melee' }, { attackType: 'Melee' }, { name: 'Rail gun' }, { name: 'Gauss rifle' },
    { ammunition: '2mm EC' }, { ammunition: 'Rockets' }, { damageType: 'Las' }, { magazineType: 'cell' }]) {
    expect(eligibleWeapon(gun, { ...profile, ...other })).toBe(false)
  }
  for (const other of [{ capacity: 0 }, { capacity: null }, { quantity: 2 }, { apocalypse: {} }, { stockType: 'ammunition' }]) {
    expect(eligibleWeapon({ ...gun, ...other }, profile)).toBe(false)
  }
})

test('Future ammunition · catalog changes block incompatible shots and reconcile the magazine on unloading', () => {
  const weapon = { ...gun, stockUnit: 'weapon', catalogId: 'homebrew.pistol', ammunition: '9mm' }
  const old = { ...profile, name: gun.name, id: weapon.catalogId, stockUnit: 'weapon', magazineCapacity: 6 }
  const loaded = load({ inventory: [weapon, reserve] }, 5, old)
  const saved = { ...actor, ...loaded, equipped: { weaponIds: ['g'] } }
  for (const patch of [{ ammunition: '10mm' }, { magazineCapacity: 4 }, { damageType: 'Fire' }]) {
    const updated = { ...old, ammunition: '9mm', ...patch }
    const character = refreshCatalogGear(saved, new Map([[old.id, updated]]))
    const equipment = equipmentLoadout(character, [updated])
    expect(equipment.weapons[0].equipped).toBe(false)
    expect(equipment.weapons[0].blocked).toContain('Unload')
    let after
    const actions = inventoryActions({ character, equipment, catalog: { items: [updated] },
      persist: value => { after = value; return 'Saved.' } })
    expect(actions.removeInventory('a').ok).toBe(false)
    expect(actions.reloadWeapon(hero => transferFuture(hero, 'g', 'a', 0, updated, true), 'g').ok).toBe(true)
    expect(after.inventory[0]).toMatchObject({ loaded: 0, capacity: updated.magazineCapacity, ammunition: updated.ammunition })
    expect(after.inventory[1].quantity).toBe(20)
    expect(transferFuture(after, 'g', 'a', 5, updated).error).toBeTruthy()
  }
})

test('Future ammunition · load and return only unspent rounds to their original lot despite profile changes', () => {
  const inventory = load().inventory
  expect(inventory[0]).toMatchObject({ loaded: 5, futureLoad: { ...lot, sourceId: 'a', weight: .2 } })
  expect(inventory[1].quantity).toBe(15)
  expect(gun.loaded).toBe(0)
  expect(reserve.quantity).toBe(20)
  expect(load({ inventory }, 1).error).toBeTruthy()
  const fired = { ...inventory[0], loaded: 3 }
  const other = { ...reserve, id: 'b' }
  const unload = (source, id = 'a') => transferFuture({ ...actor, inventory: [fired, source, other] },
    'g', id, undefined, undefined, true)
  expect(unload(inventory[1], 'b').error).toBeTruthy()
  for (const invalid of [{ carryStatus: 'stored' }, { quantity: Number.MAX_SAFE_INTEGER },
    { futureLot: { ...lot, type: 'Deflecting' } }, { name: 'Other' }]) {
    expect(unload({ ...inventory[1], ...invalid }).error).toBeTruthy()
  }
  expect(unload(inventory[1]).inventory).toEqual([gun, { ...reserve, quantity: 18 }, other])
})

test('Future ammunition · reject invalid counts, unknown or occupied loads, incompatible calibers and unavailable stock', () => {
  for (const n of [-1, 0, 1.5, 7, Infinity, '1']) expect(load({}, n).error).toBeTruthy()
  for (const changes of [{ loaded: 1 }, { loaded: undefined }, { ammunition: '10mm' }, { carryStatus: 'stored' }]) {
    expect(load({ inventory: [{ ...gun, ...changes }, reserve] }).error).toBeTruthy()
  }
  for (const changes of [{ quantity: 4 }, { quantity: 7.5 }, { stockType: 'ingredient' }, { carryStatus: 'stored' }]) {
    expect(load({ inventory: [gun, { ...reserve, ...changes }] }).error).toBeTruthy()
  }
  const result = load({ inventory: [gun, { ...reserve, weight: undefined }] }, 6, { ...profile, ammunition: '' })
  expect(result.inventory[0]).toMatchObject({ loaded: 6, futureLoad: { weight: null } })
})

test('Future ammunition · disabled actions, prepared magazines and Quick Reload (Core pp. 87, 96–98, 136)', () => {
  const quick = { hp: 0, feats: [{ name: 'Quick Reload' }] }
  for (const magazineType of ['box', 'cylinder']) {
    const host = { ...profile, magazineType }
    expect(transferAction(actor, host, false, true)).toBe('move')
    expect(transferAction(quick, host, false, true)).toBe('free')
    expect(load(quick, 2, host, true).inventory[0].loaded).toBe(2)
    expect(load(quick, 2, host, true).changes).toBeUndefined()
    expect(load({ hp: 0 }, 2, host).error).toBeTruthy()
  }
  const internal = { ...profile, magazineType: 'internal' }
  expect(load(quick).error).toBeTruthy()
  expect(load({ hp: 0 }, 2, internal, true).error).toBeTruthy()
  expect(load(quick, 2, internal).changes.abilityUses['round:disabled-action']).toBe(1)
  expect(transferAction(actor, profile, true)).toBe('confirm')
  expect(transferAction(actor, {})).toBe('confirm')
  expect(load({ hp: -11 }).error).toBeTruthy()
  for (const flag of ['round:disabled-action', 'round:disabled-attack', 'round:suppression']) {
    expect(load({ abilityUses: { [flag]: 1 } }).error).toBeTruthy()
  }
})
