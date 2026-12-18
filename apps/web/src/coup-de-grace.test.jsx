// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { sampleCharacter } from './sample.js'
import { coupPreview } from '../../../packages/rules/coup-de-grace.js'

test('Coup review · helplessness, immunity, adjacency and survivor save (Core PDF 147)', () => {
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  click(root.querySelector('.special-attacks summary'))
  const panel = root.querySelector('.coup-de-grace')
  click(panel.querySelector('summary'))
  const field = name => panel.querySelector('[name=' + name + ']')
  expect(field('survived')).toBeNull()
  click(field('helpless'))
  click(field('immune'))
  expect(panel.textContent).toContain('Unavailable')
  click(field('immune'))
  click(field('ranged'))
  expect(field('survived')).toBeNull()
  click(field('adjacent'))
  expect(panel.textContent).toContain('Automatic critical hit')
  click(field('survived'))
  changeValue(field('damage'), '13')
  expect(panel.textContent).toContain('Fortitude DC 23')
  changeValue(field('total'), '23')
  expect(panel.textContent).toContain('Survives')
  changeValue(field('total'), '22')
  expect(panel.textContent).toContain('Target dies')
  changeValue(field('natural'), '20')
  expect(panel.textContent).toContain('Survives')
  changeValue(field('natural'), '1')
  expect(panel.textContent).toContain('Target dies')
  click(field('survived'))
  expect(field('damage')).toBeNull()
  expect(panel.textContent).not.toContain('Target dies')
  expect(coupPreview({ ...sampleCharacter, hp: 0 }, { helpless: true }).blocked).toBeTruthy()
})
