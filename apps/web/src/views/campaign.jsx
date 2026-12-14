import React from 'react'
import { EditField } from '../components/edit-field.jsx'

export function Campaign({ character, onEdit }) {
  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Campaign &amp; notes</h2>
      <p>{character.campaign ?? 'Not recorded'}</p>
      <h3>Allegiances</h3>
      <ul>{character.allegiances.length ? character.allegiances.map(name => (
        <li key={name}>{name}</li>
      )) : <li>None recorded.</li>}</ul>
      <h3>Languages</h3>
      <ul>{character.languages.length ? character.languages.map(({ name, literate, spoken }) => (
        <li key={name}>{name} · {spoken === false ? 'Reads and writes only' : literate == null ? 'Literacy not recorded' : literate ? 'Reads and writes' : 'Speaks only'}</li>
      )) : <li>None recorded.</li>}</ul>
      <EditField field="notes" label="Notes" value={character.notes} type="textarea" onEdit={onEdit} />
    </section>
  )
}
