import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { fireResult, resourceCheck } from '../../../../packages/rules/survival.js'

export function Survival({ character, activeArmor }) {
  const [fire, setFire] = useState({ burning: false })
  const [checks, setChecks] = useState(['0', '0'])
  const resolve = event => setFire(fireResult(fire.burning, event))
  return <details className="survival-preview">
    <summary>Fire, starvation and thirst</summary>
    <p>Game previews only. Record HP, conditions and elapsed time separately. Leaving Campaign resets these previews.</p>
    <h4>Catching on fire</h4>
    <p role="status"><DiceText>{fire.message}</DiceText> {fire.burning
      ? 'Burning. Next round, Reflex DC 15 to extinguish. Rolling or smothering permits another save at +4.'
      : 'On exposure, Reflex DC 15 to avoid ignition.'}</p>
    <button type="button" onClick={() => resolve('pass')}>Reflex succeeded</button>
    <button type="button" onClick={() => resolve('fail')}>Reflex failed</button>
    {fire.burning && <button type="button" onClick={() => resolve('water')}>Extinguish with water</button>}
    {['Thirst', 'Starvation'].map((label, i) => {
      const { grace, dc, endurance } = resourceCheck(character, activeArmor, i === 1, Number(checks[i] || NaN))
      return <div key={label}>
        <h4>{label}</h4>
        <p>{grace == null ? 'Confirm Constitution with the GM.' : i
          ? 'After ' + grace + ' days without food, check daily.'
          : 'After ' + grace + ' hours without water, check hourly.'}</p>
        <div className="gear-fields"><label>Prior {label.toLowerCase()} checks
          <input type="number" min="0" value={checks[i]} onChange={e =>
            setChecks(checks.map((value, j) => i === j ? e.target.value : value))} />
        </label></div>
        <p role="status">{dc == null ? 'Enter a nonnegative whole count.' :
          'Next Constitution DC ' + dc + (endurance ? ' (Endurance +4)' : '')}</p>
      </div>
    })}
    <p>Apply +4 for Barren Planetary Adaptation if granted. Confirm other exemptions with the GM.
      Each failed check deals <DiceText>1d6</DiceText> HP damage. Recovery requires the missing food or water.</p>
    <small>Core pp. 83, 214 and Future pp. 9-16</small>
  </details>
}
