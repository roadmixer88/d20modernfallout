// @vitest-environment jsdom
import React from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { render, click, changeValue } from './test-dom.js'

test('Action reference · every printed action, campaign standing exception and conditional triggers', () => {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.action-reference')
  click(panel.querySelector('summary'))
  const select = panel.querySelector('select')
  const status = () => panel.querySelector('[role=status]').textContent
  const text = readFileSync(resolve(process.cwd(), 'docs/converted/core-combat-actions.md'), 'utf8').replaceAll('\r', '')
  const rows = text.split('### Table 5-2')[1].split('\n\n')[1].split('\n').slice(2)
  expect(rows).toHaveLength(49)
  expect(select.options).toHaveLength(rows.length)
  rows.forEach((line, i) => {
    const [type, name, provokes] = line.replace(/[²³⁴⁵]/g, '').slice(2, -2).split(' | ')
    changeValue(select, String(i))
    expect(select.selectedOptions[0].textContent).toBe(type + ' · ' + name)
    expect(status()).toContain('Action cost · ' + type + ' · Provokes · ' +
      (name.startsWith('Stand up') ? 'Only from prone (CORE-20)' : provokes))
    if (name === 'Attack an object') expect(status()).toContain('held, carried or worn')
    if (name === 'Draw a weapon') expect(status()).toContain('BAB +1')
    if (name === 'Grapple') expect(status()).toContain('Replaces a melee attack')
    if (name === 'Attack (unarmed)') expect(status()).toContain('armed target')
  })
})
