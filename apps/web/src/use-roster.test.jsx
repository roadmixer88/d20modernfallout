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

test('after a write failure, either participant can retry the whole change', () => {
  save(first, second)
  const storage = {
    getItem: key => localStorage.getItem(key),
    setItem: vi.fn((...args) => localStorage.setItem(...args)).mockImplementationOnce(() => { throw Error('quota') }),
  }
  const read = openRoster(storage)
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
