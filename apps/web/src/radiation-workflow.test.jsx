// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter } from './character-storage.js'

function open(key) {
  const sheet = render(<CharacterSheet key={key} />)
  const press = text => click([...sheet.querySelectorAll('button')].find(b => b.textContent === text))
  press('Campaign & notes')
  const panel = sheet.querySelector('.radiation-preview')
  click(panel.querySelector('summary'))
  return { sheet, press, panel, status: () => panel.querySelector('[role=status]').textContent }
}

test('Radiation workflow · total cover, incubation, damage and a pinned deadline survive the handoff', () => {
  const { sheet, press, panel, status } = open(1)
  const [kind, intensity] = panel.querySelectorAll('select')
  const [rounds, cover] = panel.querySelectorAll('input')
  changeValue(kind, 'source')
  changeValue(intensity, 'high')
  changeValue(rounds, '12')
  changeValue(cover, '19')
  expect(status()).toContain('10 minutes · High → Moderate after cover · Fortitude DC 18')
  const random = vi.spyOn(Math, 'random').mockReturnValue(0)
  try {
    press('Roll Fortitude')
    expect(sheet.textContent).toContain('Fortitude versus radiation')
    press('Roll incubation')
    expect(sheet.textContent).toContain('Radiation incubation (hours)')
    expect(sheet.textContent).toContain('result 3, Radiation')
    press('Roll damage')
    expect(sheet.textContent).toContain('Radiation Constitution damage')
    expect(sheet.textContent).toContain('result 0, Radiation')
  } finally { random.mockRestore() }
  changeValue(cover, '40')
  expect(status()).toContain('None after cover · No save')
  expect(panel.querySelector('button')).toBeNull()
  changeValue(rounds, '')
  expect(status()).toContain('Enter whole rounds')
  changeValue(cover, '0')
  changeValue(rounds, '12')
  expect(status()).toContain('Fortitude DC 21')
  changeValue(sheet.querySelector('#edit-notes'), 'Keep this route')
  click([...sheet.querySelectorAll('.notebook button')].find(b => b.textContent === 'Save'))
  press('+ New note')
  const note = 'Reactor · moderate · first daily save tomorrow at noon'
  changeValue(sheet.querySelector('#edit-notes'), note)
  click(sheet.querySelector('.note-pin input'))
  click([...sheet.querySelectorAll('.notebook button')].find(b => b.textContent === 'Save'))
  expect(loadCharacter(localStorage).notebook).toEqual(expect.arrayContaining([
    expect.objectContaining({ body: 'Keep this route' }), expect.objectContaining({ body: note, pinned: true }),
  ]))
  expect(open(2).sheet.querySelector('#edit-notes').value).toBe(note)
})

test('Radiation workflow · attacks bypass cover, separate beam damage and compare existing sickness', () => {
  const { panel, status } = open(1)
  const kind = panel.querySelector('select')
  changeValue(panel.querySelectorAll('input')[1], '50')
  changeValue(kind, 'beam')
  expect(panel.querySelector('input')).toBeNull()
  expect(status()).toContain('Low · Fortitude DC 18')
  expect(panel.textContent).toContain('5d6 direct')
  expect(panel.textContent).toContain('4d6 hours')
  changeValue(panel.querySelectorAll('select')[1], 'Low')
  expect(panel.textContent).toContain('cannot worsen')
  expect(panel.textContent).not.toContain('Roll damage')
  changeValue(kind, 'direct')
  changeValue(panel.querySelectorAll('select')[1], 'Severe')
  expect(status()).toContain('Severe · Fortitude DC 24')
  expect(panel.textContent).toContain('2d6 Constitution damage')
})

test('Fallout presets · choose an era, switch to a one-round flash and roll a fresh creature attack', () => {
  const { panel, press, status } = open(1)
  const kind = panel.querySelector('select')
  changeValue(kind, 'residual')
  expect(status()).toContain('Choose a campaign era')
  changeValue(panel.querySelectorAll('select')[1], 'New World')
  expect(status()).toContain('No save')
  changeValue(panel.querySelectorAll('select')[2], 'Crater')
  changeValue(panel.querySelector('input'), '100')
  expect(status()).toContain('10 minutes · Mild')
  changeValue(kind, 'flash')
  expect(status()).toContain('1 round · Moderate')
  changeValue(panel.querySelector('input'), '10')
  expect(status()).toContain('Low after cover')
  changeValue(kind, 'irradiate')
  const random = vi.spyOn(Math, 'random').mockReturnValue(.99)
  try {
    press('Roll Irradiate (1d10)')
    expect(status()).toContain('Severe · Fortitude DC 24')
  } finally { random.mockRestore() }
  changeValue(kind, 'lowBite')
  expect(status()).toContain('Low · Fortitude DC 15')
  changeValue(kind, 'irradiate')
  expect(status()).toContain('Roll to determine exposure')
})
