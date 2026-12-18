// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { saveCharacter } from './character-storage.js'
import { changeValue, click, render } from './test-dom.js'

test.each([0.5, 3])('Trap review · GM precision option preserves training and default INT at %s ranks', ranks => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'specialist',
    feats: [], temporary: { DEX: 18 }, skills: [{ name: 'Disable Device', ranks, total: '+7', abilityMod: '+2' }] })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'skills')
  const button = suffix => root.querySelector('[aria-label="Roll Disable Device' + suffix + '"]')
  if (ranks < 1) {
    expect(button('')).toBeNull()
    expect(button(' (DEX)')).toBeNull()
    return
  }
  click(button('').closest('.skill-row').querySelector('summary'))
  expect(button(' (DEX)').textContent).toContain('+9')
  click(button(' (DEX)'))
  expect(root.querySelector('.roll-entry').textContent).toContain('Temporary Dexterity score')
  click(button(''))
  expect(root.querySelector('.roll-entry').textContent).toContain('INT modifier')
})
