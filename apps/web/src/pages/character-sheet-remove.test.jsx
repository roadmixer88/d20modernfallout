// @vitest-environment jsdom
import React from 'react'
import { beforeEach, expect, test } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './test-sheet.jsx'

const rosterKey = 'd20-modern-fallout-created-v1'
const sampleKey = 'd20-modern-fallout-rowan-v1'
const first = { ...sampleCharacter, created: true, id: 'first', name: 'Avery', hp: 12 }
const second = { ...first, id: 'second', hp: 7, favoriteSkills: ['Listen'] }

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function (returnValue = '') {
      this.open = false
      this.returnValue = returnValue
      this.dispatchEvent(new Event('close'))
    }
  }
})

function setup(characters, storage = localStorage) {
  const initial = JSON.stringify({ activeId: characters[0].id, characters })
  localStorage.setItem(rosterKey, initial)
  const sheet = render(<CharacterSheet key="initial" storage={storage} />)
  const button = text => [...sheet.querySelectorAll('.creation-entry button')].find(node => node.textContent === text)
  const open = () => click(button('Remove character'))
  const confirm = () => click(button('Permanently remove'))
  const reload = () => render(<CharacterSheet key="reload" storage={storage} />)
  return { sheet, button, open, confirm, reload, initial }
}

test('canceling removal leaves the roster and current character intact', () => {
  const { sheet, button, open, initial } = setup([first, second])
  open()
  expect(sheet.querySelector('dialog strong').textContent).toBe('Avery (slot 1)')
  expect(localStorage.getItem(rosterKey)).toBe(initial)
  click(button('Cancel'))
  expect(sheet.querySelector('dialog')).toBeNull()
  expect(sheet.querySelector('.creation-entry select').value).toBe(first.id)
  expect(localStorage.getItem(rosterKey)).toBe(initial)
})

test('switching focuses Overview on success and the warning if the destination changed in another tab', () => {
  const { sheet } = setup([first, second])
  const selector = sheet.querySelector('.creation-entry select')
  changeValue(selector, second.id)
  expect(document.activeElement).toBe(sheet.querySelector('#section-heading'))
  const newer = JSON.stringify({ activeId: second.id, characters: [{ ...first, hp: 3 }, second] })
  localStorage.setItem(rosterKey, newer)
  changeValue(selector, first.id)
  expect(document.activeElement).toBe(sheet.querySelector('.creation-entry [role=status]'))
  expect(document.activeElement.textContent).toContain('another tab')
  expect(localStorage.getItem(rosterKey)).toBe(newer)
})

test('removes only the selected id when two characters share a name and retains the survivor on reload', () => {
  const { sheet, open, confirm, reload } = setup([first, second])
  const selector = sheet.querySelector('.creation-entry select')
  expect([...selector.options].map(option => option.textContent)).toEqual(['Avery (slot 1)', 'Avery (slot 2)'])
  changeValue(selector, second.id)
  expect(sheet.querySelector('#edit-hp').value).toBe('7')
  open()
  expect(sheet.querySelector('dialog strong').textContent).toBe('Avery (slot 2)')
  confirm()
  expect(sheet.querySelector('#edit-hp').value).toBe('12')
  expect(JSON.parse(localStorage.getItem(rosterKey))).toMatchObject({
    activeId: first.id, characters: [{ id: first.id, name: first.name, hp: 12 }],
  })
  reload()
  expect(sheet.querySelector('#edit-hp').value).toBe('12')
  expect(sheet.querySelector('.creation-entry select')).toBeNull()
})

test('removing the last created character restores the saved sample and hides the removal action', () => {
  const sample = JSON.stringify({ name: 'My sample', hp: 9 })
  localStorage.setItem(sampleKey, sample)
  const { sheet, button, open, confirm, reload } = setup([first])
  open()
  confirm()
  expect(sheet.querySelector('h1').textContent).toBe('My sample')
  expect(button('Remove character')).toBeUndefined()
  expect(localStorage.getItem(sampleKey)).toBe(sample)
  expect(JSON.parse(localStorage.getItem(rosterKey))?.characters ?? []).toEqual([])
  reload()
  expect(sheet.querySelector('#edit-hp').value).toBe('9')
  expect(button('Remove character')).toBeUndefined()
})

