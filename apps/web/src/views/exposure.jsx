import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { featCount } from '../../../../packages/rules/passives.js'
import { advanceExposure, exposureCheck, freshExposure } from '../../../../packages/rules/exposure.js'

const modes = { smoke: 'Smoke', breath: 'Suffocation or drowning', vacuum: 'Vacuum', air: 'Thin or thick breathable air' }
const stages = ['', 'Suffocation begins.', 'Unconscious at 0 HP.', 'Dying at −1 HP.', 'Death.']

export function Exposure({ character, activeArmor }) {
  const [mode, choose] = useState('smoke')
  const [tracks, set] = useState({})
  const state = tracks[mode] ?? freshExposure
  const update = next => set({ ...tracks, [mode]: next })
  const step = passed => update(advanceExposure(mode, state, passed))
  const { dc, pressure, remaining, stage } = exposureCheck(mode, state, character, activeArmor)
  const air = mode === 'air'
  return <details className="exposure">
    <summary>Smoke, breath and atmosphere</summary>
    <p>Preview one unprotected exposure at a time. Confirm each result after rolling. Apply damage and conditions separately. Leaving Campaign clears these previews.</p>
    <div className="gear-fields"><label>Exposure
      <select value={mode} onChange={e => choose(e.target.value)}>
        {Object.entries(modes).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label></div>
    {air && <p>Check after each full hour. Repeated failures do not worsen fatigue. Use suffocation for unbreathable air.</p>}
    {mode === 'smoke' && <p>Heavy smoke gives 20% concealment. A success resets choking but the DC keeps increasing until exit.</p>}
    {mode === 'vacuum' && <p>Each successful breath check costs 1 Constitution. Failure or releasing breath starts suffocation. Check radiation and sunburn separately.</p>}
    <div role="status">
      {state.streak > 0 && <p>Choking rounds in a row · {state.streak}{state.streak % 2 === 0 && <DiceText> · Take 1d6 for this pair.</DiceText>}</p>}
      {state.fatigued && <p>Fatigued until one hour in normal air.</p>}
      {pressure && stage !== 4 && <p>Separate pressure check this round · Constitution DC 20. Failure stuns until pressure returns to normal. Failure by 5 or more causes unconsciousness.</p>}
      {!!dc && (mode === 'breath' || mode === 'vacuum') && featCount(character, 'Endurance') > 0 &&
        <p>Endurance +4 on the breath check only.</p>}
      {stage ? stages[stage] : <p>{air ? 'Hour' : 'Round'} {state.elapsed + 1} · {dc ? (air ? 'Fortitude' : 'Constitution') + ' DC ' + dc
        : remaining ? remaining + ' breath rounds left before checks' : 'Confirm Constitution manually.'}</p>}
    </div>
    {dc ? <>
      <button type="button" onClick={() => step(true)}>Check succeeded</button>
      <button type="button" onClick={() => step(false)}>Check failed</button>
    </> : (remaining || (stage > 0 && stage < 4)) ? <button type="button" onClick={() => step(true)}>Advance one round</button> : null}
    {mode === 'vacuum' && !stage && <button type="button" onClick={() => step(false)}>Release breath</button>}
    <button type="button" onClick={() => update(freshExposure)}>{air ? 'One hour in normal air' : mode === 'smoke' ? 'Leave smoke' : 'Reset preview'}</button>
    <p><small>Core pp. 214–215 · Future pp. 84–85</small></p>
  </details>
}
