import { InlineRoll } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { collision, concussion } from '../../../../packages/rules/concussion.js'

function Impact({ push, values: { feet, gravity, tumble, roll }, change }) {
  const result = collision(Number(feet), push, gravity, tumble, Number(roll))
  return <>
    <label>Actual distance traveled to a solid surface (ft, leave blank if none)
      <input type="number" min="0" max={push} step="any" name="distance" value={feet}
        onChange={e => change({ feet: e.target.value })} /></label>
    {feet !== '' && (!result ? <p>Enter a distance from 0 to {push} ft.</p> : <>
      <label>Gravity<select name="gravity" value={gravity} onChange={e => change({ gravity: e.target.value })}>
        <option>Low</option><option>Normal</option><option>High</option>
      </select></label>
      <label><input type="checkbox" name="tumble" checked={tumble} onChange={e => change({ tumble: e.target.checked })} />
        Trained Tumble DC 15 succeeded (−10 ft)</label>
      {!result.count ? <p>No falling damage.</p> : <>
        <InlineRoll expression={result.dice} purpose="collision" onRoll={roll => change({ roll })} />
        <label>Collision roll<input type="number" name="roll" min={result.count} max={result.max}
          value={roll} onChange={e => change({ roll: e.target.value })} /></label>
        <p role="status">Reflex DC {result.reflex} for half{roll !== '' && (result.half == null
          ? ' · Enter a roll from ' + result.count + ' to ' + result.max
          : ' · ' + roll + ' on failure, ' + result.half + ' on success')}</p>
      </>}
    </>)}
  </>
}

const emptyImpact = { feet: '', gravity: 'Normal', tumble: false, roll: '' }

export function Concussion({ total, entry, drafts }) {
  const [values, setValues] = useState(() => {
    // Resolving a turn replaces the history entry but preserves the underlying roll.
    const draft = drafts?.get(entry.roll)
    return draft?.total === total ? draft.values : { damage: String(total), ...emptyImpact }
  })
  function change(fields) {
    const next = { ...values, roll: '', ...fields }
    setValues(next)
    drafts?.set(entry.roll, { total, values: next })
  }
  const { damage } = values
  const hit = damage !== '' && concussion(Number(damage))
  return <div className="concussion ability-form">
    <label>Concussion damage dealt after reductions<input type="number" min="0" name="dealt" value={damage}
      onChange={e => change({ damage: e.target.value, ...emptyImpact })} /></label>
    {hit ? <>
      <p role="status">Push {hit.push} ft directly away · Fortitude DC {hit.fortitude} or fall prone</p>
      {hit.push > 0 && <Impact values={values} change={change} push={hit.push} />}
    </> : <p>Enter whole damage of 0 or more.</p>}
    <small>Resolve target effects at the table. Future pp. 73–74, 82–83 · Core p. 215</small>
  </div>
}
