import { expect, test } from 'vitest'
import { eras, zones, exposurePreset, radiationExposure } from '../../../packages/rules/radiation.js'
import { debrisExposure } from '../../../packages/rules/apocalypse-ammo.js'

test('Radiation rules · accumulated rounds round up before qualifying total cover and feats', () => {
  const source = { kind: 'source', intensity: 'high', rounds: 12, hardness: 19 }
  expect(radiationExposure({}, source)).toMatchObject({
    duration: '10 minutes', base: 'High', covered: 'Moderate', degree: 'Moderate', dc: 18,
  })
  const actor = { feats: [{ name: 'Rad Soaker' }] }
  expect(radiationExposure(actor, source).degree).toBe('Low')
  expect(radiationExposure({ ...actor, mutations: ['Radiation Resistance'] }, source).degree).toBe('Mild')
  expect(radiationExposure(actor, { ...source, hardness: 30 })).toMatchObject({
    degree: 'None', dc: null, damageSpec: null, incubationSpec: null, worsens: false,
  })
})

test('Radiation rules · moderate reactor and irradiated debris agree across duration boundaries', () => {
  for (const rounds of [0, 1, 2, 10, 11, 100, 101, 600, 601, 14400]) {
    const result = radiationExposure({}, { kind: 'source', intensity: 'moderate', rounds })
    expect(result).toMatchObject({ ...debrisExposure({}, rounds), core: null, future: result.base })
  }
  for (const rounds of [-1, 1.5, 14401, NaN]) expect(radiationExposure({}, { rounds })).toBeUndefined()
  expect(radiationExposure({}, { hardness: -1 })).toBeUndefined()
})

test('Radiation rules · 2277 retains all five disputed Core and Fallout entries before cover', () => {
  for (const [kind, intensity, rounds, core, future] of [
    ['area', 'light', 601, 'Mild', 'Low'],
    ['area', 'moderate', 14400, 'Low', 'Moderate'],
    ['area', 'high', 14400, 'Moderate', 'High'],
    ['source', 'high', 14400, 'Severe', 'High'],
    ['source', 'severe', 1, 'Moderate', 'High'],
  ]) {
    expect(radiationExposure({}, { kind, intensity, rounds, hardness: 10 }))
      .toMatchObject({ core, future, base: core })
  }
})

test('Radiation rules · direct degrees bypass time and cover with incubation and zero minimum damage', () => {
  for (const [degree, dc, hours, dice, modifier] of [
    ['Mild', 12, null, '1d4', -2],
    ['Low', 15, '4d6', '1d6', -2],
    ['Moderate', 18, '3d6', '1d6', -1],
    ['High', 21, '2d6', '1d6', 0],
    ['Severe', 24, '1d6', '2d6', 0],
  ]) {
    expect(radiationExposure({}, { kind: 'direct', degree, hardness: 50 })).toMatchObject({
      degree, dc, incubation: hours ? hours + ' hours' : '1 day',
      incubationSpec: hours ? { dice: hours, modifier: 0 } : null,
      damageSpec: { dice, modifier, minimum: 0 }, duration: null,
    })
  }
})

test('Radiation rules · Radiation Beam separates direct damage and fixed save from low sickness', () => {
  expect(radiationExposure({}, { kind: 'beam' })).toMatchObject({
    degree: 'Low', dc: 18, directDamage: '5d6', incubation: '4d6 hours', damage: '1d6−2',
  })
  expect(radiationExposure({ species: 'Ghoul' }, { kind: 'beam' }))
    .toMatchObject({ immune: true, dc: null, directDamage: '5d6' })
})

test('Radiation rules · only higher exposure worsens sickness and Ignore Radiation preserves buildup', () => {
  const actor = levels => ({ species: 'Ghoul', classes: [{ name: 'Glowing One', levels }] })
  const direct = degree => ({ kind: 'direct', degree, existing: 'High' })
  expect(radiationExposure(actor(1), direct('High'))).toMatchObject({ ignoreDamage: true, worsens: false })
  expect(radiationExposure(actor(3), direct('Severe'))).toMatchObject({ ignoreDamage: false, worsens: true })
  expect(radiationExposure(actor(4), direct('Severe'))).toMatchObject({ ignoreDamage: true, degree: 'Severe', dc: 24 })
  expect(radiationExposure({}, direct('Moderate')).worsens).toBe(false)
})

test('Radiation rules · all 40 campaign cells at the upper duration bounds', () => {
  for (const [kind, intensity, expected] of [
    ['area', 'light', 'Mild Mild Mild Mild Mild'],
    ['area', 'moderate', 'Mild Mild Low Low Low'],
    ['area', 'high', 'Low Low Moderate Moderate Moderate'],
    ['area', 'severe', 'Moderate Moderate High High Severe'],
    ['source', 'mild', 'Mild Mild Low Low Low'],
    ['source', 'moderate', 'Low Low Moderate Moderate Moderate'],
    ['source', 'high', 'Moderate Moderate High High Severe'],
    ['source', 'severe', 'Moderate High Severe Severe Severe'],
  ]) {
    expect([1, 10, 100, 600, 14400].map(rounds =>
      radiationExposure({}, { kind, intensity, rounds }).degree)).toEqual(expected.split(' '))
  }
})

test('Fallout presets · residual areas, flash sources, nearby traits and creature triggers', () => {
  const table = zones.map(zone => eras.map(era => exposurePreset('residual', zone, era).intensity ?? '-').join(' '))
  expect(table).toEqual(['severe high moderate light', 'moderate light - -', 'light - - -', '- - - -'])
  expect(exposurePreset('flash', 'Crater')).toBeNull()
  expect(zones.slice(1).map(zone => radiationExposure({}, exposurePreset('flash', zone)).base))
    .toEqual(['Moderate', 'Low', 'Mild'])
  expect(radiationExposure({}, { ...exposurePreset('nearby'), rounds: 11 }).base).toBe('Low')
  expect(exposurePreset('lowBite').degree).toBe('Low')
  expect(exposurePreset('moderateBite').degree).toBe('Moderate')
  expect(Array.from({ length: 10 }, (_, i) => exposurePreset('irradiate', null, null, i + 1).degree))
    .toEqual(['Mild', 'Mild', 'Low', 'Low', 'Moderate', 'Moderate', 'High', 'High', 'Severe', 'Severe'])
})
