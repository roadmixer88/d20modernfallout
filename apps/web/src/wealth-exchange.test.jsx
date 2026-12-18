// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter, loadSheet, saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { purchase, sale, reward, wealthBonus, availableWealth } from '../../../packages/rules/wealth.js'

afterEach(() => vi.restoreAllMocks())
const saved = () => loadCharacter(localStorage)
async function open(method, key = 'first') {
  const root = render(<CharacterSheet key={key} />)
  await act(async () => changeValue(root.querySelector('#section'), 'gear'))
  const panel = root.querySelector('.transactions')
  click(panel.querySelector('summary'))
  changeValue(panel.querySelector('select'), method)
  const fields = () => panel.querySelectorAll('input[type=number]')
  const boxes = () => panel.querySelectorAll('input[type=checkbox]')
  const button = text => [...panel.querySelectorAll('button')].find(b => b.textContent === text)
  const press = text => click(button(text))
  const set = (value, index = 0) => changeValue(fields()[index], String(value))
  return { panel, set, boxes, button, press }
}

test('Wealth exchange · automatic threshold, zero Wealth, marginal costs and reduced sale values', () => {
  expect(purchase(0, 10).blocked).toBe(true)
  expect(purchase(0, 9)).toMatchObject({ blocked: false, canTake: false })
  expect(purchase(15, 15)).toMatchObject({ automatic: true, change: { formula: '1' } })
  expect(purchase(14, 14).change.formula).toBe('0')
  expect(purchase(5, 11)).toMatchObject({ needed: 6, change: { formula: '1' } })
  expect(purchase(5, 18).change.formula).toBe('1d6 + 1')
  for (const [dc, formula] of [[13, '1'], [15, '2'], [19, '2'], [20, '1d6 + 1'], [22, '1d6 + 1'], [24, '1d6 + 1'], [25, '2d6 + 1']]) {
    expect(purchase(9, dc).change.formula).toBe(formula)
  }
  expect(sale(15, 18, false)).toMatchObject({ value: 15, change: { formula: '1' } })
  expect(sale(15, 18, true)).toMatchObject({ value: 12, change: { formula: '0' } })
  expect(sale(0, 19, false).change.formula).toBe('2d6 + 1')
})

test('Wealth exchange · fixed prices stay separate, a failed purchase costs nothing and the approved retry persists once', async () => {
  const before = saved().inventory
  const { panel, set, boxes, press, button } = await open('local')
  expect(panel.textContent).toContain('accepted currency')
  expect(panel.querySelector('button')).toBeNull()
  changeValue(panel.querySelector('input'), '1.15')
  set(3)
  expect(panel.textContent).toContain('Pay 3.45 in the accepted currency')
  expect(wealthBonus(saved())).toBe(3)
  changeValue(panel.querySelector('select'), 'buy')
  set(15)
  expect(button('Take 10').disabled).toBe(true)
  click(boxes()[1])
  press('Take 10')
  expect(panel.textContent).toContain('Purchase failed')
  expect(wealthBonus(saved())).toBe(3)
  press('Prepare retry')
  expect(boxes()[1].checked).toBe(false)
  click(boxes()[0])
  click(boxes()[1])
  vi.spyOn(Math, 'random').mockReturnValue(0)
  press('Take 10')
  expect(panel.textContent).toContain('Recorded Wealth 3 → 1')
  expect(wealthBonus(saved())).toBe(3)
  press('Apply Wealth change')
  expect(button('Apply Wealth change')).toBeUndefined()
  expect(wealthBonus(saved())).toBe(1)
  const salePanel = await open('sell', 'reload')
  expect(salePanel.panel.textContent).toContain('Current Wealth 1')
  salePanel.set(10)
  click(salePanel.boxes()[0])
  expect(salePanel.panel.textContent).toContain('Sale value 4')
  click(salePanel.boxes()[1])
  salePanel.press('Calculate gain')
  salePanel.press('Apply Wealth change')
  expect(wealthBonus(saved())).toBe(2)
  expect(saved().inventory).toEqual(before)
})

test('Wealth exchange · effective eligibility, d20 modifiers and recorded balance remain separate', async () => {
  const condition = (target, value) => ({ id: target, name: target, effects: [{ op: 'add', target, value }] })
  const hero = { ...sampleCharacter, id: 'buyer', created: true, conditions: [condition('stat.wealth', -3), condition('roll.d20', -2)] }
  saveCharacter(localStorage, hero)
  const { set, panel, boxes, press, button } = await open('buy')
  set(10)
  expect(panel.textContent).toContain('unavailable')
  set(9)
  expect(button('Take 10')).toBeUndefined()
  click(boxes()[1])
  vi.spyOn(Math, 'random').mockReturnValue(.45)
  press('Roll Wealth')
  expect(panel.textContent).toContain('Check 8 · Purchase failed')
  press('Prepare retry')
  set(8)
  click(boxes()[1])
  press('Roll Wealth')
  press('Apply Wealth change')
  expect(wealthBonus(saved())).toBe(2)
  expect(availableWealth(saved())).toBe(0)
})

test('Wealth exchange · malformed Wealth values cannot replace the sample on the next save', () => {
  const key = 'd20-modern-fallout-rowan-v1'
  for (const row of [['Wealth', {}], ['Wealth', '+3', [['Purchase', {}]]]]) {
    const raw = JSON.stringify({ progression: { level: 3, saves: [row] } })
    localStorage.setItem(key, raw)
    const { character, blocked } = loadSheet(localStorage)
    expect(blocked.sample).toBe(true)
    expect(saveCharacter(localStorage, character, [], blocked)).toContain('Session only')
    expect(localStorage.getItem(key)).toBe(raw)
  }
})

test('Adventure rewards · all twenty levels, combined floor, equal split and one assigned remainder', async () => {
  for (let i = 1; i <= 20; i++) expect(reward(i, 1, false).total).toBe(i + 3)
  expect(reward(1, 2, true).lookup).toBe(1)
  expect(reward(42, 1, true)).toBeUndefined()
  expect(reward(3, 0, false)).toBeUndefined()
  const { panel, boxes, set, press } = await open('award')
  set(11)
  set(3, 1)
  expect(panel.textContent).toContain('Table level 5 · Award 8 · 2 each, 2 left')
  click(boxes()[1])
  press('Apply approved share to this hero')
  expect(wealthBonus(saved())).toBe(6)
})

test('On-hand objects · during play check applies −10 with permission and never spends Wealth', async () => {
  const { set, boxes, press, panel, button } = await open('hand')
  set(11)
  click(boxes()[0])
  expect(button('Roll Wealth at −10').disabled).toBe(true)
  set(5)
  expect(boxes()[0].checked).toBe(false)
  click(boxes()[0])
  const die = vi.spyOn(Math, 'random').mockReturnValue(.5)
  press('Roll Wealth at −10')
  expect(panel.textContent).toContain('Unavailable.')
  die.mockReturnValue(.55)
  press('Roll Wealth at −10')
  expect(panel.textContent).toContain('On hand.')
  expect(wealthBonus(saved())).toBe(3)
})
