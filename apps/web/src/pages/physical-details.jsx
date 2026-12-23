import { InlineRoll } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { builds, humanAge, humanBuild } from '../../../../packages/rules/physical-details.js'

export function PhysicalDetails({ species, age }) {
  const [gender, setGender] = useState(builds[0].gender)
  const [height, setHeight] = useState('')
  const [multiplier, setMultiplier] = useState('')
  const band = humanAge(Number(age))
  const result = /^\d+$/.test(height) && /^\d+$/.test(multiplier) && humanBuild(gender, Number(height), Number(multiplier))
  return <div className="physical-details">
    {species === 'Human' ? <>
      {band && <p role="status">{band.category} · {Object.entries(band.adjustments)
        .filter(([, value]) => value)
        .map(([key, value]) => key.slice(0, 3).toUpperCase() + ' ' + (value > 0 ? '+' : '') + value)
        .join(', ') || 'Original scores'}</p>}
      <p>Record the total age adjustments separately from base scores. Apply them once and check carrying Strength.
        Age does not set starting level. Core p. 36 · FUTURE-88</p>
      <details>
        <summary><span>Optional Human height and weight · Core p. 37</span></summary>
        <p>Choose either build independently of your character’s gender.</p>
        <div className="creation-grid">
          <label>Table 1-11 row<select value={gender} onChange={e => setGender(e.target.value)}>
            {builds.map(row => <option key={row.gender}>{row.gender}</option>)}
          </select></label>
          <div className="roll-field">
            <label htmlFor="creation-height">Height roll</label>{' '}
            <InlineRoll expression="2d10" purpose="height roll" onRoll={setHeight} />
            <input id="creation-height" inputMode="numeric" value={height} onChange={e => setHeight(e.target.value)} />
          </div>
          <div className="roll-field">
            <label htmlFor="creation-multiplier">Weight multiplier</label>{' '}
            <InlineRoll expression="2d4" purpose="weight multiplier" onRoll={setMultiplier} />
            <input id="creation-multiplier" inputMode="numeric" value={multiplier} onChange={e => setMultiplier(e.target.value)} />
          </div>
        </div>
        <p role="status">{result ? Math.floor(result.inches / 12) + ' ft ' + result.inches % 12 + ' in · ' + result.pounds + ' lb'
          : 'Enter whole rolls of 2–20 and 2–8.'}</p>
      </details>
    </> : <p>Record chronological age and apparent life stage. Only apply aging adjustments specified for your species.</p>}
    <p>Record chosen height and weight in Appearance. Species determines size, space and reach unless an effect changes them.</p>
  </div>
}
