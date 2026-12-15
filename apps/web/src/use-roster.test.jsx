// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import * as passives from '../../../packages/rules/passives.js'
import { CharacterSheet } from './pages/test-sheet.jsx'
import { sampleCharacter } from './sample.js'
import { changeValue, click, render } from './test-dom.js'
import { useRoster } from './use-roster.js'

const rosterKey = 'd20-modern-fallout-created-v1'
const sampleKey = 'd20-modern-fallout-rowan-v1'
const first = { ...sampleCharacter, id: 'first', name: 'Lee', created: true }
const second = { ...first, id: 'second', name: 'Morgan' }
const save = (...characters) => localStorage.setItem(rosterKey, JSON.stringify({ activeId: first.id, characters }))
const saved = () => JSON.parse(localStorage.getItem(rosterKey)).characters

afterEach(() => vi.restoreAllMocks())

function editHp(page, hp) {
  const field = page.querySelector('#edit-hp')
  changeValue(field, String(hp))
  click(field.form.querySelector('[type=submit]'))
  return field.form.textContent
}

test('mount reads once, restores each member once, and switching only selects an ID', () => {
  const restore = vi.spyOn(passives, 'restorePassives')
  const storage = { getItem: vi.fn(key => localStorage.getItem(key)), setItem: vi.fn((...args) => localStorage.setItem(...args)) }
  save(first, second)
  const page = render(<CharacterSheet storage={storage} />)
  expect(storage.getItem.mock.calls).toEqual([[rosterKey]])
  expect(storage.setItem).not.toHaveBeenCalled()
  changeValue(page.querySelector('.creation-entry select'), second.id)
  expect(restore.mock.calls.map(([row]) => row.id)).toEqual([first.id, second.id])
  expect(JSON.parse(localStorage.getItem(rosterKey))).toEqual({ activeId: second.id, characters: [first, second] })
})

test('a conflicting edit stays local through a switch and never resurrects a deleted character', () => {
  save(first, second)
  const page = render(<CharacterSheet />)
  const select = page.querySelector('.creation-entry select')
  const newer = { ...first, name: 'Elsewhere' }
  save(newer, second)
  expect(editHp(page, 9)).toMatch(/session only/i)
  changeValue(select, second.id)
  expect(editHp(page, 7)).toContain('Saved.')
  changeValue(select, first.id)
  expect(page.querySelector('#edit-hp').value).toBe('9')
  expect(page.querySelector('.creation-entry').textContent).toMatch(/session only/i)
  expect(saved()[0]).toEqual(newer)
  expect(saved()[1].hp).toBe(7)
  save(second)
  expect(editHp(page, 6)).toMatch(/session only/i)
  expect(saved()).toEqual([second])
})

test('another tab editing the sample prevents a stale sample write', () => {
  const page = render(<CharacterSheet />)
  const newer = '{"name":"Other tab"}'
  localStorage.setItem(sampleKey, newer)
  expect(editHp(page, 3)).toMatch(/session only/i)
  expect(localStorage.getItem(sampleKey)).toBe(newer)
})

test.each([
  ['note body', { notebook: [{ id: 'n', title: 'Plan', body: { text: 'Save me' } }] }],
  ['skill modifiers', { skillModifiers: { search: [{ source: 'Fog', amount: -1 }, null] } }],
  ['rank caps', { rankCaps: null }],
])('damage to %s cannot break Skills or be overwritten by a sibling edit', (_, damage) => {
  save({ ...first, ...damage }, second)
  const raw = localStorage.getItem(rosterKey)
  const page = render(<CharacterSheet />)
  expect(page.querySelector('.creation-entry').textContent).toMatch(/session only/i)
  expect(page.querySelector('h1').textContent).toBe(second.name)
  expect(editHp(page, 7)).toMatch(/session only/i)
  changeValue(page.querySelector('#section'), 'skills')
  expect(page.querySelector('#skill-search')).toBeTruthy()
  expect(localStorage.getItem(rosterKey)).toBe(raw)
})

