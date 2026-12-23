import { InlineRoll } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { balanceSurfaces, climbSurfaces, verticalCheck } from '../../../../packages/rules/vertical.js'
import { movementPlan } from '../../../../packages/rules/movement.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

export function Vertical({ skill, totals, character, activeArmor }) {
  const climb = skill.name === 'Climb'
  const [draft, set] = useState({ surface: 0, slope: true })
  const plan = movementPlan(character, activeArmor)
  const { blocked, modifier, dc, feet, total, outcome, coated, catchDC } = verticalCheck(climb, draft, totals.check.total, plan)
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!draft[key]}
    onChange={e => set({ ...draft, [key]: e.target.checked, die: '' })} /> {label}</label>
  return <details className="vertical-check">
    <summary><span>{skill.name} surface and movement</span></summary>
    <div className="gear-fields">
      <label>Surface<select name="surface" value={draft.surface} onChange={e => {
        const surface = Number(e.target.value)
        set({ surface, gravity: draft.gravity, slope: surface === 0 })
      }}>
        {(climb ? climbSurfaces : balanceSurfaces).map(([name], i) => <option key={name} value={i}>{name}</option>)}
      </select></label>
      <label>Gravity<select name="gravity" value={draft.gravity ?? 'normal'}
        onChange={e => set({ ...draft, gravity: e.target.value, die: '' })}>
        <option value="normal">Normal</option><option value="low">Low</option><option value="high">High</option>
        {climb && <option value="zero">Zero</option>}
      </select></label>
      {!blocked && <>
        {climb && <>
          <label>Bracing<select name="brace" value={draft.brace ?? 0} onChange={e => set({ ...draft, brace: e.target.value, die: '' })}>
            <option value="0">None</option><option value="-10">Opposite walls</option><option value="-5">Perpendicular walls</option>
          </select></label>
          {toggle('short', 'Under 10 feet')}
          {toggle('slope', 'Slope under 60° for catching a fall')}
          {toggle('secured', 'Secured against falling')}
          {toggle('missing', 'Missing gear without GM waiver (−4)')}
        </>}
        {(climb || draft.surface < 3) && toggle('slippery', 'Slippery (+5 DC)')}
        {!climb && draft.surface < 3 && toggle('angled', 'Angled (+5 DC)')}
        {coated ? toggle('crawl', 'Crawling (+5 circumstance)') : <>
          {toggle('damage', 'Recheck after damage')}
          {!draft.damage && toggle('fast', 'Accelerate (−5)')}
          {!draft.damage && climb && toggle('full', 'Full round instead of move action')}
        </>}
        {modifier != null && <div><InlineRoll expression="d20" purpose="unmodified check" onRoll={die => set({ ...draft, die })} />
          <label>Unmodified roll<input name="die" type="number" min="1" max="20"
          value={draft.die ?? ''} onChange={e => set({ ...draft, die: e.target.value })} /></label></div>}
      </>}
    </div>
    <p role="status">{blocked ?? <>DC {dc} · {modifier == null ? 'Confirm modifier' : 'Modifier ' + signedModifier(modifier)}
      {feet != null && ' · Up to ' + feet + ' ft on success'}
      {total != null && ' · Total ' + total}{outcome && ' · ' + outcome}</>}</p>
    {!blocked && <>
      <p>Preview includes the sheet’s armor adjustments. Confirm actions and load, including gravity changes. {climb || skill.ranks < 5 ? 'Flat-footed.' : 'Balancing alone does not make you flat-footed.'}
        {!coated && ' Check each movement action and again after damage.'}
        {modifier != null && !coated && ' Take 10 if eligible · ' + (10 + modifier) + '. No Take 20.'}</p>
      {climb ? <p>Catch a fall · DC {catchDC}. Pitons create DC 15 holds every 3 ft, one minute each. Haul up to twice maximum load by rope.</p>
        : !coated && <p>Charging requires a check at −5 for each speed multiple or fraction crossed. Confirm the route with the GM.</p>}
    </>}
    <small>Preview only · Core pp. 50–52 · Future pp. 82–83 · Future Tech pp. 15–18</small>
  </details>
}
