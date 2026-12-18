// @vitest-environment jsdom
import React, { useState } from 'react'
import { expect, test } from 'vitest'
import { buildCharacter, creationContext, initialDraft, stepProblem } from './character-creation.js'
import { saveCharacter, loadCharacter } from './character-storage.js'
import { OccupationSkills } from './pages/occupation-skills.jsx'
import { LanguagePicker } from './pages/language-picker.jsx'
import { click, changeValue, render } from './test-dom.js'

const speak = 'Speak Language', read = 'Read/Write Language'
const academic = { ...initialDraft, name: 'Ari', age: '30', background: 'Wastelander', className: 'Smart',
  talent: 'Linguist', occupation: 'Academic', occupationSkills: ['Research', speak, read],
  occupationLanguages: { spoken: 'Spanish', literate: ' spanish ' } }

test('Occupation language grants merge, cost no ranks and never qualify for Linguist (Core pp. 27, 33, CORE-05)', () => {
  const context = creationContext(academic)
  expect(stepProblem(3, academic, context)).toBe('')
  expect(context.training.languages).toHaveLength(2)
  expect(context.training.languages[1]).toMatchObject({ spoken: true, literate: true, trained: false })
  expect(context.skillSpent).toBe(0)
  expect(context.talentStatus).toBe('conditional')
  expect(context.occupationOptions.find(o => o.name === 'Academic').overlapSkills).not.toContain(speak)
  const saved = buildCharacter(academic, context)
  expect(saved.skills.filter(row => row.name.includes('Language'))).toEqual([])
})

test('Occupation language choices follow the active occupation and reject native or paid duplicates', () => {
  const draft = { ...academic, occupation: 'Dilettante', occupationLanguages: { spoken: 'German', literate: 'French' } }
  const choice = creationContext(draft)
  expect(choice.activeOccupationSkills).toEqual([speak])
  expect(choice.occupation.skills).not.toContain(read)
  expect(choice.training.languages.slice(1)).toEqual([{ name: 'German', spoken: true, literate: false, trained: false }])
  for (const spoken of ['', ' ENGLISH ']) {
    const invalid = { ...draft, occupationLanguages: { spoken } }
    expect(stepProblem(3, invalid, creationContext(invalid))).toContain('language')
  }
  const blank = { ...draft, nativeLanguage: ' ' }
  expect(stepProblem(3, blank, creationContext(blank))).toContain('native language')
  const duplicate = { ...draft, languageTraining: [{ name: ' german ', spoken: true }] }
  expect(creationContext(duplicate).training.problem).toContain('already know')
  const restored = creationContext({ ...draft, occupation: 'Academic' })
  expect(restored.training.languages.map(l => l.name)).toEqual(['English','German','French'])
  expect(creationContext({ ...draft, species: 'Deathclaw' }).training.languages).toHaveLength(1)
})

test('Occupation language picker saves a free spoken language with paid literacy and reloads it (Core pp. 34, 71, 74)', ({ onTestFinished }) => {
  const modal = HTMLDialogElement.prototype
  if (!modal.showModal) {
    modal.showModal = function () { this.open = true }
    modal.close = function (value) {
      this.returnValue = value
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
    onTestFinished(() => {
      delete modal.showModal
      delete modal.close
    })
  }
  function Form() {
    const [draft, update] = useState({ ...academic, talent: 'Savant', talentOption: 'Research',
      occupation: 'Dilettante', occupationSkills: [], occupationLanguages: {} })
    const context = creationContext(draft)
    const { training } = context
    return <>
      <OccupationSkills draft={draft} context={context}
        onChange={occupationSkills => update({ ...draft, occupationSkills })}
        onNativeLanguage={nativeLanguage => update({ ...draft, nativeLanguage })}
        onLanguages={occupationLanguages => update({ ...draft, occupationLanguages })} />
      <LanguagePicker nativeLanguage={draft.nativeLanguage} rows={training.rows} grants={training.grants}
        selections={training.selections} remaining={20} onApply={languageTraining => update({ ...draft, languageTraining })} />
      <button onClick={() => saveCharacter(localStorage, buildCharacter(draft, context))}>Save hero</button>
    </>
  }
  const root = render(<Form />)
  const button = label => [...root.querySelectorAll('button')].find(b => b.textContent === label)
  click(root.querySelector('input[aria-label="Speak Language"]'))
  const native = [...root.querySelectorAll('label')].find(label => label.textContent.includes('Native language'))
  changeValue(native.querySelector('input'), 'Portuguese')
  changeValue(root.querySelector('input[aria-label="Occupation language for Speak Language"]'), 'Italian')
  click(button('Assign languages'))
  click(button('Add language'))
  changeValue(root.querySelector('[aria-label="Language 1"]'), 'Italian')
  const [speech, literacy] = root.querySelectorAll('fieldset .language-modes input')
  click(speech)
  expect(button('Apply languages').disabled).toBe(true)
  click(speech)
  click(literacy)
  click(button('Apply languages'))
  click(button('Save hero'))
  const saved = loadCharacter(localStorage)
  expect(saved.languages[0]).toMatchObject({ name: 'Portuguese', native: true })
  expect(saved.languages.slice(1)).toEqual([{ name: 'Italian', spoken: true, literate: true, trained: true }])
  expect(saved.skills.filter(row => row.name.includes('Language'))).toMatchObject([{ name: read, purchasedRanks: 1 }])
})
