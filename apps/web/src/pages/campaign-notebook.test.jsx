// @vitest-environment jsdom
import React from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { loadCharacter, saveCharacter } from '../character-storage.js'
import { sampleCharacter } from '../sample.js'
import { CharacterSheet } from './character-sheet.jsx'

afterEach(() => vi.restoreAllMocks())

function openSheet(storage = localStorage) {
  const sheet = render(<CharacterSheet storage={storage} />)
  const get = selector => sheet.querySelector(selector)
  const press = text => click([...sheet.querySelectorAll('.tabs button, .notebook button')]
    .find(button => button.textContent === text))
  press('Campaign & notes')
  return { get, press, body: () => get('#edit-notes'), titles: () =>
    [...sheet.querySelectorAll('.note-list strong')].map(node => node.textContent) }
}

test('pins, filters, searches, and edits plain text while preserving creation time', () => {
  const { get, press, body, titles } = openSheet()
  press('Save')
  expect(get('.note-editor .status').textContent).toContain('Enter a title')
  changeValue(body(), '  Old tower\n  <b>Hidden</b>  ')
  click(get('.note-pin input'))
  changeValue(get('.note-editor select'), 'Locations')
  press('Save')
  const original = loadCharacter(localStorage).notebook[0]
  expect(original.createdAt).toBeTruthy()
  expect(get('.note-editor small').textContent).toContain('Updated')
  press('+ New note')
  expect(document.activeElement).toBe(get('.note-editor input'))
  changeValue(get('.note-editor input'), 'Caravan')
  changeValue(body(), 'Ask at the gate')
  press('Save')
  expect(titles()).toEqual(['Old tower', 'Caravan'])
  changeValue(get('.note-index input'), 'HIDDEN')
  expect(titles()).toEqual(['Old tower'])
  expect(get('.note-list b')).toBeNull()
  expect(body().value).toBe('Ask at the gate')
  changeValue(get('.note-index select'), 'General')
  expect(titles()).toEqual([])
  press('Clear filters')
  changeValue(get('.note-index input'), 'carav')
  expect(titles()).toEqual(['Caravan'])
  press('Clear filters')
  click(get('.note-list button'))
  expect(body().value).toBe(original.body)
  changeValue(body(), 'Ruins')
  press('Save')
  expect(loadCharacter(localStorage).notebook[0]).toMatchObject({ ...original, body: 'Ruins',
    updatedAt: expect.any(String) })
})

test('keeps each draft across navigation and roster switches, confirms discard and deletion', () => {
  const hero = { ...sampleCharacter, created: true, inventory: [] }
  saveCharacter(localStorage, { ...hero, id: 'a', notes: 'A' })
  saveCharacter(localStorage, { ...hero, id: 'b', notes: 'B' })
  const { get, press, body } = openSheet()
  changeValue(body(), 'draft B')
  press('Overview')
  press('Campaign & notes')
  expect(body().value).toBe('draft B')
  changeValue(get('.creation-entry select'), 'a')
  press('Campaign & notes')
  expect(body().value).toBe('A')
  changeValue(get('.creation-entry select'), 'b')
  press('Campaign & notes')
  expect(body().value).toBe('draft B')
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  press('+ New note')
  expect(body().value).toBe('draft B')
  confirm.mockReturnValue(true)
  press('Cancel')
  expect(body().value).toBe('B')
  confirm.mockReturnValueOnce(false)
  press('Delete')
  expect(body().value).toBe('B')
  press('Delete')
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Campaign notes'))
  expect(loadCharacter(localStorage).notebook).toEqual([])
  expect(body().value).toBe('')
})

test('warns when the notebook is available only in memory', () => {
  const { get, press, body } = openSheet(null)
  changeValue(body(), 'Temporary note')
  press('Save')
  expect(get('.note-editor .status').textContent).toContain('Browser storage is unavailable')
  press('Overview')
  press('Campaign & notes')
  expect(body().value).toBe('Temporary note')
})
