import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { canTrackUrban, urbanTracking } from '../../../../packages/rules/urban-tracking.js'
import { activationCheck } from '../ability-activation.js'
import { RollButton } from '../components/rolls.jsx'

export function UrbanTracking({ character, activeArmor, onRoll }) {
  const [draft, set] = useState({ population: '', group: '1', hours: '0', hidden: false, fast: false })
  if (!canTrackUrban(character)) return <details className="urban-tracking">
    <summary><span>Urban Tracking</span></summary>
    <p>Without Urban Tracking, use Gather Information to ask about an individual. Each check takes <DiceText>1d4+1</DiceText> hours
      and cannot reliably follow a trail. Future p. 16.</p>
  </details>
  function change({ target }) {
    set({ ...draft, [target.name]: target.type === 'checkbox' ? target.checked : target.value })
  }
  const plan = urbanTracking({ ...draft, population: Number(draft.population), group: Number(draft.group),
    hours: draft.hours === '' ? NaN : Number(draft.hours) })
  const check = plan && activationCheck(character, { skill: 'gather-information',
    bonus: plan.modifier, bonusLabel: 'Fast tracking' }, activeArmor)
  return <details className="urban-tracking">
    <summary><span>Urban Tracking</span></summary>
    <div className="ability-form">
      <p>Check Gather Information to pick up the trail, each hour of pursuit and whenever the trail gets harder to follow.
        After failure, question people for one hour before retrying. Future p. 16.</p>
      <label>Community population<input type="number" min="1" name="population" value={draft.population} onChange={change} /></label>
      <label>Creatures sought (−1 DC per three)<input type="number" min="1" name="group" value={draft.group} onChange={change} /></label>
      <label>Whole hours missing or sought (+1 DC per 24)<input type="number" min="0" name="hours" value={draft.hours} onChange={change} /></label>
      <label><input type="checkbox" name="hidden" checked={draft.hidden} onChange={change} /> Quarry lies low (+5 DC)</label>
      <label><input type="checkbox" name="fast" checked={draft.fast} onChange={change} /> Fast tracking (−5 on the check)</label>
      {plan ? <>
        <p role="status">DC {plan.dc} (base {plan.base}) · {plan.minutes} minutes per check. GM secretly rolls <DiceText>{plan.dice}</DiceText> for checks required.</p>
        {check ? <RollButton onRoll={onRoll} label={'Urban Tracking · Gather Information vs DC ' + plan.dc} {...check}>
          Roll Gather Information ({check.modifier >= 0 && '+'}{check.modifier})
        </RollButton> : <p>Record Gather Information first.</p>}
      </> : <p>Enter whole numbers. Population and group size must be positive. Hours cannot be negative.</p>}
    </div>
  </details>
}
