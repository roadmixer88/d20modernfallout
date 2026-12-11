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
