import { expect, test } from 'vitest'
import { resolveStartingEquipment as resolve } from '../../../packages/rules/starting-equipment.js'

test('uses the Paramilitary category roll and keeps each weapon and its spare reloads separate', () => {
  const build = { species: 'Human', background: 'Paramilitary', selections: {
    sidearm: 'browning-high-power', longarm: 'medium-bolt-action-hunting-rifle',
  } }
  expect(resolve(build).requiredRolls).toEqual([expect.objectContaining({ id: 'longarmCategory' })])
  const conventional = resolve({ ...build, rolls: { longarmCategory: 70 }, loaded: { longarm: 2 } })
  expect(conventional.problems).toEqual([])
  expect(conventional.inventory).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Leather Armor' }),
    expect.objectContaining({ name: 'Medium Bolt-Action Hunting Rifle', loaded: 2, capacity: 3 }),
    expect.objectContaining({ id: 'starting-gear-longarm-reserve', quantity: 9 }),
    expect.objectContaining({ id: 'starting-gear-sidearm-reserve' }),
  ]))
  const automatic = resolve({ ...build, rolls: { longarmCategory: 71 } })
  expect(automatic.groups.find(group => group.id === 'longarm').options.map(item => item.id))
    .toEqual(['thompson-m1928', 'ak112'])
  expect(automatic.problems).not.toEqual([])
})

test('gates the Tribal firearm roll and Reaver energy rolls on eligible stock', () => {
  const tribal = { species: 'Human', background: 'Tribal', selections: { weapon: 'club', water: 'milk-skin' } }
  expect(resolve(tribal).problems).toContain('Confirm whether the required stock is available.')
  const melee = resolve({ ...tribal, hasLocalFirearms: false })
  expect(melee.problems).toEqual([])
  expect(melee.requiredRolls).toEqual([])
  const firearm = resolve({ ...tribal, hasLocalFirearms: true, rolls: { localFirearm: 40 } })
  expect(firearm.groups[0].label).toBe('Firearm')
  expect(resolve({ ...tribal, hasLocalFirearms: true, rolls: { localFirearm: 41 } }).groups[0].label).toBe('Melee weapon')

  const reaver = { species: 'Human', background: 'Reaver' }
  expect(resolve({ ...reaver, hasPl6Source: false }).requiredRolls).toEqual([])
  const rifle = resolve({ ...reaver, hasPl6Source: true, rolls: { energyWeapon: 45, energyCategory: 76 },
    selections: { weapon: 'wattz-2000' } })
  expect(rifle.problems).toEqual([])
  expect(rifle.inventory).toContainEqual(expect.objectContaining({ stockType: 'MFC', quantity: 2 }))
})

test('validates the loaded count separately from a Super Mutant package spare reload', () => {
  const build = { species: 'Super Mutant', selections: { weapon: 'bolt-action-hunting-rifle' } }
  expect(resolve({ ...build, loaded: { weapon: 4 } }).problems[0]).toContain('0 to 3')
  const result = resolve({ ...build, loaded: { weapon: 3 } })
  expect(result.problems).toEqual([])
  expect(result.inventory).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'Large Bolt-Action Hunting Rifle', loaded: 3 }),
    expect.objectContaining({ id: 'starting-gear-weapon-reserve', quantity: 3 }),
  ]))
})
