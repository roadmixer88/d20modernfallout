import React, { useRef, useState } from 'react'
import { NoteRolls } from '../components/inline-roll.jsx'
import { categories, notesFor } from '../notebook.js'
import './notebook.css'

const empty = { title: '', body: '', category: 'General', pinned: false }
const scene = { ...empty, category: 'Session Log', body: `Objective and site

Participants, awareness, factions and available gear

Procedure, scale, positions and initiative

Triggers, elapsed time and next deadlines

Active areas, affected creatures, saves and remaining durations

Resources, injuries, obligations and unresolved threats

Outcome and handoff

XP recipients, payments, salvage and outstanding rewards
` }
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function nameOf(note) {
  return note.title.trim() || note.body.trim().split(/\r?\n/, 1)[0]
}

function byPriority(a, b) {
  return Number(b.pinned) - Number(a.pinned) || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')
}

function sameContent(a, b) {
  return Object.keys(empty).every(key => a[key] === b[key])
}

function resume(notes, previous) {
  if (!previous) return notes[0] ?? empty
  const current = notes.find(note => note.id === previous.id)
  if (!previous.draft) return current ?? (previous.id ? notes[0] : null) ?? empty
  if (!previous.original || (current && sameContent(current, previous.original))) return previous.draft
  // A roster refresh replaced or deleted the original. Keep the edit as a copy.
  return { ...previous.draft, id: undefined }
}

export function Notebook({ character, drafts, onSave }) {
  const notes = [...notesFor(character)].sort(byPriority)
  const [previous] = useState(() => drafts?.read())
  const [draft, setDraft] = useState(() => resume(notes, previous))
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState(previous?.original && !draft.id
    ? 'The original note changed or was removed. Save creates a new note.' : '')
  const title = useRef(null)
  const saved = notes.find(note => note.id === draft.id)
  const dirty = !sameContent(draft, saved ?? empty)
  const search = query.trim().toLowerCase()
  const matches = notes.filter(note => (!category || note.category === category) &&
    (note.title.toLowerCase().includes(search) || note.body.toLowerCase().includes(search)))

  function show(note, message = '') {
    drafts?.remember({ id: note.id })
    setDraft(note)
    setStatus(message)
  }

  function edit(changes) {
    const next = { ...draft, ...changes }
    drafts?.remember(sameContent(next, saved ?? empty) ? { id: next.id } :
      { id: next.id, draft: next, original: saved })
    setDraft(next)
    setStatus('')
  }

  function open(note) {
    if (dirty && !window.confirm('Discard unsaved changes to this note?')) return
    show(note)
    if (note === scene) drafts?.remember({ draft: note })
    title.current.focus()
  }

  function clearFilters() {
    setQuery('')
    setCategory('')
  }

  function save(event) {
    event.preventDefault()
    if (!nameOf(draft)) {
      setStatus('Enter a title or some text before saving.')
      return
    }
    const now = new Date().toISOString()
    const note = {
      ...draft, title: draft.title.trim(), id: draft.id ?? crypto.randomUUID(),
      createdAt: saved ? saved.createdAt : now, updatedAt: now,
    }
    const message = onSave([note, ...notes.filter(item => item.id !== note.id)])
    clearFilters()
    show(note, message)
  }

  function remove() {
    if (!window.confirm('Delete “' + nameOf(saved).slice(0, 100) + '” and any unsaved edits?')) return
    const remaining = notes.filter(note => note.id !== saved.id)
    const message = onSave(remaining)
    clearFilters()
    show(remaining[0] ?? empty, message === 'Saved.' ? 'Note deleted.' : message)
    title.current.focus()
  }

  return (
    <section className="notebook" aria-labelledby="notes-heading">
      <div className="note-bar">
        <h3 id="notes-heading">Notes</h3>
        <button type="button" onClick={() => open(empty)}>+ New note</button>
        <button type="button" onClick={() => open(scene)}>+ Scene note</button>
      </div>
      <div className="note-layout">
        <div className="note-index">
          <input type="search" aria-label="Search notes" placeholder="Search notes" value={query}
            onChange={event => setQuery(event.target.value)} />
          <select aria-label="Filter notes by category" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map(name => <option key={name}>{name}</option>)}
          </select>
          {(query || category) && <button type="button" className="text-button" onClick={clearFilters}>Clear filters</button>}
          <div className="note-list">
            {!matches.length && <p role="status">{notes.length ? 'No matching notes.' : 'No notes yet.'}</p>}
            {matches.map(note => (
              <button key={note.id} type="button" aria-current={note.id === draft.id || undefined}
                onClick={() => note.id === draft.id ? title.current.focus() : open(note)}>
                <small>{note.pinned && 'Pinned · '}{note.category}</small>
                <strong>{nameOf(note)}</strong>
                <span>{(note.title ? note.body : note.body.trim().replace(/^[^\n]*/, '')).trim().slice(0, 120)}</span>
              </button>
            ))}
          </div>
        </div>
        <form className="note-editor" onSubmit={save}>
          <label>Title
            <input ref={title} value={draft.title} placeholder="Defaults to the first line"
              onChange={event => edit({ title: event.target.value })} />
          </label>
          <div className="note-bar">
            <label>Category
              <select value={draft.category} onChange={event => edit({ category: event.target.value })}>
                {categories.map(name => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label className="note-pin">
              <input type="checkbox" checked={draft.pinned}
                onChange={event => edit({ pinned: event.target.checked })} /> Pin note
            </label>
          </div>
          <label>Note
            <textarea id="edit-notes" rows="10" value={draft.body} placeholder="Write a note…"
            onChange={event => edit({ body: event.target.value })} />
          </label>
          <NoteRolls text={draft.title + '\n' + draft.body} />
          {saved && <small>
            {saved.createdAt && <>Created {dateFormat.format(new Date(saved.createdAt))} · </>}
            {saved.updatedAt ? 'Updated ' + dateFormat.format(new Date(saved.updatedAt)) : 'Imported from campaign notes'}
          </small>}
          <div className="note-bar">
            <button type="submit">Save</button>
            <button type="button" onClick={() => open(saved ?? notes[0] ?? empty)}>Cancel</button>
            {saved && <button className="note-delete" type="button" onClick={remove}>Delete</button>}
          </div>
          <span role="status" className="status">{status || (dirty && 'Unsaved changes')}</span>
        </form>
      </div>
    </section>
  )
}
