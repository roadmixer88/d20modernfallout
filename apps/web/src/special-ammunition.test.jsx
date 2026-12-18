// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { nanoPlan, needlePlan } from '../../../packages/rules/special-ammunition.js'

afterEach(() => vi.restoreAllMocks())

async function open(feats = []) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'wire', created: true, feats })
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const panel = root.querySelector('.special-ammunition')
  click(panel.querySelector('summary'))
  const field = name => panel.querySelector('[name="' + name + '"]')
  const change = (name, value) => changeValue(field(name), value)
  const approve = () => { change('designation', 'Echo'); click(field('approved')) }
  return { panel, field, change, approve }
}

test('Special ammunition · nanoround purchase, material and delayed duration (FUTURE-23)', async () => {
  const { panel, field, change, approve } = await open()
  const before = loadCharacter(localStorage)
  change('weapon', 'handgun')
  change('setting', 'Bone tissue')
  approve()
  change('purchase', '8')
  expect(panel.textContent).toContain('Purchase DC 12')
  change('setting', 'Nerve tissue')
  expect(field('approved').checked).toBe(false)
  click(field('approved'))
  const roll = panel.querySelector('fieldset button')
  expect(roll.disabled).toBe(true)
  click(field('hit'))
  vi.spyOn(Math, 'random').mockReturnValue(.99)
  click(roll)
  expect(panel.textContent).toContain('4 following rounds · 1d2 Dexterity / 1d3 Intelligence')
  expect(panel.querySelector('fieldset').disabled).toBe(true)
  expect(loadCharacter(localStorage)).toEqual(before)
  const plan = (setting, weapon = 'longarm') => nanoPlan({ setting, weapon, purchase: '4' })
  expect(plan('Metal').damage).toBe('1d2 hardness / 1d2 hit points')
  expect(plan('Wood').damage).toBe('1d3+1 hardness / 1d3+1 hit points')
  expect(plan('Flesh tissue').damage).toBe('1d4 Constitution')
  expect(plan('Bone tissue').damage).toBe('1d4 Strength')
  expect(plan('Metal', 'melee')).toBeUndefined()
})

test('Special ammunition · needle weapon limits, jam and burst (Future Tech pp. 20–21)', async () => {
  const { panel, field, change, approve } = await open([{ name: 'Burst Fire' }])
  change('model', 'Needle pistol')
  approve()
  change('loaded', '81')
  expect(panel.textContent).toContain('within magazine capacity')
  change('loaded', '80')
  expect(panel.textContent).toContain('5 ft square · 2d4 piercing before modifiers · spend 10 on firing · 70 remaining')
  click(field('poison'))
  expect(panel.textContent).toContain('Poison jams')
  click(field('poison'))
  click(field('burst'))
  expect(panel.textContent).toContain('One target · 4d4 piercing before modifiers · spend 5')
  change('model', 'Needle rifle')
  expect(field('approved').checked).toBe(false)
  approve()
  change('loaded', '200')
  expect(panel.textContent).toContain('Confirm rifle area with the GM · 2d6 piercing')
  change('loaded', '9')
  expect(panel.textContent).toContain('Reload before firing')
  expect(needlePlan({}, { model: 'Needle rifle', loaded: 20, burst: true }).blocked).toContain('feat required')
})
