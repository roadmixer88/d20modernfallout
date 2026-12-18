// @vitest-environment jsdom
import React, { act } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { valuation } from '../../../packages/rules/valuation.js'

test('Valuation · Core 205 covers all 49 ceilings and each gap above them', () => {
  const source = readFileSync(resolve(import.meta.dirname, '../../../docs/converted/core-player-hazards.md'), 'utf8')
  const table = source.split('### Table 7-1. Purchase DCs')[1].split('### Table 7-2')[0]
  const rows = [...table.matchAll(/^\| (\d+) \| (\d+) \|/gm)]
  expect(rows).toHaveLength(49)
  for (const [, price, dc] of rows) {
    expect(valuation(price + '.00')).toEqual({ price: Number(price), dc: Number(dc) })
    expect(valuation(price + '.01')).toEqual(Number(dc) === 50 ? { aboveTable: true } :
      { price: Number(rows[Number(dc) - 1][1]), dc: Number(dc) + 1 })
  }
  expect(valuation('0.50').dc).toBe(2)
  for (const invalid of ['', '-2', '1e4', '8 caps']) expect(valuation(invalid)).toBeUndefined()
})

test('Valuation · Gear estimates an unlisted purchase without spending Wealth or adding stock', async () => {
  const before = loadCharacter(localStorage)
  const sheet = render(<CharacterSheet />)
  await act(async () => changeValue(sheet.querySelector('#section'), 'gear'))
  const panel = sheet.querySelector('.transactions')
  click(panel.querySelector('summary'))
  changeValue(panel.querySelector('select'), 'valuation')
  const input = panel.querySelector('input')
  changeValue(input, '900.01')
  expect(panel.textContent).toContain('Table cost $1,200 · Purchase DC 18')
  changeValue(input, '12000000.01')
  expect(panel.textContent).toContain('Above the Core table')
  changeValue(input, '120 TU')
  expect(panel.textContent).toContain('Enter a nonnegative dollar amount')
  expect(loadCharacter(localStorage)).toEqual(before)
})
