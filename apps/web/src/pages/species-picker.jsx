import React from 'react'
import { OriginPicker } from './origin-picker.jsx'
import { speciesOptions } from '../species-options.js'
import { speciesChange } from '../species-change.js'

const options = speciesOptions()

export function SpeciesPicker({ draft, context, update }) {
  const current = options.find(option => option.name === draft.species)
  return <OriginPicker field="species" label="Species" options={options} current={current} update={update}
    summary={current.name === 'Human' ? 'Effective level 1 · Medium' : current.summary}
    description="All characters start with one class level. Species can raise your effective level."
    preview={name => speciesChange(draft, context, name)} />
}
