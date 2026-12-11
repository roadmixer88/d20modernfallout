// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { sections } from '../sample.js'
import { CharacterSheet } from './character-sheet.jsx'

function tab(sheet, label) {
  return [...sheet.querySelectorAll('.tabs button')].find(button => button.textContent === label)
}

function summary(sheet, label) {
  return [...sheet.querySelectorAll('summary')].find(node => node.querySelector('span').textContent === label)
}

function save(sheet, id, value) {
  const control = sheet.querySelector(id)
  changeValue(control, value)
  click(control.form.querySelector('[type="submit"]'))
}

test('navigates every section with persistent identity and active state', () => {
  const sheet = render(<CharacterSheet />)
  for (const [key, label] of Object.entries(sections)) {
    click(tab(sheet, label))
    expect(sheet.querySelector('h1').textContent).toBe('Rowan Vale')
    expect(sheet.querySelector('[aria-current]').textContent).toBe(label)
    expect(sheet.querySelector('#section').value).toBe(key)
    expect(sheet.querySelector('#section-heading').textContent).toBe(label)
    expect(document.activeElement).toBe(sheet.querySelector('#section-heading'))
  }
})

test('carries overview search into Skills and retains filters during navigation', () => {
  const sheet = render(<CharacterSheet />)
  const preview = sheet.querySelector('#preview-query')
  changeValue(preview, 'tumble')
  click(preview.form.querySelector('button'))
  const search = sheet.querySelector('#skill-search')
  const filter = sheet.querySelector('#skill-filter')
  expect(document.activeElement).toBe(search)
  expect(summary(sheet, 'Tumble')).toBeDefined()
  expect(summary(sheet, 'Survival')).toBeUndefined()
  changeValue(filter, 'armor')
  changeValue(search, 'Search')
  expect(sheet.textContent).toContain('No skills match.')
  click(tab(sheet, 'Overview'))
  const selector = sheet.querySelector('#section')
  changeValue(selector, 'skills')
  expect(document.activeElement).toBe(selector)
  expect(sheet.querySelector('#skill-search').value).toBe('Search')
  expect(sheet.querySelector('#skill-filter').value).toBe('armor')
})

test('opens and focuses an equipped item from Gear and returns focus after disclosure closes', () => {
  const sheet = render(<CharacterSheet />)
  click(tab(sheet, 'Gear'))
  const inventoryRow = summary(sheet, 'Leather jacket')
  click(inventoryRow)
  click(inventoryRow.parentElement.querySelector('.disclosure-body button'))
  const item = sheet.querySelector('#equipment-jacket')
  expect(item.open).toBe(true)
  expect(document.activeElement).toBe(item.querySelector('summary'))
  click(item.querySelector('button'))
  expect(item.open).toBe(false)
  expect(document.activeElement).toBe(item.querySelector('summary'))
})

test('restores saved HP, temporary scores and notes after remounting', () => {
  const sheet = render(<CharacterSheet key="first" />)
  save(sheet, '#edit-hp', '-2')
  expect(sheet.querySelector('#edit-hp').form.querySelector('[role="status"]').textContent).toBe('Saved.')
  click(summary(sheet, 'Strength (STR)'))
  save(sheet, '#edit-temporary-STR', '16')
  expect(summary(sheet, 'Strength (STR)').textContent).toContain('Temp 16')
  click(tab(sheet, 'Campaign & notes'))
  save(sheet, '#edit-notes', '  field notes\n')
  render(<CharacterSheet key="second" />)
  expect(sheet.querySelector('#edit-hp').value).toBe('-2')
  expect(summary(sheet, 'Strength (STR)').textContent).toContain('Temp 16')
  click(tab(sheet, 'Campaign & notes'))
  expect(sheet.querySelector('#edit-notes').value).toBe('  field notes\n')
})
