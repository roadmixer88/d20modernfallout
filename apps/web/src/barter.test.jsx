// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { sampleCharacter } from './sample.js'
import { barterQuote, merchantOffer, wealthTrade } from '../../../packages/rules/barter.js'

test('Barter preview · both directions across all five Fallout bands and exact fractional prices', () => {
  for (const [low, high, percent, discount, premium] of [
    [1, 9, 10, '36', '44'], [10, 19, 15, '34', '46'], [20, 29, 20, '32', '48'],
    [30, 39, 25, '30', '50'], [40, 80, 30, '28', '52'],
  ]) {
    for (const margin of [low, high]) {
      expect(barterQuote('40', margin, 0)).toEqual({ winner: 'Buyer', margin, adjustment: percent, amount: discount })
      expect(barterQuote('40', 0, margin)).toEqual({ winner: 'Seller', margin, adjustment: percent, amount: premium })
    }
  }
  expect(barterQuote('1.05', -2, 8).amount).toBe('1.2075')
  expect(barterQuote('40', 8, 8)).toEqual({ tie: true })
  for (const price of ['', '-1', '1e10']) expect(barterQuote(price, 9, 2)).toBeUndefined()
  expect(barterQuote('40', 1.5, 2)).toBeUndefined()
})

async function open() {
  for (const id of ['other', 'trader']) saveCharacter(localStorage, { ...sampleCharacter, id, created: true })
  const sheet = render(<CharacterSheet />)
  await act(async () => [...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === 'Skills').click())
  await act(async () => { await import('./views/skills.jsx') })
  const panel = () => sheet.querySelector('.barter-preview')
  click(panel().closest('details').querySelector('summary'))
  const fields = () => panel().querySelectorAll('input')
  const totals = (...values) => values.forEach((v, i) => changeValue(fields()[i], v))
  const result = () => panel().querySelector('[role=status]').textContent
  return { sheet, panel, fields, totals, result }
}

test('Barter preview · roll on Skills, compare final totals and clear between heroes', async () => {
  const { sheet, panel, totals, fields, result } = await open()
  const before = loadCharacter(localStorage)
  click(sheet.querySelector('[aria-label="Roll Barter"]'))
  expect(sheet.querySelector('.roll-label').textContent).toContain('Barter')
  totals('400', '17', '12')
  expect(result()).toContain('Buyer wins by 5 · 10% · Base quote 360')
  totals('400', '12', '17')
  expect(result()).toContain('Seller wins by 5 · 10% · Base quote 440')
  totals('400', '17', '17')
  expect(result()).toContain('Charisma scores')
  expect(panel().textContent).toContain('No take 10 or 20')
  expect(loadCharacter(localStorage).inventory).toEqual(before.inventory)
  changeValue(sheet.querySelector('.creation-entry select'), 'other')
  expect(loadCharacter(localStorage).id).toBe('other')
  await act(async () => [...sheet.querySelectorAll('.tabs button')].find(b => b.textContent === 'Skills').click())
  expect(fields()[0].value).toBe('')
})

test('Trade alternatives · choose one attitude or opposed Wealth without applying Fallout discounts', async () => {
  const { panel, totals, result } = await open()
  const before = loadCharacter(localStorage)
  totals('40', '12', '32')
  changeValue(panel().querySelector('select'), 'attitude')
  for (const [attitude, amount] of [['Indifferent', '80'], ['Friendly', '60'], ['Helpful', '40'], ['Parity', '40']]) {
    changeValue(panel().querySelectorAll('select')[1], attitude)
    expect(result()).toBe('Offer goods worth ' + amount + ' in the same units.')
  }
  expect(merchantOffer('1.5', 'Friendly')).toBe('2.25')
  changeValue(panel().querySelector('select'), 'wealth')
  totals('17', '13')
  expect(result()).toContain('Second trader reduces Wealth by 1')
  totals('14', '13')
  changeValue(panel().querySelectorAll('select')[1], 'second')
  expect(result()).toContain('14 vs 15 · Both receive goods. First trader reduces Wealth by 1')
  expect(wealthTrade(10, 12, 'first').loser).toBeNull()
  expect(loadCharacter(localStorage)).toEqual(before)
})
