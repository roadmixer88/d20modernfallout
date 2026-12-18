// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { prepareInventoryRow } from './character-inventory.js'
import { pendingAttack } from '../../../packages/rules/injury-recovery.js'
import { resolveGrenade } from '../../../packages/rules/future-grenades.js'
import { changeValue, click, render } from './test-dom.js'

afterEach(() => vi.restoreAllMocks())
const saved = () => loadCharacter(localStorage)
const item = () => saved().inventory[0]
const go = (root, section) => act(async () => changeValue(root.querySelector('#section'), section))
const use = root => root.querySelector('.grenade-use')
async function gear(key) {
  const root = render(<CharacterSheet key={key} />)
  await go(root, 'gear')
  return root
}

async function acquire(model, hp = 10) {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'hero', species: 'Human', hp,
    inventory: [], attacks: [], armor: [], feats: [], conditions: [] })
  const root = await gear('add')
  const panel = root.querySelector('.future-grenades')
  click(panel.querySelector('summary'))
  const field = name => panel.querySelector('[name="' + name + '"]')
  changeValue(field('model'), model)
  click(field('approved'))
  changeValue(field('designation'), ' Echo ')
  expect(field('approved').checked).toBe(false)
  click(panel.querySelector('button'))
  expect(saved().inventory).toHaveLength(0)
  click(field('approved'))
  click(panel.querySelector('button'))
  expect(item()).toMatchObject({ quantity: 1, prototypeGrenade: { model, designation: 'Echo', approved: true } })
  expect(use(root).textContent).toContain('10 ft printed increment')
  vi.spyOn(Math, 'random').mockReturnValue(.5)
  return root
}

test('PL 7 grenades · gravitic landing spends once and preserves the disabled attack (Core pp. 149–150)', async () => {
  const root = await acquire('Gravitic grenade', 0)
  await go(root, 'combat')
  click(root.querySelector('.special-attacks summary'))
  const view = root.querySelector('.thrown-explosive')
  click(view.querySelector('summary'))
  for (const input of view.querySelectorAll('input')) changeValue(input, '10')
  click(view.querySelector('button'))
  expect(view.textContent).toContain('Last landing')
  await go(root, 'gear')
  expect(use(root).textContent).toContain('10 ft radius')
  click(use(root).querySelector('button'))
  expect(pendingAttack(saved())).toBe(true)
  expect(saved().hp).toBe(0)
  const after = use(await gear('reload'))
  expect(after.textContent).toContain('24 bludgeoning damage. Each creature that succeeds on Reflex DC 15 takes 12.')
  expect(after.querySelector('button')).toBeNull()
  expect(item().quantity).toBe(0)
  expect(prepareInventoryRow({ quantity: 1 }, item()).row).toEqual(item())
})

test('PL 7 grenades · FUTURE-38 shared cloud rounds survive reload and stop at ten', async () => {
  const root = await acquire('Dissolver grenade')
  const original = item()
  const roll = vi.fn(() => 7)
  const spend = row => resolveGrenade({}, null, row, { action: 'throw' }, roll)
  expect(spend({ ...original, carryStatus: 'stored' }).error).toBeTruthy()
  expect(spend({ ...original, prototypeGrenade: undefined }).error).toBeTruthy()
  expect(roll).not.toHaveBeenCalled()
  expect(spend(original).row.grenadeEffect.half).toBe(3)
  click(use(root).querySelector('button'))
  expect(item()).toMatchObject({ quantity: 0, grenadeEffect: { round: 1, damage: 8, half: 4 } })
  const after = use(await gear('reload'))
  expect(after.textContent).toContain('5 ft radius')
  expect(after.textContent).toContain('Apply the save only once')
  expect(after.textContent).toContain('start of each turn')
  expect(spend(item()).error).toBeTruthy()
  for (let i = 2; i <= 10; i++) {
    click(after.querySelector('button'))
    expect(item().grenadeEffect.round).toBe(i)
  }
  expect(after.querySelector('button').disabled).toBe(true)
  expect(resolveGrenade({}, null, item(), { action: 'advance' }, roll).error).toBeTruthy()
})

test('PL 7 grenades · FUTURE-36 immune and successful targets bypass stun and double failure rolls duration', async () => {
  const panel = use(await acquire('Stun grenade'))
  expect(panel.textContent).toContain('15 ft radius')
  const submit = () => click(panel.querySelector('button'))
  submit()
  const choose = (name, result) => changeValue(panel.querySelector('[name="' + name + '"]'), result)
  for (const result of ['immune', 'passed']) {
    choose('target', result)
    expect(panel.querySelector('[name="fortitude"]')).toBeNull()
    submit()
    expect(item().grenadeEffect).toEqual({ target: result })
  }
  for (const result of ['passed', 'failed']) {
    choose('target', 'failed')
    expect(panel.querySelector('button').disabled).toBe(true)
    choose('fortitude', result)
    submit()
    expect(item().grenadeEffect.rounds).toBe(result === 'passed' ? undefined : 3)
  }
  expect(use(await gear('reload')).textContent).toContain('Stunned for 3 rounds')
  expect(item().quantity).toBe(0)
})
