import React from 'react'
import { Disclosure } from './disclosure.jsx'
import { EditField } from './edit-field.jsx'

export function CharacterHeader({ character, onNavigate, onEdit }) {
  const { name, player, level, classes, occupation, occupationOptions, appearance } = character
  const classSummary = classes.map(entry => `${entry.name} ${entry.levels}`).join(', ')

  return (
    <header className="character-header">
      <div className="identity">
        <div className="sheet-brand">
          <p className="brand">d20 Modern Fallout</p>
          <a className="manual-link" href="/compendium/" target="_blank" rel="noopener">Rules compendium ↗</a>
        </div>
        <h1>{name}</h1>
        {character.created
          ? <p className="sample-label">{[character.species, character.background, character.origin].filter(Boolean).join(' · ')}</p>
          : <p className="sample-label">Sample character · Illustrative values</p>}
        <button type="button" className="text-button" onClick={() => onNavigate('progression')}>
          Level {level} / {classSummary}
        </button>
      </div>
      <div className="character-meta">
        <p>Player {player || 'Not recorded'}</p>
        <Disclosure label="Character details" summary={occupation}>
          <EditField field="name" label="Character name" value={name} required onEdit={onEdit} />
          <EditField field="player" label="Player" value={player} onEdit={onEdit} />
          {character.created
            ? <p>Starting occupation · {occupation || 'None'}{character.age ? ' · Age ' + character.age : ''}</p>
            : <EditField field="occupation" label="Starting occupation" value={occupation}
              options={[...new Set([occupation, ...occupationOptions])]} onEdit={onEdit} />}
          <EditField field="appearance" label="Appearance" value={appearance} type="textarea" onEdit={onEdit} />
        </Disclosure>
      </div>
    </header>
  )
}
