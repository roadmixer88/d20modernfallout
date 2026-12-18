// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { saveCharacter } from './character-storage.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { sizes } from '../../../packages/rules/disarm.js'

function setup(species, ...feats) {
  saveCharacter(localStorage, { ...sampleCharacter, id: 'disarm', species, created: true, feats: feats.map(name => ({ name })) })
  const root = render(<CharacterSheet />)
  changeValue(root.querySelector('#section'), 'combat')
  const panel = root.querySelector('.disarm')
  click(panel.querySelector('summary'))
  const field = key => panel.querySelector('[name=' + key + ']')
  const set = (key, value) => value == null ? click(field(key)) : changeValue(field(key), value)
  return { set, field, text: () => panel.textContent }
}

test('Disarm review · opposed size differences and grip, counter-disarm and worn items', () => {
  const { set, field, text } = setup('Super Mutant')
  expect(field('actor').value).toBe('Large')
  set('weapon', 'Small')
  set('grip')
  set('attack', '15')
  set('opposing', '11')
  expect(text()).toContain('19 vs 19 · Target may counter-disarm once')
  set('unarmed')
  set('attack', '16')
  expect(text()).toContain('Take the weapon')
  set('mode', 'worn')
  set('attack', '10')
  set('opposing', '10')
  set('security', 'secure')
  expect(text()).toContain('14 vs 14 · No counter-disarm')
  set('security', 'loose')
  expect(text()).toContain('18 vs 10 · Take the item')
  set('damage')
  expect(text()).toContain('defeats the attempt')
})

test('Disarm review · Improved Disarm and every object size against a held ranged weapon', () => {
  const { set, field, text } = setup('Deathclaw', 'Improved Disarm')
  expect(field('actor').value).toBe('Large')
  set('actor', 'Medium')
  set('attack', '9')
  set('opposing', '10')
  expect(text()).toContain('9 vs 10 · No counter-disarm')
  set('mode', 'ranged')
  expect(text()).toContain('Improved Disarm prevents')
  set('dex', '-1')
  set('classes', '3')
  set('grip')
  const base = [13, 9, 7, 6, 5, 4, 3, 1, -3]
  sizes.forEach((size, i) => {
    set('item', size)
    set('attack', String(base[i] + 9))
    expect(text()).toContain('Weapon Defense ' + (base[i] + 9) + ' · Weapon falls')
  })
  set('natural', 'miss')
  expect(text()).toContain('Miss. No counter-disarm')
})
