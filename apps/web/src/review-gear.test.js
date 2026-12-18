import { test, expect } from 'vitest'
import { loadEquipmentCatalog } from '../../../packages/compendium/equipment-catalog.js'
import future from '../../../rules/converted/future-player-gear-pl7-8.json'
import tech from '../../../rules/converted/future-tech-player-advanced-gear.json'

const catalog = loadEquipmentCatalog().items
const stock = name => catalog.find(item => item.name === name)
const entry = name => [...future.records, ...tech.records].find(item => item.name === name)
const table = (book, name) => book.records.flatMap(record => record.rows ?? [])
  .find(row => (row.weapon ?? row.name) === name)

test('2277 armor access follows the PL 4–6 supply bands (Fallout pp. 74–75)', () => {
  for (const [progressLevel, names] of [
    [4, ['Leather Jacket', 'Leather Armor', 'Leather Armor MkII', 'Metal Armor', 'Metal Armor MkII']],
    [5, ['Combat Armor', 'Combat Armor MkII', 'Brotherhood Armor', 'Environmental Armor']],
    [6, ['Environmental Armor MkII', 'Tesla Armor', 'Power Armor', 'Hardened Power Armor',
      'Advanced Power Armor', 'Advanced Power Armor MkII']],
  ]) {
    for (const name of names) expect(stock(name)).toMatchObject({ stockUnit: 'armor', progressLevel })
  }
})

test('FUTURE-27 keeps the prototype grenade separate from Fallout plasma (Future Tech pp. 20–21, Fallout pp. 66–67)', () => {
  expect(stock('Plasma grenade')).toMatchObject({ progressLevel: 6, damage: '5d6', areaFeet: 20, reflexDC: 15 })
  expect(stock('Plasma grenade (Future Tech)')).toMatchObject({ progressLevel: 7, damage: '8d6', areaFeet: 5, reflexDC: 15 })
  expect(table(tech, 'Grenade, plasma')).toMatchObject({ damage: '8d6', burstRadiusFeet: 5, reflexDC: 15 })
  expect(entry('Plasma grenade').effects).toContainEqual({ op: 'set', target: 'attack.burstRadiusFeet', value: 5 })
})

test('FUTURE-28 robot damage survives a successful shutdown save (Future Tech p. 19)', () => {
  expect(stock('Gauss rifle (Future Tech)').special).toContain('double damage even on a successful save')
  const effects = entry('Gauss rifle').effects
  expect(effects.find(e => e.target === 'attack.damageMultiplier')).toMatchObject({
    value: 2, when: { ref: 'target.eligible' }, scope: { target: ['robot', 'mecha'] },
  })
  expect(effects.find(e => e.target === 'target.operational').when.args)
    .toContainEqual({ op: 'eq', args: [{ ref: 'failedFortitudeDC' }, 13] })
})

test('FUTURE-36 through FUTURE-38 align the PL 7 table and individual entries (Future pp. 73–74)', () => {
  for (const [name, stats] of [
    ['Stun grenade', { burstRadiusFeet: 15, reflexDC: 18 }],
    ['Plasma pistol', { purchaseDC: 17, restriction: 'Lic (+1)' }],
    ['Dissolver grenade', { burstRadiusFeet: 5, reflexDC: 15 }],
  ]) {
    expect(entry(name).itemStats).toMatchObject(stats)
    expect(table(future, name)).toMatchObject(stats)
  }
  expect(entry('Dissolver grenade').notes.join(' ')).toMatch(/starting its turn.*half damage that turn/)
})

test('FUTURE-39 and FUTURE-40 distinguish the seal and noise conditions (Future pp. 75–76)', () => {
  const bonuses = entry('Chameleonic Surface').effects.filter(e => e.target === 'skill.hide')
  expect(bonuses.filter(e => !e.when.includes('without an environmental seal')).map(e => e.value)).toEqual([10])
  expect(entry('Sound Suppressor (equipment)').effects).toContainEqual({
    op: 'add', target: 'skill.listen.dc', value: 10, when: 'to hear the modified item operating',
  })
})

test('FUTURE-26, FUTURE-41 and FUTURE-42 retain PL 8 reference corrections (Future Tech p. 25, Future pp. 77–78)', () => {
  expect(table(tech, 'Hellgel')).toMatchObject({ purchaseDC: 10, restriction: 'Lic (+1)' })
  expect(entry('Psionic grenade').notes.join(' ')).toContain('roll both saves independently')
  const boost = entry('Boost Armor')
  const speed = boost.effects.find(e => e.target === 'speed.landFeet')
  expect(speed.when).toContain('after applying')
  expect([boost.stats.speedAtBase30Feet, boost.stats.speedAtBase20Feet].map(base => base + speed.value)).toEqual([30, 25])
})
