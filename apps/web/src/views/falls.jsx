import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { fall, objects } from '../../../../packages/rules/falls.js'

export function Falls({ character }) {
  const large = ['Super Mutant', 'Deathclaw'].includes(character.species)
  const [feet, distance] = useState('')
  const [gravity, gravityChange] = useState('Normal')
  const [tumble, tumbled] = useState(false)
  const [object, dropped] = useState('')
  const [target, size] = useState(large ? 5 : 4)
  const [margin, miss] = useState('')
  const result = fall({ feet: Number(feet), gravity, tumble, target,
    object: object === '' ? null : Number(object), failedBy: Number(margin) })
  const options = objects.map(([label], index) => <option key={label} value={index}>{label}</option>)
  return <details className="falls">
    <summary>Falls and falling objects</summary>
    <div className="gear-fields">
      <label>Fall distance (ft)<input type="number" min="0" step="any" value={feet}
        onChange={e => { distance(e.target.value); miss('') }} /></label>
      <label>What fell?<select value={object} onChange={e => { dropped(e.target.value); miss('') }}>
        <option value="">Creature</option>{options}
      </select></label>
      {object === '' ? <>
        <label>Gravity<select value={gravity} onChange={e => gravityChange(e.target.value)}>
          <option>Low</option><option>Normal</option><option>High</option>
        </select></label>
        <label><input type="checkbox" checked={tumble} onChange={e => tumbled(e.target.checked)} /> Passed Tumble DC 15</label>
      </> : <>
        <label>Target size<select value={target} onChange={e => { size(Number(e.target.value)); miss('') }}>{options}</select></label>
        {Number(object) - target >= 3 && <label>Reflex failure margin<input type="number" min="0" value={margin}
          onChange={e => miss(e.target.value)} /></label>}
      </>}
    </div>
    <p role="status"><DiceText>{!result ? 'Enter a positive fall distance.' : result.count === 0 || result.dice === '0'
      ? 'No damage.' : result.dice + ' damage · Reflex DC ' + result.reflex + ' for half.'}</DiceText>
      {result?.pinned && ' Pinned, not helpless. Strength DC ' + result.strength + ' or Escape Artist DC 20 to escape.'}</p>
    <small>Preview only. Confirm size and escape DC with the GM. Apply damage and conditions separately. Core p. 215 · Future pp. 82–83.</small>
  </details>
}
