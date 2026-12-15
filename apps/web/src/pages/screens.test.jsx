// @vitest-environment jsdom
import React, { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { changeValue, click, render } from '../test-dom.js'
import { CharacterSheet } from './character-sheet.jsx'
import { screenLoaders } from './screens.jsx'

afterEach(() => vi.restoreAllMocks())

function button(sheet, label) {
  return [...sheet.querySelectorAll('button')].find(node => node.textContent === label)
}

function delay(name) {
  const pending = Promise.withResolvers()
  const load = screenLoaders[name]
  const spy = vi.spyOn(screenLoaders, name).mockReturnValueOnce(pending.promise)
  return { spy, finish: async () => act(async () => pending.resolve(await load())) }
}

test('a late section cannot replace the current view or steal keyboard focus', async () => {
  const combat = delay('combat')
  const skills = delay('skills')
  const sheet = render(<CharacterSheet />)
  expect(combat.spy).not.toHaveBeenCalled()
  expect(skills.spy).not.toHaveBeenCalled()
  click(button(sheet, 'Combat'))
  expect(sheet.querySelector('.screen-pending [role=status]').textContent).toContain('Loading Combat')
  click(button(sheet, 'Skills'))
  await skills.finish()
  const heading = sheet.querySelector('#section-heading')
  expect(heading.textContent).toBe('Skills')
  expect(document.activeElement).toBe(heading)
  await combat.finish()
  expect(document.activeElement).toBe(heading)
  expect(sheet.querySelector('#section-heading')).toBe(heading)
})

test('Overview search survives a failed Skills import and focuses the search on retry', async () => {
  const load = screenLoaders.skills
  const retry = Promise.withResolvers()
  const skills = vi.spyOn(screenLoaders, 'skills')
    .mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(retry.promise)
  const sheet = render(<CharacterSheet />)
  changeValue(sheet.querySelector('#preview-query'), 'Survival')
  await act(async () => button(sheet, 'View all skills').click())
  expect(sheet.querySelector('[role=alert]').textContent).toContain('Skills')
  expect(document.activeElement).toBe(button(sheet, 'Retry'))
  click(button(sheet, 'Retry'))
  expect(sheet.querySelector('.screen-pending [role=status]')).toBeTruthy()
  await act(async () => retry.resolve(await load()))
  const search = sheet.querySelector('#skill-search')
  expect(search.value).toBe('Survival')
  expect(document.activeElement).toBe(search)
  expect(skills).toHaveBeenCalledTimes(2)
})

test('Gear opens the targeted disclosure after Combat mounts', async () => {
  const gear = delay('gear')
  const combat = delay('combat')
  const sheet = render(<CharacterSheet loadCatalog={async () => []} />)
  await act(async () => button(sheet, 'Gear').click())
  await gear.finish()
  const jacket = [...sheet.querySelectorAll('summary')].find(node => node.textContent.includes('Leather jacket'))
  click(jacket)
  click(jacket.parentElement.querySelector('.disclosure-body button'))
  await combat.finish()
  const item = sheet.querySelector('#equipment-jacket')
  expect(item.open).toBe(true)
  expect(document.activeElement).toBe(item.querySelector('summary'))
})

test('a stalled or failed creation screen can be cancelled without changing a notebook draft', async () => {
  const campaign = delay('campaign')
  const creation = delay('creation')
  const sheet = render(<CharacterSheet />)
  click(button(sheet, 'Campaign & notes'))
  await campaign.finish()
  changeValue(sheet.querySelector('#edit-notes'), 'Unsaved note')
  click(button(sheet, 'Create character'))
  click(button(sheet, 'Cancel creation'))
  await creation.finish()
  expect(document.activeElement).toBe(sheet.querySelector('#section-heading'))
  expect(document.activeElement.textContent).toBe('Overview')
  creation.spy.mockRejectedValueOnce(new Error('offline'))
  await act(async () => button(sheet, 'Create character').click())
  expect(sheet.querySelector('[role=alert]')).toBeTruthy()
  click(button(sheet, 'Cancel creation'))
  click(button(sheet, 'Campaign & notes'))
  expect(sheet.querySelector('#edit-notes').value).toBe('Unsaved note')
  expect(campaign.spy).toHaveBeenCalledOnce()
  expect(localStorage.length).toBe(0)
})
