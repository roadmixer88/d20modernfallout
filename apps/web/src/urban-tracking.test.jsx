// @vitest-environment jsdom
import React, { act } from 'react'
import { test, expect } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { saveCharacter } from './character-storage.js'
import { progressionCatalog } from '../../../packages/compendium/advancement.js'
import { listCampaignRules } from '../../../packages/compendium/campaign-rules.js'
import { advancedFeatures } from '../../../packages/rules/advanced-features.js'
import { urbanTracking } from '../../../packages/rules/urban-tracking.js'

test('Urban tracking · population thresholds and complete groups and days (Future p. 16)', () => {
  const plan = (population, group = 1, hours = 0) => urbanTracking({ population, group, hours })
  for (const [start, end, dc, dice] of [
    [1, 1999, 5, '1d4'], [2000, 9999, 10, '1d4+1'], [10000, 49999, 15, '2d4'],
    [50000, 99999, 20, '2d4+1'], [100000, 499999, 25, '3d4'], [500000, 999999, 30, '3d4+1'],
  ]) {
    for (const population of [start, end]) expect(plan(population)).toMatchObject({ dc, dice })
  }
  expect(plan(100, 2, 23).dc).toBe(5)
  expect(plan(100, 6, 24).dc).toBe(4)
  expect(plan(100, 0)).toBeNull()
  expect(plan(100, 1, -1)).toBeNull()
})

async function skills(feats) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'tracker', created: true, feats })
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'skills'))
  click(root.querySelector('.urban-tracking summary'))
  return root
}

test('Urban tracking · Tracer bonus feat enables the fast Gather Information roll without rolling the secret count', async () => {
  const hero = progressionCatalog(sampleCharacter, listCampaignRules()).classes.find(row => row.name === 'Tracer')
  const { feats, errors } = advancedFeatures({ ...sampleCharacter, feats: [] }, {}, { hero, levels: 1 },
    { features: { 'future.rule.tracer-target-species': 'Human' } })
  expect(errors).toEqual([])
  expect(feats.map(row => row.name)).toContain('Urban Tracking')
  const root = await skills(feats)
  const panel = root.querySelector('.urban-tracking')
  const field = name => panel.querySelector('[name="' + name + '"]')
  changeValue(field('population'), '10000')
  changeValue(field('group'), '3')
  changeValue(field('hours'), '48')
  click(field('hidden'))
  expect(panel.textContent).toContain('DC 21 (base 15) · 60 minutes')
  const button = panel.querySelector('button.roll-button')
  const bonus = () => Number(button.textContent.match(/\(([+-]?\d+)\)/)[1])
  const normal = bonus()
  click(field('fast'))
  expect(bonus()).toBe(normal - 5)
  changeValue([...root.querySelectorAll('select')].find(select => select.textContent.includes('All-out')), 'All-out')
  expect(bonus()).toBe(normal - 9)
  expect(panel.textContent).toContain('30 minutes per check. GM secretly rolls 2d4')
  click(button)
  expect(root.textContent).toContain('Urban Tracking · Gather Information vs DC 21')
})

test('Urban tracking · without the feat only ordinary questioning is available', async () => {
  const panel = (await skills([])).querySelector('.urban-tracking')
  expect(panel.textContent).toContain('1d4+1 hours')
  expect(panel.querySelector('button.roll-button')).toBeNull()
})