function openRoster(storage = localStorage) {
  let current
  function Probe() {
    current = useRoster(storage)
    return null
  }
  render(<Probe />)
  return () => current
}

test('an ally conflict blocks both participants, even after a later edit to the actor', () => {
  save(first, second)
  const read = openRoster()
  const newer = { ...second, hp: 3 }
  save(first, newer)
  act(() => {
    expect(read().persist({ ...first, actionPoints: 0 }, [{ ...second, hp: 8 }])).toMatch(/session only/i)
  })
  expect(read().character).toBe(read().roster[0])
  expect(read().roster[1].hp).toBe(8)
  act(() => {
    expect(read().persist({ ...read().character, hp: 7 })).toMatch(/session only/i)
  })
  expect(saved()).toEqual([first, newer])
})

function failFirstWrite() {
  return {
    getItem: key => localStorage.getItem(key),
    setItem: vi.fn((...args) => localStorage.setItem(...args)).mockImplementationOnce(() => { throw Error('quota') }),
  }
}

test.each([null, 'first', 'second', 'third'])('saves never-stored allies in one write (retry from %s)', retryId => {
  save(first)
  const storage = failFirstWrite()
  const quota = () => { throw Error('quota') }
  storage.setItem.mockImplementationOnce(quota)
  if (retryId) storage.setItem.mockImplementationOnce(quota)
  const read = openRoster(storage)
  const third = { ...second, id: 'third', name: 'Sam' }
  act(() => { read().createCharacter(second) })
  act(() => { read().createCharacter(third) })
  act(() => { read().switchCharacter(first.id) })
  const updated = [{ ...first, actionPoints: 0 }, { ...second, hp: 8 }, { ...third, hp: 9 }]
  if (retryId) {
    act(() => { expect(read().persist(updated[0], updated.slice(1))).toMatch(/unavailable/i) })
    expect(saved()).toEqual([first])
    act(() => { read().switchCharacter(retryId) })
  }
  storage.setItem.mockClear()
  act(() => {
    const status = retryId ? read().persist({ ...read().character, name: 'Renamed' })
      : read().persist(updated[0], updated.slice(1))
    expect(status).toBe('Saved.')
  })
  expect(storage.setItem).toHaveBeenCalledOnce()
  expect(saved()).toHaveLength(3)
  for (const row of updated) expect(saved()).toContainEqual(row.id === retryId ? { ...row, name: 'Renamed' } : row)
  act(() => { expect(read().removeCharacter()).toBe(true) })
})

test('a group retry cannot resurrect an ally removed in another tab', () => {
  save(first, second)
  const read = openRoster(failFirstWrite())
  act(() => { read().persist({ ...first, hp: 7 }, [{ ...second, hp: 8 }]) })
  save(first)
  act(() => { expect(read().persist(read().character)).toMatch(/another tab/i) })
  expect(saved()).toEqual([first])
})

test.each(['quota', 'unavailable', 'conflict'])('unsaved sample survives creation and deletion after %s', mode => {
  const read = openRoster(mode === 'unavailable' ? null : failFirstWrite())
  act(() => { read().persist({ ...read().character, hp: 11 }) })
  act(() => { read().createCharacter(first) })
  expect(read().character.id).toBe(first.id)
  if (mode === 'conflict') localStorage.setItem(sampleKey, '{"hp":7}')
  act(() => { expect(read().removeCharacter()).toBe(true) })
  expect(read().character.hp).toBe(11)
  expect(read().creationStatus).toMatch(/session only/i)
  act(() => { read().persist({ ...read().character, hp: 12 }) })
  const expected = mode === 'quota' ? 12 : mode === 'conflict' ? 7 : undefined
  expect(JSON.parse(localStorage.getItem(sampleKey))?.hp).toBe(expected)
})

