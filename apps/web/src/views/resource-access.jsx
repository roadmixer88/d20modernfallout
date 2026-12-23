import { InlineRoll } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { facilities } from '../../../../packages/compendium/resource-access.js'
import { resourceCheck } from '../../../../packages/rules/resource-access.js'

export function ResourceAccess({ character }) {
  const [index, select] = useState(0)
  const [personnel, assign] = useState(false)
  const [input, enter] = useState('')
  const { modifier, time, total } = resourceCheck(facilities[index], personnel, input)
  return <details className="resource-access">
    <summary><span>Facility access</span></summary>
    <p>Confirm access and the applicable skill with the GM. Choose who performs the check.</p>
    <div className="gear-fields">
      <label>Facility<select value={index} onChange={e => { select(Number(e.target.value)); enter('') }}>
        {facilities.map(({ name }, i) => <option key={name} value={i}>{name}</option>)}
      </select></label>
      <label>Performer<select value={personnel ? 'staff' : 'hero'} onChange={e => {
        assign(e.target.value === 'staff')
        enter('')
      }}>
        <option value="hero">{character.name} using equipment</option>
        <option value="staff">Facility personnel</option>
      </select></label>
      <div>
        {personnel && <InlineRoll expression="d20" purpose="personnel" onRoll={enter} />}
        <label>{personnel ? 'Personnel roll (1–20)' : 'Hero check total before facility bonus'}
        <input type="number" value={input} min={personnel ? 1 : undefined} max={personnel ? 20 : undefined}
          onChange={e => enter(e.target.value)} />
        </label>
      </div>
    </div>
    <p role="status">{personnel ? 'Personnel modifier' : 'Hero bonus'} +{modifier} · Time · {time}
      {total != null ? ' · Total ' + total : input && ' · Check the entered roll.'}</p>
    <small>Use the skill’s own duration for “As skill”. Track elapsed time separately. Core p. 214.</small>
  </details>
}
