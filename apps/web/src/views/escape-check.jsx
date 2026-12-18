import React, { useState } from 'react'
import { grappleResult } from '../../../../packages/rules/grapple.js'

const restraints = {
  Ropes: 'One minute. Use the binder’s Dexterity check +10 under CORE-06.',
  Net: 'DC 20 · Full round.',
  'Steel handcuffs': 'DC 35 · One minute.',
  'Zip-tie handcuffs': 'Escape Artist automatically fails.',
  'Tight space': 'DC 30 · At least one minute. Your head must fit. Long routes may require multiple checks.',
  'Grapple or pin': 'Attack action. Beat each opposing grapple check in Combat. Escaping a pin leaves you grappled.',
}

export function EscapeCheck() {
  const [task, choose] = useState('Ropes')
  const [binder, enter] = useState('')
  const opposed = task === 'Grapple or pin'
  const automatic = task === 'Zip-tie handcuffs'
  return <details className="escape-check">
    <summary><span>Restraints and escape time</span></summary>
    <label>Obstacle<select value={task} onChange={e => { choose(e.target.value); enter('') }}>
      {Object.keys(restraints).map(option => <option key={option}>{option}</option>)}
    </select></label>
    {task === 'Ropes' && <label>Binder’s Dexterity check<input type="number" value={binder}
      onChange={e => enter(e.target.value)} /></label>}
    <p role="status">{restraints[task]} {task === 'Ropes' && grappleResult('Ropes', null, null, null, binder === '' ? null : Number(binder))}</p>
    {!automatic && <p>Include armor penalties. {opposed ? 'Use Combat for the opposed check.' :
      'Take 10 under normal conditions. Without active opposition you can take 20 or retry if feasible, even against a recorded opposed roll.'}</p>}
    <small>Core pp. 61, 117–119, 153–155 · CORE-06</small>
  </details>
}
