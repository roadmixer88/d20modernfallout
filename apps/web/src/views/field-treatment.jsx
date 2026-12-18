import React, { useState } from 'react'
import { fieldTreatment } from '../../../../packages/rules/field-treatment.js'

export function FieldTreatment({ character }) {
  const [result, setResult] = useState('')
  const preview = fieldTreatment(character, result)
  if (!preview) return null
  return <details className="field-treatment">
    <summary><span>Preview field treatment</span></summary>
    <p>Treat Injury DC 15 · Core pp. 75–76, 143</p>
    {preview.phase === 'dying' ? <p>Stabilize first with a medical kit as an attack action.
      Record stabilization in Injury and recovery. HP stays unchanged.</p> : <>
      {preview.phase === 'stable' && <p>Revive with a first aid or medical kit as a separate attack action.
        Record revival in Injury and recovery.</p>}
      <p>Medical kit · Restore HP takes a full-round action. Track one success per patient per day.</p>
      <p>Long-term care requires complete rest and a daily check. Allow at least 30 minutes per patient,
        up to the caregiver’s Treat Injury ranks in patients. On failure use ordinary rest.</p>
      <label>Confirmed treatment result
        <select value={result} onChange={event => setResult(event.target.value)}>
          <option value="">Select a success</option>
          {preview.wounded && [1, 2, 3, 4].map(n => <option key={n} value={n}>Restore HP · 1d4 rolled {n}</option>)}
          <option value="care">Long-term care · complete day</option>
        </select>
      </label>
      {result && <p role="status">{preview.total == null ? 'Check character level.' : 'New total ' + preview.total + ' HP.'}
        {result === 'care' && ' Alternatively recover 3 points of temporary ability damage.'}
        {' '}Record once manually. This preview changes nothing.</p>}
    </>}
  </details>
}
