import { missingCharmIndex } from '../../../../packages/rules/gender.js'
import { campaignGenderRule } from '../../../../packages/compendium/gender.js'
import { GenderOptions } from './gender-options.jsx'
import React from 'react'
import { Disclosure } from './disclosure.jsx'
import { EditField } from './edit-field.jsx'
import { SheetBrand } from './sheet-brand.jsx'

export function CharacterHeader({ character, onNavigate, onEdit }) {
  const { name, player, level, classes, occupation, occupationOptions, appearance } = character
  const classSummary = classes.map(entry => `${entry.name} ${entry.levels}`).join(', ')

  return (
    <header className="character-header">
      <div className="identity">
        <SheetBrand showManual />
        <h1>{name}</h1>
        {character.created && !character.sampleOrigin
          ? <p className="sample-label">{[character.species, character.background, character.origin].filter(Boolean).join(' · ')}</p>
          : <p className="sample-label">Sample character · Illustrative values</p>}
        <button type="button" className="text-button" onClick={() => onNavigate('progression')}>
          Level {level} / {classSummary}
        </button>
        {missingCharmIndex(character) >= 0 &&
          <button className="text-button" type="button" onClick={() => onNavigate('progression')}>
            Restore missing Charm choice in Progression
          </button>}
      </div>
      <div className="character-meta">
        <p>Player {player || 'Not recorded'}</p>
        <Disclosure label="Character details" summary={occupation}>
          <EditField field="name" label="Character name" value={name} required onEdit={onEdit} />
          <EditField field="gender" label="Gender" value={character.gender} list="sheet-genders" onEdit={onEdit} />
          <GenderOptions id="sheet-genders" />
          <details><summary>Gender-based benefits</summary><p>{campaignGenderRule}</p></details>
          <EditField field="player" label="Player" value={player} onEdit={onEdit} />
          {character.created && !character.sampleOrigin
            ? <p>Starting occupation · {occupation || 'None'}{character.age ? ' · Age ' + character.age : ''}</p>
            : <EditField field="occupation" label="Starting occupation" value={occupation}
              options={[...new Set([occupation, ...occupationOptions])]} onEdit={onEdit} />}
          <EditField field="appearance" label="Appearance" value={appearance} type="textarea" onEdit={onEdit} />
        </Disclosure>
      </div>
    </header>
  )
}
