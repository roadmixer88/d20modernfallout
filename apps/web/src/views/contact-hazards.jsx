import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { acids, shocks, canPredictRain, contactPreview } from '../../../../packages/rules/contact-hazards.js'

export function ContactHazards({ character }) {
  const [draft, set] = useState({ hazard: 'Acid', level: 0 })
  const { hazard, level, save, insulated } = draft
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!draft[key]}
    onChange={e => set({ ...draft, [key]: e.target.checked })} /> {label}</label>
  const number = (key, label) => <label>{label}<input type="number" name={key} value={draft[key] ?? ''}
    onChange={e => set({ ...draft, [key]: e.target.value })} /></label>
  return <details className="contact-hazards">
    <summary>Acid, electricity and acid rain</summary>
    <div className="gear-fields">
      <label>Hazard<select name="hazard" value={hazard} onChange={e => set({ hazard: e.target.value, level: 0 })}>
        {['Acid', 'Electricity', 'Acid rain'].map(name => <option key={name}>{name}</option>)}
      </select></label>
      {hazard !== 'Acid rain' && <label>{hazard === 'Acid' ? 'Strength' : 'Voltage'}
        <select name="level" value={level} onChange={e => set({ hazard, level: Number(e.target.value) })}>
          {(hazard === 'Acid' ? acids : shocks.map(([name]) => name)).map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select></label>}
      {hazard === 'Acid' && toggle('immersion', 'Total immersion instead of splash')}
      {hazard === 'Electricity' && <>
        {toggle('insulated', 'Insulated or ungrounded')}
        <label>Fortitude save<select name="save" value={save ?? ''} onChange={e => set({ ...draft, save: e.target.value })}>
          <option value="">Pending</option><option value="pass">Passed</option><option value="fail">Failed</option>
        </select></label>
        {save && !(save === 'pass' && insulated) && number('roll', 'Rolled damage before save')}
      </>}
      {hazard === 'Acid rain' && <>
        {canPredictRain(character) && number('spot', 'Spot total (DC 10)')}
        {toggle('covered', 'Ordinary rain cover')}
        {toggle('later', 'Second or later round of exposure')}
      </>}
    </div>
    <p role="status"><DiceText>{contactPreview(character, draft)}</DiceText></p>
    {hazard === 'Acid' && <p>Within 5 ft of a large body of most acids, check fumes separately. Fortitude DC 15 to avoid 1 CON damage. Repeat after one minute to avoid <DiceText>1d4</DiceText> CON damage.</p>}
    {hazard === 'Acid rain' && <p>Rain lasts <DiceText>3d6</DiceText> minutes. Check exposure each round.</p>}
    <small>Preview only. Apply damage separately. Core p. 216 · Apocalypse pp. 39–55</small>
  </details>
}
