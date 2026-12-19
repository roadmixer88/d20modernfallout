// @vitest-environment jsdom
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { click, render } from '../test-dom.js'
import { RosterControls } from './roster-controls.jsx'
import { CharacterExportError, downloadCharacter, makeImportedCharacter, readCharacterFile } from '../character-file.js'

vi.mock('../character-file.js', () => ({
  CharacterExportError: class extends Error {},
  downloadCharacter: vi.fn(), readCharacterFile: vi.fn(), makeImportedCharacter: vi.fn(),
}))

const character = { name: 'Rowan Vale', level: 3, classes: [{ name: 'Strong' }], inventory: [], notes: 'Map' }
async function open(props) {
  const page = render(<RosterControls roster={[]} character={character} status="Session only." {...props} />)
  const button = name => [...page.querySelectorAll('button')].find(node => node.textContent === name)
  await act(async () => {
    button('Character files').click()
    await import('./character-files.jsx')
  })
  return { page, button }
}

function escape() {
  act(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })))
}

test('Character files · download retry keeps local warnings and excludes live note drafts', async () => {
  const getNoteDraft = vi.fn(() => false)
  const onReturnToNotes = vi.fn()
  const { page, button } = await open({ getNoteDraft, hasPendingAllies: true, onReturnToNotes })
  expect(document.activeElement).toBe(button('Download character'))
  getNoteDraft.mockReturnValue(true)
  downloadCharacter.mockImplementationOnce(() => { throw new CharacterExportError('File exceeds 8 MiB.') })
    .mockImplementationOnce(() => { throw Error() }).mockReturnValue('Rowan.character.json')
  click(button('Download character'))
  expect(page.querySelector('[role=alert]').textContent).toContain('8 MiB')
  click(button('Download character'))
  expect(page.querySelector('[role=alert]').textContent).toContain('try again')
  click(button('Download character'))
  expect(downloadCharacter).toHaveBeenCalledWith(character)
  expect(page.textContent).toContain('Download requested · Rowan.character.json')
  expect(page.textContent).toContain('Session only.')
  expect(page.textContent).toContain('Download each sheet separately')
  expect(page.textContent).toContain('Unfinished notes are excluded')
  click(button('Return to notes'))
  expect(onReturnToNotes).toHaveBeenCalledOnce()
})

test('Character files · preview, cancel, retry and confirm only one new character', async () => {
  const onImport = vi.fn().mockReturnValueOnce({ ok: false, message: 'Storage full.' }).mockReturnValue({ ok: true })
  const { page, button } = await open({ onImport })
  const input = page.querySelector('input[type=file]')
  Object.defineProperty(input, 'files', { value: [new File(['{}'], 'hero.json')] })
  const choose = () => act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
  const preview = { character, exportedAt: '2026-12-18T00:00:00Z', warnings: ['Check equipment.'] }
  readCharacterFile.mockRejectedValueOnce(Error('Unsupported version.')).mockResolvedValue(preview)
  await choose()
  expect(page.textContent).toContain('Unsupported version.')
  await choose()
  expect(page.textContent).toContain('Check equipment.')
  expect(page.textContent).toContain('Inventory entries 0 · Notes 1')
  expect(document.activeElement.textContent).toContain('Rowan Vale')
  escape()
  expect(onImport).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(button('Load character file'))
  await choose()
  makeImportedCharacter.mockReturnValue(character)
  const add = button('Add as new character')
  click(add)
  expect(page.textContent).toContain('Storage full.')
  act(() => { add.click(); add.click() })
  expect(onImport).toHaveBeenCalledTimes(2)
  expect(button('Character files').getAttribute('aria-expanded')).toBe('false')
})
