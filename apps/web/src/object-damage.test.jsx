// @vitest-environment jsdom
import React from 'react'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { click, changeValue, render } from './test-dom.js'
import { objects, substances } from '../../../packages/compendium/object-profiles.js'
import { objectHit } from '../../../packages/rules/object-damage.js'

test('Object review · every material and object matches Core PDF 151', () => {
  const text = readFileSync('docs/converted/core-special-attacks-objects.md', 'utf8').replaceAll('\r', '')
  for (const [id, table] of [[9, substances], [10, objects]]) {
    const rows = text.split('### Table 5-' + id + ':')[1].split('\n\n')[1].split('\n').slice(2)
    expect(table.map(row => '| ' + row.join(' | ') + ' |')).toEqual(rows)
  }
  for (const [type, damage] of Object.entries({ Ordinary: 15, Acid: 15, Sonic: 15, Electricity: 4,
    Fire: 4, Cold: 0, Nonlethal: 0, 'Salvage Cutter': 21, T45LE: 15 })) {
    expect(objectHit({ maximum: 30, current: 30, hardness: 6, type, amount: 21 }).damage).toBe(damage)
  }
})

test('Object review · hardness after energy adjustment, half HP break DC and campaign equipment', () => {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.object-damage')
  click(panel.querySelector('summary'))
  const status = () => panel.querySelector('[role=status]').textContent
  const enter = (name, value) => changeValue(panel.querySelector('[name=' + name + ']'), value)
  changeValue(panel.querySelector('select'), String(objects.findIndex(row => row[0] === 'Steel door')))
  const type = panel.querySelectorAll('select')[1]
  enter('current', '70')
  enter('amount', '39')
  changeValue(type, 'Fire')
  expect(status()).toContain('HP 61/120 · Strength to break DC 35')
  enter('amount', '40')
  expect(status()).toContain('HP 60/120 · Strength to break DC 33')
  enter('amount', '20')
  changeValue(type, 'Salvage Cutter')
  expect(status()).toContain('Damage 20')
  changeValue(type, 'T45LE')
  expect(status()).toContain('Damage 10')
  changeValue(panel.querySelector('select'), String(objects.length + 10))
  enter('inches', '2')
  expect(status()).toContain('HP 60/60')
  enter('inches', '-2')
  enter('hp', '-30')
  expect(status()).toContain('Check maximum')
  enter('inches', '2')
  enter('hp', '30')
  enter('current', '61')
  expect(status()).toContain('Check maximum')
})
