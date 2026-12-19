import React, { useLayoutEffect, useRef, useState } from 'react'
import { CharacterExportError, downloadCharacter, makeImportedCharacter, readCharacterFile } from '../character-file.js'
import { notesFor } from '../notebook.js'
import './character-files.css'

export function CharacterFiles({ character, catalog, hasPendingAllies, getNoteDraft, onReturnToNotes, onImport, onDone }) {
  const [draft, setDraft] = useState(() => getNoteDraft?.())
  const [requested, setRequested] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)
  const [reading, setReading] = useState(false)
  const download = useRef(null)
  const choose = useRef(null)
  const input = useRef(null)
  const heading = useRef(null)
  const adding = useRef(false)

  useLayoutEffect(() => { download.current.focus() }, [])
  useLayoutEffect(() => { heading.current?.focus() }, [preview])

  function requestDownload() {
    setDraft(getNoteDraft?.())
    setError('')
    try {
      setRequested(downloadCharacter(character))
    } catch (problem) {
      setRequested('')
      setError(problem instanceof CharacterExportError
        ? problem.message : 'Could not request a download. Check browser download settings and try again.')
    }
  }

  async function read(event) {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    setPreview(null)
    setError('')
    setRequested('')
    setReading(true)
    try {
      setPreview(await readCharacterFile(file, catalog))
    } catch (problem) {
      setError(problem.message || 'Could not read this file. Choose a character file and try again.')
      choose.current?.focus()
    } finally {
      setReading(false)
    }
  }

  function cancel() {
    setPreview(null)
    setError('')
    choose.current.focus()
  }

  function add() {
    if (adding.current) return
    adding.current = true
    try {
      const result = onImport(makeImportedCharacter(preview, crypto.randomUUID()))
      if (result.ok) return onDone()
      setError(result.message || 'Could not save this character. Try again.')
    } catch (problem) {
      setError(problem.message || 'Could not add this character. Try again.')
    }
    adding.current = false
  }

  const hero = preview?.character
  return <section className="character-file-panel" aria-label="Character files" onFocus={() => setDraft(getNoteDraft?.())} onKeyDown={event => {
    if (event.key === 'Escape' && preview) {
      event.preventDefault()
      cancel()
    }
  }}>
    <p><strong>{character.name}</strong> · Downloads include applied edits and private notes in plain text.
      Finish editing first. Later changes need a new download.</p>
    {draft && <p>Unfinished notes are excluded. <button type="button" className="text-button"
      onClick={() => { onDone(); onReturnToNotes() }}>Return to notes</button></p>}
    {hasPendingAllies && <p>Other characters also have unsaved changes. Download each sheet separately.</p>}
    <div className="character-file-actions">
      <button type="button" ref={download} onClick={requestDownload}>Download character</button>
      <button type="button" ref={choose} aria-disabled={reading} onClick={() => {
        if (!reading) input.current.click()
      }}>Load character file</button>
      <input hidden type="file" ref={input} aria-label="Character JSON file" accept=".json,application/json"
        onCancel={() => choose.current.focus()} onChange={read} />
    </div>
    <p role="status" className="status">{reading ? 'Reading character file…' : requested && 'Download requested · ' + requested}</p>
    {hero && <div className="character-file-preview">
      <h3 ref={heading} tabIndex={-1}>Add {hero.name}?</h3>
      <p>Inventory entries {hero.inventory.length} · Notes {notesFor(hero).length}</p>
      <p>Level {hero.level} · {hero.classes.map(row => row.name).join(', ')} · Exported <time dateTime={preview.exportedAt}>{new Date(preview.exportedAt).toLocaleString()}</time></p>
      <p>This opens a new character in this browser. Existing characters stay separate.</p>
      {preview.warnings.map((warning, index) => <p key={index}>{warning}</p>)}
      <div className="character-file-actions">
        <button type="button" disabled={reading} onClick={add}>Add as new character</button>
        <button type="button" onClick={cancel}>Cancel</button>
      </div>
    </div>}
    {error && <p role="alert">{error}</p>}
  </section>
}
