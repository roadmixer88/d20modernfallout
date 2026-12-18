import React, { useState } from 'react'
import { convertedDrain, exposureAfterFeats, radiationDegrees } from '../../../../packages/rules/feat-actions.js'

export function RadiationExposure({ character }) {
  const [degree, setDegree] = useState('')
  const result = exposureAfterFeats(character, degree)
  return <label>Radiation exposure after cover and gear
    <select value={degree} onChange={event => setDegree(event.target.value)}>
      <option value="">Select degree…</option>
      {radiationDegrees.slice(1).map(name => <option key={name}>{name}</option>)}
    </select>
    {degree && <small>{result.degree} · {result.immune ? 'No save needed' : 'Fortitude DC ' + result.dc}</small>}
  </label>
}

export function ConvertDrain({ character, onSave }) {
  const [key, setKey] = useState('CON')
  const [amount, setAmount] = useState('')
  const draft = convertedDrain(character, key, Number(amount))
  return <details>
    <summary>Ultra Immune System · Convert permanent drain</summary>
    <label>Drained ability
      <select value={key} onChange={event => setKey(event.target.value)}>
        {character.abilities.map(row => <option key={row.key} value={row.key}>{row.name}</option>)}
      </select>
    </label>
    <label>Drain amount <input type="number" value={amount} min="1" step="1" onChange={event => setAmount(event.target.value)} /></label>
    <button type="button" disabled={!draft} onClick={() => { if (onSave(draft).ok) setAmount('') }}>Record temporary damage</button>
    <p>Edit the saved condition as you recover. Remove it when healed.</p>
  </details>
}

export function NervePinch({ dc, last, onRoll, onResolve }) {
  if (dc == null || !last?.attack || last.hit === false || !onRoll) return null
  return <details>
    <summary>Nerve Pinch · Forgo damage on a hit</summary>
    <p>Requires suitable anatomy. A damaging opportunity attack by the target interrupts the attempt. Otherwise the target rolls Fortitude DC {dc}.</p>
    <button type="button" onClick={() => { onRoll({ label: 'Nerve Pinch · Paralysis in rounds', dice: '1d4', modifier: 1,
      rows: [['Duration', 1]] }); onResolve() }}>Failed save · Roll paralysis</button>
    <button type="button" onClick={onResolve}>Saved or interrupted · No damage</button>
  </details>
}
