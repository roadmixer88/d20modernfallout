// UI state only. The GM determines movement and the checks used.
import React, { useState } from 'react'
import { movementFatigue } from '../../../../packages/rules/movement.js'
import { combatSizes, maneuver } from '../../../../packages/rules/maneuvers.js'
import { featCount, hasMutation } from '../../../../packages/rules/passives.js'

export function Maneuvers({ character, species }) {
  const [draft, setDraft] = useState({ action: 'Bull rush', target: 'Medium' })
  const { fatigued } = movementFatigue(character)
  const actor = combatSizes.find(size => size.toLowerCase() === species?.size?.toLowerCase()) ?? 'Medium'
  const rush = draft.action === 'Bull rush'
  const overrun = draft.action === 'Overrun'
  const update = (key, value) => setDraft({ ...draft, [key]: value })
  const number = (key, label) => <label>{label}
    <input type="number" name={key} value={draft[key] ?? ''} onChange={e => update(key, e.target.value)} />
  </label>
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!draft[key]}
    onChange={e => update(key, e.target.checked)} /> {label}</label>
  return <details className="maneuvers">
    <summary>Bull rush, overrun and trip</summary>
    <div className="gear-fields">
      <label>Maneuver<select name="action" value={draft.action}
        onChange={e => setDraft({ action: e.target.value, target: draft.target })}>
        <option>Bull rush</option><option>Overrun</option><option>Trip</option>
      </select></label>
      <label>Target size<select name="target" value={draft.target} onChange={e => update('target', e.target.value)}>
        {combatSizes.map(size => <option key={size}>{size}</option>)}
      </select></label>
    </div>
    <p>Attacker size · {actor}. Confirm movement and opportunity attacks with the GM.</p>
    {overrun && <>
      <p>Attempt once during the action. A block requires a trip.</p>
      <div className="gear-fields">
        {number('distance', 'Straight approach (ft)')}
        <label>Defender response<select name="response" value={draft.response ?? ''} onChange={e => update('response', e.target.value)}>
          <option value="">Choose response</option><option>Avoid</option><option>Block</option>
        </select></label>
      </div>
    </>}
    {(!overrun || draft.response === 'Block') && <>
      {rush ? <>
        <p>Attack action during movement or part of a charge. {featCount(character, 'Improved Bull Rush')
          ? 'Improved Bull Rush prevents the defender’s opportunity attack.' : 'Entering the square can provoke.'}</p>
        {fatigued ? <p>Cannot charge while fatigued or exhausted.</p> : toggle('charge', 'Charging')}
        {toggle('follow', 'Follow the target')}
        {draft.follow && <div className="gear-fields">{number('remaining', 'Available extra follow distance (ft)')}</div>}
      </> : <>
        <p>Confirm a melee touch hit first. A trip weapon avoids unarmed provocation and can be dropped to prevent a counter-trip.</p>
        {!!featCount(character, 'Improved Trip') && <p>Improved Trip prevents unarmed provocation and grants an immediate melee attack on a successful melee trip.</p>}
        {!overrun && hasMutation(character, 'Trip Attack') && <p>Trip Attack replaces the touch check after a natural weapon hit once per round without provoking. Track use manually.</p>}
      </>}
      {toggle('stable', 'Exceptionally stable target')}
      <p>Enter opposed totals before size, stability and bull rush charge bonuses.</p>
      <div className="gear-fields">
        {number('attack', 'Attacker Strength check')}
        {number('defense', rush ? 'Defender Strength check' : 'Defender check (better Strength or Dexterity modifier)')}
      </div>
    </>}
    <p role="status">{maneuver(actor, fatigued ? { ...draft, charge: false } : draft)}</p>
    <small>Preview only. Apply movement and conditions at the table. Core pp. 85–86, 152–153.</small>
  </details>
}
