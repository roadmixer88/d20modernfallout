import React from 'react'
import { restPreview } from '../../../../packages/rules/rest-preview.js'
import { fieldTreatment } from '../../../../packages/rules/field-treatment.js'
import { FieldTreatment } from './field-treatment.jsx'

export function RestPreview({ character }) {
  const result = restPreview(character)
  if (!result && !fieldTreatment(character, '')) return null
  return <details className="overview-rest">
    <summary><span>Rest and treatment</span></summary>
    <FieldTreatment key={character.id + '/' + character.hp} character={character} />
    {result && <details className="rest-preview">
      <summary><span>Preview ordinary rest</span></summary>
      <p>8 hours of sleep → {result.sleep} HP · Recover 1 point of temporary ability damage.</p>
      <p>24 hours of complete bed rest → {result.bed} HP · Recover 2 points of temporary ability damage.</p>
      <p>Choose one interval. Check Faster Healing, Cancerous Growth, radiation and medical care separately.
        Update Current HP, ability damage and the calendar manually. Core p. 143 · CORE-22</p>
    </details>}
  </details>
}
