import React, { useState } from 'react'
import { observe, sensors, lighting, camouflage, lightSources, remainingLight } from '../../../../packages/rules/senses.js'

export function Senses({ character }) {
  const [fields, set] = useState({ source: 'Flashlight', minutes: '0', sense: 'Normal', light: 'Clear', wind: 'Still', other: '0', armor: 'None' })
  const change = (key, value) => set({ ...fields, located: false,
    ...(key === 'sense' && { range: '', wind: 'Still' }),
    ...(key === 'armor' && { sealed: false }), [key]: value })
  const select = (key, label, options) => <label>{label}
    <select name={key} value={fields[key]} onChange={e => change(key, e.target.value)}>
      {options.map(value => <option key={value}>{value}</option>)}
    </select>
  </label>
  const input = (key, label) => <label>{label}
    <input name={key} type="number" value={fields[key] ?? ''} onChange={e => change(key, e.target.value)} />
  </label>
  const toggle = (key, label) => <label><input name={key} type="checkbox" checked={!!fields[key]}
    onChange={e => change(key, e.target.checked)} /> {label}</label>
  const view = observe(fields)
  const [feet, hours] = lightSources[fields.source]
  const minutes = remainingLight(fields.source, fields.minutes)
  return <details className="senses">
    <summary>Visibility and detection</summary>
    <p>Observer · {character.name}. Preview one target at a time. Confirm granted senses and equipment with the GM.
      Set actual lighting separately after checking the source and direction.</p>
    <div className="gear-fields">
      {select('source', 'Light source', Object.keys(lightSources))}
      {input('minutes', 'Minutes used')}
    </div>
    <p role="status">{fields.source === 'Flashlight'
      ? 'A standard flashlight projects 30 ft, 5 ft high and 15 ft wide at the end. Battery life is 6 hours.'
      : feet + ' ft · ' + hours + ' hours.'} {minutes == null ? 'Enter whole minutes.' :
        minutes ? minutes + (minutes === 1 ? ' minute' : ' minutes') + ' remaining.' : 'Light exhausted.'}</p>
    <div className="gear-fields">
      {select('sense', 'Active sense or sensor', sensors)}
      {select('light', 'Ordinary lighting', lighting)}
      {input('distance', 'Target distance (ft)')}
      {['Darkvision', 'Blindsight'].includes(fields.sense) && input('range', 'Granted range (ft)')}
      {view.scent && select('wind', 'Odor source', ['Still', 'Upwind', 'Downwind'])}
      {select('other', 'Other applicable miss chance (%)', [0, 10, 20, 30, 40, 50])}
    </div>
    {view.robot && <p>Darkvision 180 ft · Initiative +3 · {fields.sense === 'Nerve Web'
      ? 'Taste and +4 on sensor skills' : '+2 on sensor skills'}. Apply only to listed skills.</p>}
    {view.scent && <p>Ordinary scent range {view.smell} ft. A move or attack action gives direction. Confirm strong odors separately.</p>}
    {toggle('located', 'Location otherwise known')}
    <p role="status">{view.dark && 'Darkvision in range. '}{view.blind && 'Blindsight in range. '}
      {view.detected && (view.pinpoint ? 'Pinpointed by scent. ' : 'Presence detected by scent. ')}
      {view.guess && 'Guess the location first. '}Miss chance {view.chance}%.</p>
    <p>Enter whole feet for range checks. Without a confirmed range, use ordinary sight.
      Resolve any remaining concealment under Cover and concealment. Physical cover is separate.</p>
    <div className="gear-fields">
      {input('listen', 'Base Listen DC')}
      {select('armor', 'Chameleonic Surface on target', Object.keys(camouflage))}
    </div>
    {toggle('quiet', 'Operating noise of equipment with Sound Suppressor')}
    {fields.armor !== 'None' && toggle('sealed', 'Environmentally sealed')}
    <p role="status">Listen DC {view.dc ?? '—'} · Hide +{view.hide}</p>
    <small>Nearby sounds use normal DCs. Neither gadget is activated or purchased here. Core pp. 146–147, 214, 227–229 · Future pp. 75–77, 186</small>
  </details>
}
