import React, { useState } from 'react'
import { foliageDC, trailCheck } from '../../../../packages/rules/trailblazing.js'
import { fieldSurvival } from '../../../../packages/rules/weather.js'

export function FieldSurvival({ character, activeArmor }) {
  const [task, choose] = useState('Subsist')
  const [total, enter] = useState('')
  const [stationary, stay] = useState(false)
  return <details className="field-survival">
    <summary><span>Foraging, weather and hazards</span></summary>
    <div className="gear-fields">
      <label>Task<select value={task} onChange={e => { choose(e.target.value); enter(''); stay(false) }}>
        <option value="Subsist">Forage · DC 10</option>
        <option value="Weather">Severe weather · DC 15</option>
        <option value="Hazards">Avoid natural hazards · DC 18</option>
      </select></label>
      {task === 'Weather' && <label><input type="checkbox" checked={stationary}
        onChange={e => stay(e.target.checked)} /> Stationary</label>}
      <label>Final Survival total<input type="number" value={total} onChange={e => enter(e.target.value)} /></label>
    </div>
    <p role="status">{fieldSurvival(character, task, total, stationary)}</p>
    {task !== 'Hazards' && <p>Travel at most half speed.</p>}
    {task === 'Weather' && <p>Use Weather exposure on Overview. Keep only the higher Survival bonus for each person.</p>}
    <p>Check daily or when a hazard arises. Take 10 under normal conditions. Tracking requires Track.
      Take 20 for tracking or when failure is harmless, except for periodic subsistence checks.</p>
    <small>Core PDF p. 75 · CORE-59</small>
    <TrailCheck character={character} activeArmor={activeArmor} />
  </details>
}

function TrailCheck({ character, activeArmor }) {
  const [draft, set] = useState({ task: 'Cover tracks' })
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!draft[key]}
    onChange={e => set({ ...draft, passed: false, total: '', [key]: e.target.checked })} /> {label}</label>
  return <details className="trail-check">
    <summary><span>Cover tracks or clear foliage</span></summary>
    <p>Choose one task at a time. No retries. This does not change Explorer journey time.</p>
    <div className="gear-fields">
      <label>Route task<select value={draft.task}
        onChange={e => set({ task: e.target.value, foliage: 'Tall grass', total: '' })}>
        <option>Cover tracks</option><option>Clear foliage</option>
      </select></label>
      {draft.task === 'Cover tracks' ? <>
        {toggle('vehicle', 'Using a vehicle')}
        {!draft.vehicle && toggle('passed', 'GM confirmed success this mile')}
      </> : <>
        {toggle('blade', 'Light slashing weapon ready')}
        <label>Foliage<select value={draft.foliage} onChange={e => set({ ...draft, foliage: e.target.value, total: '' })}>
          {Object.entries(foliageDC).map(([name, dc]) => <option key={name} value={name}>{name} · DC {dc}</option>)}
        </select></label>
        {draft.blade && <label>Survival total this round<input type="number" value={draft.total}
          onChange={e => set({ ...draft, total: e.target.value })} /></label>}
      </>}
    </div>
    <p role="status">{trailCheck(character, activeArmor, draft)}</p>
    <small>Apocalypse PDF pp. 56–63</small>
  </details>
}