test('an initial sample read failure still blocks writing defaults after removing a new hero', () => {
  localStorage.setItem(sampleKey, '{"hp":7}')
  const storage = {
    getItem: vi.fn(key => localStorage.getItem(key)).mockReturnValueOnce(null).mockImplementationOnce(() => { throw Error('read') }),
    setItem: (...args) => localStorage.setItem(...args),
  }
  const read = openRoster(storage)
  act(() => { read().persist({ ...read().character, hp: 11 }) })
  act(() => { read().createCharacter(first) })
  act(() => { read().createCharacter(second) })
  act(() => { read().removeCharacter() })
  act(() => { read().removeCharacter() })
  expect(read().character.hp).toBe(11)
  act(() => { expect(read().persist(read().character)).toMatch(/session only/i) })
  expect(localStorage.getItem(sampleKey)).toBe('{"hp":7}')
})

test('removal warns when the next character has unsaved edits', () => {
  save(first, second)
  const read = openRoster(failFirstWrite())
  act(() => { read().persist({ ...first, hp: 11 }) })
  act(() => { read().switchCharacter(second.id) })
  act(() => { expect(read().removeCharacter()).toBe(true) })
  expect(read().character.hp).toBe(11)
  expect(read().creationStatus).toMatch(/session only/i)
  expect(saved()).toEqual([first])
})

test('a never-saved character can be selected and removed without writing its siblings', () => {
  save(first)
  const storage = failFirstWrite()
  const read = openRoster(storage)
  act(() => { read().createCharacter(second) })
  act(() => { read().switchCharacter(first.id) })
  act(() => { read().switchCharacter(second.id) })
  expect(read().creationStatus).toMatch(/session only/i)
  expect(read().creationStatus).not.toMatch(/another tab/i)
  act(() => { expect(read().removeCharacter()).toBe(true) })
  expect(read().character.id).toBe(first.id)
  expect(storage.setItem).toHaveBeenCalledOnce()
  expect(saved()).toEqual([first])
})

test.each([true, false])('removal finds the right ID after a failed creation, retried = %s', retry => {
  save(first)
  const read = openRoster(failFirstWrite())
  const third = { ...first, id: 'third', name: 'Taylor' }
  act(() => { read().createCharacter(second) })
  act(() => { read().createCharacter(third) })
  if (retry) {
    act(() => { read().switchCharacter(second.id) })
    act(() => { expect(read().persist(second)).toBe('Saved.') })
    expect(saved().map(row => row.id)).toEqual([first.id, third.id, second.id])
    act(() => { read().switchCharacter(third.id) })
  }
  act(() => { expect(read().removeCharacter()).toBe(true) })
  expect(read().character.id).toBe(second.id)
  expect(saved()).toEqual(retry ? [first, second] : [first])
  expect(JSON.parse(localStorage.getItem(rosterKey)).activeId).toBe(retry ? second.id : first.id)
})

test('after a write failure, either participant can retry the whole change', () => {
  save(first, second)
  const read = openRoster(failFirstWrite())
  act(() => { read().persist({ ...first, actionPoints: 0 }, [{ ...second, hp: 8 }]) })
  act(() => { read().switchCharacter(second.id) })
  expect(saved()).toEqual([first, second])
  expect(read().creationStatus).toMatch(/session only/i)
  act(() => { read().persist({ ...read().character, name: 'Renamed' }) })
  expect(saved()).toEqual([{ ...first, actionPoints: 0 }, { ...second, hp: 8, name: 'Renamed' }])
})

test('a stale removal or refresh cannot make later stale saves safe', () => {
  const linked = { ...first, inventory: [{ id: 'id', name: 'Old', catalogId: 'homebrew.coat', stockUnit: 'armor', quantity: 1 }] }
  save(linked, second)
  const read = openRoster()
  const newer = { ...linked, hp: 1 }
  save(newer, second)
  act(() => { expect(read().removeCharacter()).toBe(false) })
  act(() => { read().refreshGear(new Map([['homebrew.coat', { name: 'New', stockUnit: 'armor' }]])) })
  expect(read().character.inventory[0].name).toBe('New')
  act(() => { expect(read().persist(read().character)).toMatch(/session only/i) })
  expect(saved()).toEqual([newer, second])
})
