// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { Progression } from './progression.jsx'

test('shows multiclass levels, unrecorded XP, feats, talents and the selected FX option', () => {
  const sheet = render(<Progression character={{ ...sampleCharacter, fx: [{ name: 'Sample FX', option: 'Arcane' }] }} />)
  expect([...sheet.querySelectorAll('li')].map(node => node.textContent)).toEqual(['Strong · 2 levels', 'Smart · 1 level'])
  const xp = sheet.querySelector('.total:nth-child(2)')
  expect(xp.querySelector('span').textContent).toBe('Experience points')
  expect(xp.querySelector('strong').textContent).toBe('Not recorded')
  expect([...sheet.querySelectorAll('h3')].map(node => node.textContent)).toEqual([
    'Classes', 'Feats', 'Talents', 'Special abilities', 'FX abilities',
  ])
  const fx = [...sheet.querySelectorAll('summary')].at(-1)
  expect(fx.querySelector('span').textContent).toBe('Sample FX')
  expect(fx.querySelector('strong').textContent).toBe('Arcane')
})
