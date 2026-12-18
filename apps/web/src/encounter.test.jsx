// @vitest-environment jsdom
import React from 'react'
import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { loadCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'
import { encounterLevel, partyAward, rating } from '../../../packages/rules/encounter.js'

function campaign(key) {
  const root = render(<CharacterSheet key={key} />)
  changeValue(root.querySelector('#section'), 'campaign')
  return root
}
const press = (root, text) => click([...root.querySelectorAll('button')].find(b => b.textContent === text))

test('Scene notes · keep a new draft across tabs, cancel replacement and reload a saved handoff', () => {
  const root = campaign(1)
  press(root, '+ Scene note')
  changeValue(root.querySelector('#section'), 'combat')
  changeValue(root.querySelector('#section'), 'campaign')
  const body = root.querySelector('#edit-notes')
  expect(body.value).toContain('Active areas')
  expect(body.value).toContain('XP recipients')
  changeValue(body, body.value + 'Vault gate · 2 rounds left')
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  try { press(root, '+ Scene note') } finally { confirm.mockRestore() }
  expect(body.value).toContain('Vault gate')
  press(root.querySelector('.notebook'), 'Save')
  campaign(2)
  expect(root.querySelector('#edit-notes').value).toContain('2 rounds left')
  expect(loadCharacter(localStorage).notebook[0].category).toBe('Session Log')
})

test('Encounter review · hazard intervals, DC boundaries and count adjustments (Core 206–208)', () => {
  for (let i = 1; i <= 8; i++) {
    expect(rating('once', i)).toBe(i)
    expect(rating('ongoing', i)).toBe(i + 3)
    expect(encounterLevel(Array(i).fill(3)).level).toBe(i === 1 ? 3 : 3 + Math.min(6, i))
  }
  for (const i of [1, 2, 3]) expect(rating('slow', i, true, true)).toBe(i + 2)
  for (let i = 1; i <= 6; i++) {
    expect(rating('skill', 10 + i * 5 - 1)).toBe(i - 1)
    expect(rating('skill', 10 + i * 5)).toBe(i)
  }
  expect(rating('skill', 50)).toBe(6)
  expect(encounterLevel([2, 5], 2, 1)).toEqual({ mean: 3, adjustment: 2, level: 3 })
  expect(encounterLevel([6], 4, -1).level).toBe(1)
})

test('Encounter review · Campaign preview keeps hazard and participant levels separate without recording XP', () => {
  const before = loadCharacter(localStorage)
  const panel = campaign(1).querySelector('.encounter')
  click(panel.querySelector('summary'))
  const enter = (key, value) => changeValue(panel.querySelector('[name=' + key + ']'), value)
  enter('kind', 'once')
  enter('rating', '5')
  click(panel.querySelector('[type=checkbox]'))
  press(panel, 'Add obstacle · CR 6')
  enter('levels', '5,5,5,5,5')
  expect(panel.textContent).toContain('2100 XP total · 420 XP each')
  enter('kind', 'skill')
  enter('rating', '20')
  press(panel, 'Add obstacle · CR 2')
  enter('threat', '2')
  expect(panel.textContent).toContain('Adjusted EL 3')
  enter('advantage', '1')
  expect(panel.textContent).toContain('Adjusted EL 4')
  press(panel, 'Remove obstacle 1')
  expect(panel.textContent).toContain('Adjusted EL 1')
  enter('override', '0')
  enter('levels', '4, 5')
  expect(panel.textContent).toContain('187.5 XP total · 93 XP each')
  enter('levels', '9')
  expect(panel.textContent).toContain('No recommended award')
  expect(loadCharacter(localStorage)).toEqual(before)
})

test('XP table · every award, dash and EL zero, including half-up averages (CORE-30)', () => {
  const tables = readFileSync('docs/converted/core-player-hazards.md', 'utf8').replaceAll('\r', '').split('### Table 7-8.').slice(1)
  expect(tables).toHaveLength(2)
  tables.forEach((table, half) => {
    const rows = table.split('\n\n')[1].split('\n').slice(2)
    expect(rows).toHaveLength(18)
    rows.forEach((row, index) => {
      const cells = row.slice(2, -2).split(' | ').slice(1)
      expect(cells).toHaveLength(10)
      cells.forEach((cell, column) => {
        const el = 10 * half + column + 1
        const total = cell === '—' ? null : Number(cell)
        for (const level of index ? [index + 3] : [1, 2, 3]) {
          expect(partyAward(el, [level]).total).toBe(total)
          if (el === 1) expect(partyAward(0, [level]).total).toBe(total == null ? null : total / 2)
        }
      })
    })
  })
  expect(partyAward(0, [4, 5])).toEqual({ average: 5, total: 187.5, share: 93 })
  expect(partyAward(21, [5])).toBeUndefined()
  expect(partyAward(1, [])).toBeUndefined()
})
