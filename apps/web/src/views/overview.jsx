import React from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { EditField } from '../components/edit-field.jsx'
import { Total } from '../components/totals.jsx'

export function Overview({ character, onNavigate, onEdit, onPreviewSearch }) {
  function search(event) {
    event.preventDefault()
    onPreviewSearch(new FormData(event.currentTarget).get('query'))
  }

  return (
    <div className="overview-grid">
      <section className="panel" aria-labelledby="section-heading">
        <h2 id="section-heading" tabIndex={-1}>Overview</h2>
        <div className="stats">
          <EditField field="hp" label="Current HP" value={character.hp} type="number" required onEdit={onEdit} />
          {character.play.map(stat => <Total key={stat[0]} stat={stat} />)}
          <EditField field="actionPoints" label="Action Points" value={character.actionPoints}
            type="number" required onEdit={onEdit} />
        </div>
        <h3>Abilities</h3>
        <div className="abilities">
          {character.abilities.map(({ key, name, score, mod }) => {
            const temporary = character.temporary[key]
            const summary = `${score} (${mod})${temporary == null ? '' : ` · Temp ${temporary}`}`
            return (
              <Disclosure key={key} label={`${name} (${key})`} summary={summary}>
                <EditField field={`temporary-${key}`} label={`Temporary ${name} score`}
                  value={temporary} type="number" onEdit={onEdit} />
              </Disclosure>
            )
          })}
        </div>
        <h3>Saves and other totals</h3>
        <div className="stats">{character.saves.map(stat => <Total key={stat[0]} stat={stat} />)}</div>
      </section>
      <aside className="previews" aria-label="Section previews">
        <section className="panel">
          <h2>Skills</h2>
          <form onSubmit={search}>
            <label htmlFor="preview-query">Search skills</label>
            <div className="edit-controls">
              <input type="search" id="preview-query" name="query" />
              <button type="submit">Search</button>
            </div>
          </form>
          {character.skills.slice(0, 1).map(({ name, ranks, total }) => <p key={name}>{name} · {ranks} ranks · {total}</p>)}
          <button type="button" className="text-button" onClick={() => onNavigate('skills')}>View all skills</button>
        </section>
        <section className="panel">
          <h2>Combat</h2>
          <div className="stats">{character.combat.map(stat => <Total key={stat[0]} stat={stat} />)}</div>
          <div className="links">
            <button type="button" className="text-button" onClick={() => onNavigate('combat', 'attacks')}>View attacks</button>
            <button type="button" className="text-button" onClick={() => onNavigate('combat', 'armor')}>View armor</button>
          </div>
        </section>
        <section className="panel">
          <h2>Gear</h2>
          <Total stat={character.carriedWeight} />
          <button type="button" className="text-button" onClick={() => onNavigate('gear')}>View inventory</button>
        </section>
      </aside>
    </div>
  )
}
