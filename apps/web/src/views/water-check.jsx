import React, { useState } from 'react'
import { swimLoad } from '../../../../packages/rules/carrying.js'
import { breathCheck, swimResult, waterDC } from '../../../../packages/rules/water-check.js'
import { defensiveDodge, totalDefenseBonus } from '../../../../packages/rules/total-defense.js'

export function SwimCheck({ character, activeArmor }) {
  const { weight, unknown } = swimLoad(character)
  const [draft, set] = useState({ water: 'Calm', full: false, prior: 0, total: '' })
  const [air, track] = useState({ rounds: '0', extra: '0', checks: '0' })
  const count = (name, label) => <label>{label}<input name={name} type="number" min="0" value={air[name]}
    onChange={e => track({ ...air, [name]: e.target.value })} /></label>
  return <details className="swim-check">
    <summary><span>Water, fatigue and breath</span></summary>
    <p>Swim includes −1 per 5 lb of gear, including armor and weapons. Known weight {Number(weight.toFixed(3))} lb.
      {!!unknown && ' Missing weights. Adjust the final total for uncounted gear.'}</p>
    <div className="gear-fields">
      <label>Check<select value={draft.water} onChange={e => set({ ...draft, water: e.target.value, total: '' })}>
        {Object.entries(waterDC).map(([name, dc]) => <option key={name} value={name}>{name} · DC {dc}</option>)}
      </select></label>
      {draft.water === 'Hourly' ? <label>Prior hourly failures<select value={draft.prior}
        onChange={e => set({ ...draft, prior: Number(e.target.value) })}>
        {[0, 1, 2].map(n => <option key={n}>{n}</option>)}
      </select></label> : <label><input type="checkbox" checked={draft.full}
        onChange={e => set({ ...draft, full: e.target.checked })} /> Full round instead of move action</label>}
      <label>Final Swim total<input type="number" name="total" value={draft.total}
        onChange={e => set({ ...draft, total: e.target.value })} /></label>
    </div>
    <p role="status">{swimResult(character, activeArmor, draft)}</p>
    <p>Check once per round. Retry next round. Take 10 under normal conditions. No Take 20.
      Check fatigue each hour. Apply conditions separately.</p>
    <details><summary><span>Holding breath underwater</span></summary>
      <p>Count an extra round for each attack or full-round action while holding your breath.
        After breath runs out, check Constitution each round. Failure starts drowning.</p>
      <div className="gear-fields">
        {count('rounds', 'Rounds holding breath')}
        {count('extra', 'Of those, attack or full-round actions')}
        {count('checks', 'Successful checks after breath ran out')}
      </div>
      <p role="status">{breathCheck(character, activeArmor, air.rounds, air.extra, air.checks)}</p>
    </details>
    <small>Core PDF pp. 75, 81, 214 · Normal gravity. Confirm terrain and other movement limits.</small>
  </details>
}

export function TumbleCheck({ character }) {
  const [fall, choose] = useState(true)
  const [total, enter] = useState('')
  const success = Number(total) >= (fall ? 15 : 20)
  return <details className="tumble-check">
    <summary><span>Falls and threatened squares</span></summary>
    <div className="gear-fields">
      <label>Use<select value={fall ? 'fall' : 'move'} onChange={e => { choose(e.target.value === 'fall'); enter('') }}>
        <option value="fall">Fall · DC 15</option><option value="move">Move · DC 20</option>
      </select></label>
      <label>Final Tumble total<input type="number" value={total} onChange={e => enter(e.target.value)} /></label>
    </div>
    <p>{fall ? 'Reaction once per fall.' : 'Free action during a move. Travel up to 20 ft past or through opponents.'}
      {' '}Take 10 under normal conditions. No retries or Take 20.</p>
    <p role="status">{total === '' || !Number.isSafeInteger(Number(total)) ? 'Enter a whole check total.'
      : fall ? success ? 'Mark Tumble in the fall preview once to reduce the fall by 10 ft.' : 'Use the full fall distance.'
        : success ? 'Move without provoking from that movement.' : 'Move as planned and provoke normally.'}</p>
    <p>Fighting defensively +{defensiveDodge(character)} dodge · Total Defense +{totalDefenseBonus(character)} dodge</p>
    <small>Core PDF pp. 76, 78, 136–138</small>
  </details>
}