test('refuses removal when another tab changes the roster while confirmation is open', () => {
  const { sheet, open, confirm, reload } = setup([first, second])
  open()
  const third = { ...first, id: 'third', name: 'Summer' }
  const changed = JSON.stringify({ activeId: first.id, characters: [first, second, third] })
  localStorage.setItem(rosterKey, changed)
  confirm()
  expect(localStorage.getItem(rosterKey)).toBe(changed)
  expect(sheet.querySelector('.creation-entry [role=status]').textContent).toMatch(/roster changed.*reload/i)
  reload()
  const selector = sheet.querySelector('.creation-entry select')
  expect(selector.value).toBe(first.id)
  expect([...selector.options].map(option => option.value)).toEqual([first.id, second.id, third.id])
})

test('saving HP after removal preserves recent notes from another tab on the surviving character', () => {
  const { sheet, open, confirm, reload } = setup([first, second])
  open()
  const updated = { ...second, notes: 'Latest session notes', hp: 10 }
  localStorage.setItem(rosterKey, JSON.stringify({ activeId: first.id, characters: [first, updated] }))
  confirm()
  const hp = sheet.querySelector('#edit-hp')
  expect(hp.value).toBe('10')
  changeValue(hp, '9')
  click(hp.form.querySelector('[type=submit]'))
  expect(JSON.parse(localStorage.getItem(rosterKey))).toMatchObject({
    activeId: second.id, characters: [{ id: second.id, hp: 9, notes: updated.notes }],
  })
  reload()
  expect(sheet.querySelector('#edit-hp').value).toBe('9')
})

test.each([false, true])('refreshes selected notes after removal without losing a local draft (edited: %s)', edited => {
  const original = { id: 'log', title: 'Journal', body: 'First version' }
  const sibling = { ...second, notebook: [{ id: 'pinned', title: 'Pinned', pinned: true }, original] }
  const { sheet, open, confirm } = setup([first, sibling])
  const select = sheet.querySelector('.creation-entry select')
  const campaign = () => changeValue(sheet.querySelector('#section'), 'campaign')
  const body = () => sheet.querySelector('#edit-notes')
  changeValue(select, sibling.id)
  campaign()
  click(sheet.querySelectorAll('.note-list button')[1])
  if (edited) changeValue(body(), 'Local draft')
  changeValue(select, first.id)
  open()
  const latest = { ...original, body: 'Other tab' }
  localStorage.setItem(rosterKey, JSON.stringify({ activeId: first.id,
    characters: [first, { ...sibling, notebook: [latest] }] }))
  confirm()
  campaign()
  expect(body().value).toBe(edited ? 'Local draft' : latest.body)
  if (edited) {
    expect(sheet.querySelector('.note-editor .status').textContent).toContain('Save creates a new note')
    click(sheet.querySelector('.note-editor button[type=submit]'))
    const [copy, current] = JSON.parse(localStorage.getItem(rosterKey)).characters[0].notebook
    expect(copy.id).not.toBe(latest.id)
    expect(copy.body).toBe('Local draft')
    expect(current).toMatchObject(latest)
  }
})

test('a failed storage write preserves both characters and reports the failure', () => {
  const fail = () => { throw new Error('Storage blocked') }
  const { sheet, open, confirm, initial } = setup([first, second], {
    getItem: key => localStorage.getItem(key), setItem: fail, removeItem: fail,
  })
  open()
  confirm()
  expect(sheet.querySelector('.creation-entry select').value).toBe(first.id)
  expect(sheet.querySelector('.creation-entry select').options).toHaveLength(2)
  expect(localStorage.getItem(rosterKey)).toBe(initial)
  expect(sheet.querySelector('.creation-entry [role=status]').textContent).toContain('Could not remove')
})
