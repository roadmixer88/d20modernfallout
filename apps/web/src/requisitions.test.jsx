// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { restrictions, marketPurchase, requisition, issueDelivery } from '../../../packages/rules/requisitions.js'

const hero = { ...sampleCharacter, created: true, id: 'quartermaster', level: 5, effectiveLevel: 7,
  abilities: sampleCharacter.abilities.map(row => row.key === 'CHA' ? { ...row, score: 12, mod: '+1' } : row) }
const fixture = { dc: 19, restriction: 'Military', authorized: true, stock: true, purpose: 'Necessary', proficient: true, returned: true }

async function open(method) {
  saveCharacter(localStorage, hero)
  const root = render(<CharacterSheet />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  click(root.querySelector('.transactions summary'))
  changeValue(root.querySelector('[aria-label="Transaction method"]'), method)
  const panel = root.querySelector(method === 'issue' ? '.faction-issue' : '.license')
  const field = name => [...panel.querySelectorAll('label')].find(label => label.textContent.trim().startsWith(name)).querySelector('input,select')
  return { root, panel, field, set: (name, value) => changeValue(field(name), value), status: () => panel.querySelector('[role=status]').textContent }
}

test('Requisitions · every restriction and expedited market wait (Core pp. 94–95)', () => {
  for (const [name, license, premium, issue] of [
    ['Licensed', 10, 1, -2], ['Restricted', 15, 2, -4], ['Military', 20, 3, -6], ['Illegal', 25, 4, -8],
  ]) {
    expect(restrictions[name]).toEqual({ license, premium, days: premium, issue })
    expect(marketPurchase(name, 19, 0)).toEqual({ price: 19 + premium, days: premium })
    expect(marketPurchase(name, 19, premium - 1)).toEqual({ price: 18 + 2 * premium, days: 1 })
    expect(marketPurchase(name, 19, premium)).toBeUndefined()
    expect(marketPurchase(name, 19, .5)).toBeUndefined()
  }
})

test('Requisitions · license and market are alternatives in Gear', async () => {
  const { set, status, panel } = await open('license')
  set('Restriction', 'Military')
  expect(status()).toContain('License DC 20 · 3 days')
  expect(panel.textContent).toContain('Knowledge (business) DC 20')
  set('Purchase route', 'market')
  set('Item purchase DC', '19')
  expect(status()).toContain('DC 22 · Wait 3 days')
  set('Days cut', '2')
  expect(status()).toContain('DC 24 · Wait 1 day')
  expect(panel.textContent).not.toContain('Knowledge (business)')
  set('Days cut', '3')
  expect(status()).toContain('at least one day')
  expect(loadCharacter(localStorage).saves).toEqual(hero.saves)
})

test('Requisitions · CORE-15 adds five before actual level, gates stock and authorization, and checks delivery', async () => {
  const check = requisition(hero, fixture)
  expect(check.modifier).toBe(10)
  expect(check.targets).toEqual(['level.check'])
  expect(issueDelivery(check, 12 + check.modifier, false)).toBe('24 hours')
  expect(issueDelivery(check, 18, true)).toBe('Not issued')
  expect(issueDelivery(check, 19, true)).toBe('1d4 hours')
  for (const [purpose, expected] of [['Necessary', 8], ['Obvious', 6], ['Peripheral', 4], ['No obvious use', 0]]) {
    expect(requisition(hero, { ...fixture, purpose, rare: true }).modifier).toBe(expected)
  }
  const { root, set, field, status, panel } = await open('issue')
  const before = loadCharacter(localStorage).inventory
  set('Item purchase DC', '19')
  set('Restriction', 'Military')
  set('Assignment use', 'Necessary')
  for (const name of ['Skilled', 'All prior', 'Faction authorized']) click(field(name))
  expect(panel.querySelector('button')).toBeNull()
  click(field('In faction stock'))
  expect(panel.textContent).toContain('Roll requisition +10 vs DC 19')
  click(panel.querySelector('button'))
  expect(root.querySelector('.roll-label').textContent).toContain('Faction requisition')
  set('Final check', '22')
  expect(status()).toBe('24 hours')
  set('Final check', '24')
  expect(status()).toBe('1d4 hours')
  click(field('Rare'))
  expect(field('Final check').value).toBe('')
  expect(panel.textContent).toContain('Roll requisition +8')
  click(field('Especially common'))
  expect(field('Rare').checked).toBe(false)
  expect(loadCharacter(localStorage).inventory).toEqual(before)
})
