// @vitest-environment jsdom
import React from 'react'
import { expect, test, vi } from 'vitest'
import { click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { CharacterHeader } from './character-header.jsx'

test('renders identity as text, links to progression and selects the current occupation', () => {
  const onNavigate = vi.fn()
  const sheet = render(<CharacterHeader character={{ ...sampleCharacter, name: 'Rowan <Vale>' }}
    onNavigate={onNavigate} />)
  expect(sheet.querySelector('h1').textContent).toBe('Rowan <Vale>')
  expect(sheet.querySelector('h1').children).toHaveLength(0)
  const progression = sheet.querySelector('.identity button')
  expect(progression.textContent).toContain('Level 3 / Strong 2, Smart 1')
  click(progression)
  expect(onNavigate).toHaveBeenCalledWith('progression')
  expect(sheet.querySelector('#edit-occupation').value).toBe('Adventurer')
  expect(sheet.querySelector('#edit-appearance').tagName).toBe('TEXTAREA')
})

test('character details suggest genders and accept a custom identity', () => {
  const onEdit = vi.fn((field, value) => ({ ok: true, value, message: 'Saved' }))
  const sheet = render(<CharacterHeader character={{ ...sampleCharacter, gender: 'Agender' }} onEdit={onEdit} />)
  const input = sheet.querySelector('#edit-gender')
  expect(input.value).toBe('Agender')
  expect(Array.from(input.list.options, option => option.value)).toContain('Genderfluid')
  input.value = 'Genderqueer'
  click(input.form.querySelector('button[type=submit]'))
  expect(onEdit).toHaveBeenCalledWith('gender', 'Genderqueer')
})
