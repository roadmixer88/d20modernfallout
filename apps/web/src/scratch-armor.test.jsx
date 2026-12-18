// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { sampleCharacter } from './sample.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { changeValue, click, render } from './test-dom.js'
import { loadCharacter, saveCharacter } from './character-storage.js'
import { areas, scratchArmor } from '../../../packages/rules/scratch-armor.js'
import { isShield } from '../../../packages/rules/shield.js'

const piece = (material, quality = 'Excellent') => ({ material, quality })
const suit = (...names) => Object.fromEntries(names.map((name, i) => [areas[i], piece(name)]))

test('Scratch armor · matching limbs share Defense but count separately for penalties (Fallout Table 5-20, FALLOUT-16)', () => {
  expect(scratchArmor({})).toBeUndefined()
  expect(scratchArmor({ 'Left arm': piece('Bone'), 'Right arm': piece('Bone') })).toMatchObject({
    defense: 1, againstGunsOrEnergy: -1, counts: { Light: 2 }, group: 0 })
  expect(scratchArmor({ 'Left arm': piece('Bone'), 'Right arm': piece('Rubber') }).defense).toBe(2)
  expect(scratchArmor({ 'Left leg': piece('Heavy Metal'), 'Right leg': piece('Polymer Metal') })).toMatchObject({
    defense: 3, againstGunsOrEnergy: 1, special: -1, group: -2, cap: null })
  expect(scratchArmor({ 'Left leg': piece('Ceramic Plate'), 'Right leg': piece('Ceramic Plate') })).toMatchObject({
    defense: 4, special: -2, group: -2, penalty: -4 })
  expect(scratchArmor(suit('Heavy Metal', 'Heavy Metal', 'Ceramic Plate', 'Ceramic Plate')))
    .toMatchObject({ special: -3, group: -6, quality: 0, penalty: -9 })
  expect(scratchArmor(suit(...Array(6).fill('Soft Wood')))).toMatchObject({ group: -1, defense: 4, quality: -4 })
  // Full suit ratings from head + torso + matching arms + matching legs.
  for (const [material, defense] of Object.entries({
    'Soft Wood': 4, 'Soft Plastic': 4, Bone: 4, Rubber: 4, 'Soft Metal': 5,
    'Hard Wood': 7, 'Hard Plastic': 7, Metal: 8, 'Thick Rubber': 7, 'Thick Bone': 7,
    'Heavy Metal': 10, 'Polymer Metal': 11, 'Ceramic Plate': 12,
  })) {
    expect(scratchArmor(suit(...Array(6).fill(material))).defense, material).toBe(defense)
  }
})

test('Scratch armor · worst quality applies once and material groups cap speed independently (Fallout pp. 75–77)', () => {
  const pieces = suit('Metal', 'Metal', 'Polymer Metal', 'Polymer Metal')
  pieces.Head.quality = 'Average'
  expect(scratchArmor(pieces)).toMatchObject({ worst: 'Average', quality: -2, group: -3, penalty: -5,
    defense: 7, againstGunsOrEnergy: 5, proficiency: 'Heavy', cap: null, reduction: 5 })
  pieces['Left leg'] = piece('Hard Plastic', 'Poor')
  expect(scratchArmor(pieces)).toMatchObject({ group: -4, quality: -6, reduction: 10, cap: 25 })
  pieces['Right leg'] = piece('Ceramic Plate', 'Poor')
  expect(scratchArmor(pieces)).toMatchObject({ group: -6, quality: -8, special: -2, penalty: -16, cap: 20 })
})

test('Scratch armor · Gear records the maker, salvage, weight and per-piece quality across reload without auto-equipping', async () => {
  saveCharacter(localStorage, { ...sampleCharacter, created: true, id: 'builder' })
  async function open(key) {
    const root = render(<CharacterSheet key={key} loadCatalog={async () => []} />)
    await act(async () => changeValue(root.querySelector('#section'), 'gear'))
    return root
  }
  const view = (await open('first')).querySelector('.scratch-armor')
  click(view.querySelector('summary'))
  const button = view.querySelector('button')
  expect(button.disabled).toBe(true)
  const edit = (name, value) => changeValue(view.querySelector('[name="' + name + '"]'), value)
  edit('Torso', 'Metal')
  edit('Torso quality', 'Excellent')
  edit('Head', 'Thick Bone')
  edit('Head quality', 'Average')
  expect(view.textContent).toContain('Defense +4 · Firearms or energy 2')
  expect(view.textContent).toContain('Critical hit · breaks on d20 ≤ 2')
  edit('name', 'Metal Armor')
  edit('maker', 'Amata')
  edit('components', 'Truck hood')
  edit('weight', '17.5')
  click(button)
  expect(button.disabled).toBe(true)
  const item = loadCharacter(localStorage).inventory.at(-1)
  expect(item).toMatchObject({ name: 'Metal Armor', scratchArmor: true, weight: '17.5 lb', quantity: 1 })
  expect(item.customEquipment).toBeUndefined()
  for (const detail of ['Amata', 'Truck hood', 'Metal (Excellent, DC 20)', 'Thick Bone (Average, DC 15)', 'Armor penalty -1']) {
    expect(item.note).toContain(detail)
  }
  const restored = await open('reload')
  expect(restored.textContent).toContain('Metal Armor')
  expect(restored.querySelector('[aria-label="Equip Metal Armor"]')).toBeNull()
  const name = [...restored.querySelectorAll('input[name=name]')].find(input => input.value === 'Metal Armor')
  click(name.closest('details').querySelector('summary'))
  changeValue(name, 'Improvised shield')
  click(name.form.querySelector('[type=submit]'))
  const renamed = loadCharacter(localStorage).inventory.at(-1)
  expect(renamed).toMatchObject({ name: 'Improvised shield', scratchArmor: true })
  expect(isShield(renamed)).toBe(false)
})
