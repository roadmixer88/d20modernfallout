import { expect, test } from 'vitest'
import { debrisExposure, loadCost, reloadApocalypse } from '../../../packages/rules/apocalypse-ammo.js'
import { wastelandWeapons, ammunitionLots } from '../../../packages/compendium/apocalypse-gear.js'
import { discharge } from '../../../packages/rules/apocalypse-load.js'
import { incompleteLoad } from '../../../packages/rules/carrying.js'

test('Apocalypse loads · rates, capacities, damage and TU lots follow the 2277 table', () => {
  expect(wastelandWeapons.map(({ profile: p, tradeUnits }) =>
    [p.name, p.rateOfFire, p.magazineCapacity, p.damage, p.rangeIncrementFeet, p.weightLb, tradeUnits])).toEqual([
    ['Dirty gun', '1', 1, '1d10', 20, 9, 6], ['Disc shooter', '1', 1, '1d8', 30, 7, 4],
    ['Rock launcher', '1', 1, '2d6', 10, 10, 6], ['Heavy rock launcher', '1', 1, '2d8', 20, 16, 8],
    ['Tire shredder', '1', 1, '3d6', 10, 24, 16],
  ])
  expect(ammunitionLots.slice(0, 3).map(row => [row.ammunition, row.quantity, row.tradeUnits]))
    .toEqual([['CO₂ cartridge', 1, 1], ['Disc shooter disks', 10, 1], ['Irradiated debris', 1, 3]])
})

test('Apocalypse loads · proximity uses the moderate source row, total cover and personal protections', () => {
  expect(debrisExposure({}, 0).degree).toBe('None')
  expect(debrisExposure({}, 14401)).toBeUndefined()
  expect(debrisExposure({}, 14400, 19).degree).toBe('Low')
  expect(debrisExposure({ feats: [{ name: 'Rad Soaker' }] }, 10).degree).toBe('Mild')
  expect(debrisExposure({ species: 'Ghoul' }, 11).immune).toBe(true)
})

const gas = 'CO₂ cartridge'
const weapon = (model, charges = 0) => ({ id: 'gun', customEquipment: { name: model },
  capacity: 1, loaded: 0, quantity: 1, apocalypse: { model, charges } })
const ammo = (name, quantity, weight) => ({ name, quantity, stockType: 'ammunition', weight })
const reload = (inventory, payload, changes = {}) => reloadApocalypse({ hp: 8, inventory, ...changes }, 'gun', payload)
const fast = { feats: [{ name: 'Quick Reload' }] }

test('Apocalypse loads · gas capacity, free projectiles and retained cartridge weight (Table 2-11)', () => {
  for (const [model, payload, charges] of [['Dirty gun', 'Debris', 2], ['Rock launcher', 'Rock', 5], ['Heavy rock launcher', 'Rock', 2]]) {
    const gun = weapon(model)
    expect(loadCost(gun, payload).action).toContain('separate move action')
    const { inventory } = reload([gun, ammo(gas, 1, '0.2 lb')], payload)
    expect(inventory[0]).toMatchObject({ loaded: 1, apocalypse: { model, charges, payload, cartridgeWeight: 0.2, payloadWeight: 0 } })
    expect(inventory[1].quantity).toBe(0)
    expect(incompleteLoad(inventory[0])).toBe(true)
    expect(incompleteLoad(discharge(inventory[0]))).toBe(false)
    expect(reload(inventory, payload).error).toBeTruthy()
    const fired = weapon(model, charges - 1)
    fired.apocalypse.cartridgeWeight = 0.2
    expect(loadCost(fired, payload).costs).toEqual({})
    expect(reload([fired], payload).inventory[0].apocalypse).toMatchObject({ charges: charges - 1, cartridgeWeight: 0.2 })
  }
})

test('Apocalypse loads · irradiated debris, disks and shuriken require exact loose ammunition (Table 2-12)', () => {
  for (const [model, payload, name] of [['Dirty gun', 'Irradiated debris', 'Irradiated debris'],
    ['Disc shooter', 'Disk', 'Disc shooter disks'], ['Disc shooter', 'Shuriken', 'Shuriken']]) {
    const gun = weapon(model, model === 'Dirty gun' ? 1 : 0)
    expect(loadCost(gun, payload).costs).toEqual({ [name]: 1 })
    const invalid = [gun, ammo(name + ' pack', 2), { ...ammo(name, 2), stockType: 'ingredient' },
      { ...ammo(name, 1), carryStatus: 'stored' }]
    expect(reload(invalid, payload).error).toBeTruthy()
    const { inventory } = reload([...invalid, ammo(name, 2, '0.5 lb')], payload)
    expect(inventory.at(-1).quantity).toBe(1)
    expect(inventory[0].apocalypse).toMatchObject({ payloadWeight: 0.5, cartridgeWeight: model === 'Dirty gun' ? null : 0 })
  }
})

test('Apocalypse loads · Tire shredder consumes one cartridge and four bolts atomically across carried stacks', () => {
  const gun = weapon('Tire shredder')
  expect(loadCost(gun, 'Bolts', fast)).toEqual({ costs: { [gas]: 1, 'Crossbow bolts': 4 }, action: 'Full-round action that provokes' })
  const stock = [gun, ammo(gas, 2), ammo('Crossbow bolts', 2, '1 lb'), { ...ammo('Crossbow bolts', 3), carryStatus: 'stored' }]
  const before = structuredClone(stock)
  expect(reload(stock, 'Bolts').error).toBeTruthy()
  expect(stock).toEqual(before)
  const { inventory } = reload([...stock, ammo('Crossbow bolts', 3, '0.5 lb')], 'Bolts')
  expect(inventory.map(row => row.quantity)).toEqual([1, 1, 0, 3, 1])
  expect(inventory[0].apocalypse).toMatchObject({ charges: 1, payloadWeight: 3, cartridgeWeight: null })
  expect(reload([...stock, ammo('Crossbow bolts', 2)], 'Bolts').inventory[0].apocalypse)
    .toMatchObject({ payloadWeight: 2, partialWeight: true })
})

test('Apocalypse loads · model, inventory and action gates including Quick Reload (Core pp. 87, 136)', () => {
  const gun = weapon('Rock launcher', 1)
  expect(loadCost(gun, 'Disk')).toBeUndefined()
  for (const patch of [{ quantity: 2 }, { carryStatus: 'stored' }, { loaded: 1 }, { capacity: 5 },
    { customEquipment: { name: 'Dirty gun' } }, { apocalypse: { model: 'Rock launcher', charges: 6 } }]) {
    expect(reload([{ ...gun, ...patch }], 'Rock').error).toBeTruthy()
  }
  for (const actor of [{ hp: 0 }, { hp: -2 }, { abilityUses: { 'round:suppression': 1 } },
    { conditions: [{ kind: 'ability', sourceId: 'core.total-defense' }] }]) {
    expect(reload([gun], 'Rock', actor).error).toBeTruthy()
  }
  expect(loadCost(gun, 'Rock', fast).action).toContain('Move action')
  const move = reload([gun], 'Rock', { ...fast, hp: 0 })
  expect(move.inventory[0].loaded).toBe(1)
  expect(move.changes.abilityUses['round:disabled-action']).toBe(1)
  expect(reload([weapon('Rock launcher'), ammo(gas, 1)], 'Rock', { ...fast, hp: 0 }).error).toContain('two actions')
  expect(reload([weapon('Tire shredder')], 'Bolts', { ...fast, hp: 0 }).error).toContain('full-round')
})
