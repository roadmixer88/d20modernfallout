import React, { useState } from 'react'
import { creatureSizes, sizePreview } from '../../../../packages/rules/size-review.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

function Creature({ label, initial = 'Medium-size' }) {
  const [size, choose] = useState(initial)
  const [base, enter] = useState('')
  const { modifier, total } = sizePreview(size, base)
  return <>
    <div className="gear-fields">
      <label>{label} size<select value={size} onChange={e => choose(e.target.value)}>
        {creatureSizes.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>{label} before size<input type="number" value={base} onChange={e => enter(e.target.value)} /></label>
    </div>
    <p role="status">{label} modifier {signedModifier(modifier)}{total != null ? ' · Total ' + total : base && ' · Enter a whole number'}</p>
  </>
}

export function SizeReview({ character, species }) {
  const size = creatureSizes.find(name => name.toLowerCase() === species?.size?.toLowerCase())
  return <details className="size-review">
    <summary>Creature size modifiers</summary>
    <p>Preview only. Choose the attacker’s size for Attack and the defender’s size for Defense. {character.name}’s sheet already includes recorded size. Enter totals before size only.
      Use separate object Defense and grapple rules for those checks.</p>
    <Creature label="Attack" initial={size} />
    <Creature label="Defense" />
    <small>Core pp. 129–130 · Table 5-1</small>
  </details>
}
