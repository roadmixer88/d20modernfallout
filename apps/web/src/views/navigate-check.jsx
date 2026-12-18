import React, { useState } from 'react'
import { navigatePreview, trips } from '../../../../packages/rules/navigate-check.js'

const initial = { mode: 'Overland', duration: 0, total: '', recovery: '', failures: '0' }

export function NavigateCheck({ character }) {
  const [draft, set] = useState(initial)
  const { mode, duration, route, sensors, total } = draft
  const trip = mode === 'Overland' || (mode === 'Starship' && !route && sensors)
  const home = mode === 'Overland' && character.background === 'Tribal'
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!draft[key]}
    onChange={e => set({ ...draft, [key]: e.target.checked, total: '', recovery: '', failures: '0' })} /> {label}</label>
  return <details className="navigate-check">
    <summary><span>Navigation and recovery</span></summary>
    <div className="gear-fields">
      <label>Task<select name="mode" value={mode} onChange={e => set({ ...initial, mode: e.target.value })}>
        {['Overland', 'Starship', 'Branch', 'Position'].map(name => <option key={name}>{name}</option>)}
      </select></label>
      {home && toggle('home', 'Within Tribal home territory')}
      {mode === 'Starship' && <>
        {toggle('route', 'Established route or gate calibrated to destination')}
        {!route && toggle('sensors', 'Working Class II or better sensors')}
      </>}
      {trip && <>
        <label>Normal travel time<select name="duration" value={duration}
          onChange={e => set({ ...draft, duration: Number(e.target.value), total: '', recovery: '', failures: '0' })}>
          {trips.map(([label], i) => <option key={label} value={i}>{label}</option>)}
        </select></label>
        <label>Final Navigate total<input name="total" type="number" value={total}
          onChange={e => set({ ...draft, total: e.target.value, recovery: '', failures: '0' })} /></label>
        {total && Number.isSafeInteger(Number(total)) && trips[duration][1] - Number(total) > 5 && !(home && draft.home) && <>
          <label>Prior failed recoveries<input name="failures" type="number" min="0" value={draft.failures}
            onChange={e => set({ ...draft, failures: e.target.value })} /></label>
          <label>Current recovery total<input name="recovery" type="number" value={draft.recovery}
            onChange={e => set({ ...draft, recovery: e.target.value })} /></label>
        </>}
      </>}
    </div>
    <p role="status">{navigatePreview(character, draft)}</p>
    <p>Full round per check. Take 10 under normal conditions. Take 20 only for position.
      Confirm directions and situational bonuses. Record time, food, water and fuel separately.</p>
    <small>Core PDF p. 69 · Fallout pp. 13–14 · Future pp. 9–16</small>
  </details>
}
