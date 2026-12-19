// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { loadCharacter, saveCharacter, savedCharacters } from '../character-storage.js'
import { weaponProfile } from '../views/attack-profiles.jsx'
import { CharacterSheet } from './test-sheet.jsx'
import { buildCharacter, creationContext, initialDraft } from '../character-creation.js'
import { serializeCharacter } from '../character-file.js'
import { progressionCatalog } from '../../../../packages/compendium/advancement.js'
import { levelUp } from '../../../../packages/rules/level-up.js'

const button = (sheet, text) => [...sheet.querySelectorAll('button')].find(node => node.textContent === text)

async function openFiles(sheet) {
  await act(async () => {
    button(sheet, 'Character files').click()
    await import('../components/character-files.jsx')
  })
}

async function preview(sheet, character) {
  await openFiles(sheet)
  const input = sheet.querySelector('#character-files input[type=file]')
  const json = serializeCharacter(character)
  const file = new File([json], 'hero.character.json', { type: 'application/json' })
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }))
    await file.text()
  })
  expect(sheet.querySelector('#character-files').textContent).toContain(character.name)
  return button(sheet, 'Add as new character')
}

test('character files · a created multiclass hero keeps advancement and gear through a browser transfer', async () => {
  const draft = { ...initialDraft, name: 'Rogue', className: 'Strong', background: 'Wastelander',
    talent: 'Extreme Effort', buy: { STR: 14, DEX: 14, CON: 14, INT: 14, WIS: 12, CHA: 10 } }
  const first = buildCharacter(draft, creationContext(draft))
  const hero = levelUp({ ...first, xp: 1000 }, progressionCatalog(first), {
    classId: 'core.class.tough-hero', hpRoll: 3, purchases: { 'core.skill.climb': 5 },
    talent: { id: 'core.talent.robust' },
  }).character
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  click(await preview(sheet, hero))
  const copy = loadCharacter(localStorage)
  expect(copy.id).not.toBe(hero.id)
  expect(JSON.parse(JSON.stringify(copy))).toMatchObject({ ...JSON.parse(JSON.stringify(hero)), id: copy.id })
})

test('character files · download includes applied session edits without exporting allies or changing the saved copy', async () => {
  const hero = { ...loadCharacter(localStorage), created: true, id: 'scout', name: 'Scout' }
  saveCharacter(localStorage, { ...hero, id: 'ally', notes: 'Private ally notes' })
  saveCharacter(localStorage, hero)
  const storage = { getItem: key => localStorage.getItem(key), setItem() { throw Error('Full') } }
  const sheet = render(<CharacterSheet storage={storage} />)
  const hp = sheet.querySelector('#edit-hp')
  changeValue(hp, '8')
  click(hp.form.querySelector('[type=submit]'))
  await openFiles(sheet)
  let snapshot
  const link = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL(blob) { snapshot = blob; return 'blob:sheet' }
    static revokeObjectURL() {}
  })
  try {
    click(button(sheet, 'Download character'))
    expect(link).toHaveBeenCalledOnce()
    const text = await snapshot.text()
    expect(JSON.parse(text).character).toMatchObject({ hp: 8, name: hero.name })
    expect(text).not.toContain('Private ally notes')
    expect(loadCharacter(storage).hp).toBe(hero.hp)
  } finally {
    link.mockRestore()
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})

test('character files · sample keeps its illustrated attacks, saves and equipment through import and reload', async () => {
  const original = loadCharacter(localStorage)
  const weapon = { ...original.attacks[0], proficiency: 'Exotic Melee Weapon Proficiency' }
  const attack = actor => weaponProfile(actor, undefined, null, weapon).attack.modifier
  const sheet = render(<CharacterSheet />)
  const add = await preview(sheet, { ...original, sampleOrigin: true, created: false, hp: 9 })
  expect(savedCharacters(localStorage)).toEqual([])
  click(add)
  expect(document.activeElement.id).toBe('section-heading')
  const imported = loadCharacter(localStorage)
  expect(imported).toMatchObject({ created: true, sampleOrigin: true, hp: 9, saves: original.saves })
  expect(imported.inventory).toEqual(original.inventory)
  expect(attack(imported)).toBe(attack(original))
  render(<CharacterSheet key="reload" />)
  expect(sheet.querySelector('.sample-label').textContent).toContain('Illustrative')
  expect(sheet.querySelector('#edit-hp').value).toBe('9')
  expect(sheet.querySelector('[aria-label="Roll Club attack"]').textContent).toContain('+4')
})

test('character files · a failed write keeps the current sheet and retry adds a separate copy', async () => {
  const hero = { ...loadCharacter(localStorage), created: true, id: 'hero', name: 'Scout' }
  saveCharacter(localStorage, hero)
  let full = true
  const storage = {
    getItem: key => localStorage.getItem(key),
    setItem(key, value) {
      if (full) throw Error('Quota exceeded')
      localStorage.setItem(key, value)
    },
  }
  const sheet = render(<CharacterSheet storage={storage} />)
  const add = await preview(sheet, { ...hero, name: 'Imported Scout' })
  click(add)
  expect(sheet.querySelector('h1').textContent).toBe('Scout')
  expect(savedCharacters(storage)).toHaveLength(1)
  expect(sheet.querySelector('#character-files').textContent).toContain('not added')
  full = false
  click(button(sheet, 'Add as new character'))
  expect(sheet.querySelector('h1').textContent).toBe('Imported Scout')
  expect(loadCharacter(storage).id).not.toBe(hero.id)
  expect(savedCharacters(storage).map(row => row.name)).toEqual(['Scout', 'Imported Scout'])
})

test('character files · duplicate wreck claims cannot overwrite a saved roster', async () => {
  const hero = { ...loadCharacter(localStorage), created: true, id: 'hero',
    salvaged: [{ name: 'Bus', type: 'vehicle', minutes: 10, total: 20 }] }
  saveCharacter(localStorage, hero)
  const sheet = render(<CharacterSheet />)
  click(await preview(sheet, hero))
  expect(sheet.querySelector('#character-files').textContent).toContain('already been salvaged')
  expect(savedCharacters(localStorage)).toHaveLength(1)
})
