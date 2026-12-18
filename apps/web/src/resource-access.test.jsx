// @vitest-environment jsdom
import React from 'react'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'

test('Resource access · every facility distinguishes the hero bonus from personnel checks and time (Core 214)', () => {
  const sheet = render(<CharacterSheet />)
  changeValue(sheet.querySelector('#section'), 'skills')
  const panel = sheet.querySelector('.resource-access')
  click(panel.querySelector('summary'))
  const [facility, performer] = panel.querySelectorAll('select')
  const roll = panel.querySelector('input')
  const result = () => panel.querySelector('[role=status]').textContent
  const source = readFileSync('docs/converted/core-player-hazards.md', 'utf8').replaceAll('\r', '')
  const rows = source.split('### Resource access guidelines')[1].split('\n\n')[1].split('\n').slice(2)
  expect(rows).toHaveLength(14)
  expect(facility.options).toHaveLength(rows.length)
  rows.forEach((line, index) => {
    const [name, tier, bonus, modifier, time] = line.slice(2, -2).split(' | ')
    changeValue(facility, String(index))
    expect(roll.value).toBe('')
    expect(facility.selectedOptions[0].textContent).toBe(name + ' · ' + tier)
    changeValue(performer, 'hero')
    changeValue(roll, '24')
    expect(result()).toBe('Hero bonus +' + bonus + ' · Time · As skill · Total ' + (24 + Number(bonus)))
    changeValue(performer, 'staff')
    expect(roll.value).toBe('')
    changeValue(roll, '21')
    expect(result()).toContain('Check the entered roll')
    changeValue(roll, '12')
    expect(result()).toBe('Personnel modifier +' + modifier + ' · Time · ' + time + ' · Total ' + (12 + Number(modifier)))
  })
})
