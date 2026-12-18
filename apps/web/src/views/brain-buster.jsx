import React, { useState } from 'react'
import { brainBuster } from '../../../../packages/rules/paired-attacks.js'

export function BrainBuster({ onAdd }) {
  const [damage, choose] = useState('1d6')
  const [notice, report] = useState('')
  function add() {
    const result = onAdd({ customEquipment: { ...brainBuster, damage,
      special: 'Double weapon · Choose the same item in both hands in Full attack. Apocalypse p. 25 · 4 TU' } })
    report(result.message || (result.ok ? 'Brain buster added. Equip it and choose it in both hands in Full attack.' : 'Could not add weapon.'))
  }
  return <details className="brain-buster">
    <summary><span>Brain buster · double weapon</span></summary>
    <div className="gear-fields">
      <label>Primary end<select value={damage} onChange={e => choose(e.target.value)}>
        <option value="1d6">1d6 primary · 1d8 off hand</option>
        <option value="1d8">1d8 primary · 1d6 off hand</option>
      </select></label>
      <button type="button" onClick={add}>Record acquired Brain buster (8 lb · 4 TU)</button>
    </div>
    <p role="status">{notice}</p>
  </details>
}
