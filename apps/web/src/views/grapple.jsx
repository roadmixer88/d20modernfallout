import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { grappleResult, grappleSize, grappleSizes } from '../../../../packages/rules/grapple.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

const number = value => /^-?\d+$/.test(value) ? Number(value) : NaN

export function Grapple({ character, species }) {
  const [mode, setMode] = useState('Grab and hold')
  const [size, setSize] = useState(species?.size === 'large' ? 5 : 4)
  const [target, setTarget] = useState(4)
  const [check, setCheck] = useState('')
  const [against, setAgainst] = useState('')
  const ropes = mode === 'Ropes'
  const escaping = mode.startsWith('Escape')
  function reset() {
    setCheck('')
    setAgainst('')
  }
  const sizes = (label, current, set) => <label>{label}
    <select value={current} onChange={event => { set(Number(event.target.value)); reset() }}>
      {grappleSizes.map((name, index) => <option key={name} value={index}>{name} ({signedModifier(grappleSize(index))})</option>)}
    </select>
  </label>
  return <details className="grapple-review">
    <summary>Grapple, pin and escape</summary>
    <div className="gear-fields">
      <label>Maneuver<select value={mode} onChange={event => { setMode(event.target.value); reset() }}>
        {['Grab and hold', 'Pin', 'Escape pin', 'Escape grapple', 'Ropes'].map(label => <option key={label}>{label}</option>)}
      </select></label>
      {!ropes && sizes(character.name + ' size', size, setSize)}
      {!ropes && !escaping && sizes('Opponent size', target, setTarget)}
    </div>
    {mode === 'Grab and hold' && <p>Damage from the target’s opportunity attack stops the attempt. Make a melee touch attack, then oppose the hold for free. Joining skips that opportunity and automatically grabs. Confirm creature exceptions and available space with the GM.</p>}
    {!ropes && <p>Grapple uses <DiceText>d20</DiceText> + base attack + Strength + grapple size instead of attack size. Use final totals without adding size again.</p>}
    {escaping && <p>Use Grapple or Escape Artist (once per round). Beat every opponent to escape. A pinned hero can only attempt escape.</p>}
    <div className="gear-fields">
      {!ropes && <label>Your final total<input type="number" value={check} onChange={event => setCheck(event.target.value)} /></label>}
      <label>{ropes ? 'Binder’s Dexterity check' : escaping ? 'Opposing totals, comma separated' : 'Opposing grapple total'}
        <input type={escaping ? 'text' : 'number'} value={against} onChange={event => setAgainst(event.target.value)} />
      </label>
    </div>
    <p role="status">{grappleResult(mode, size, target, number(check), ropes ? number(against) : against.split(',').map(n => number(n.trim())))}</p>
    {!ropes && <p>While held, you cannot move. Grapplers threaten no squares and lose Dexterity to Defense against outsiders. You may damage, pin, escape, break another’s pin or draw a light weapon. Attack with it only when neither pinned nor pinning.</p>}
    <small>Preview only. Track holds and Defense separately. Core pp. 61, 153–155 · CORE-06</small>
  </details>
}
