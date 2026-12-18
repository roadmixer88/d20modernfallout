import React, { useState } from 'react'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { skillTotals } from '../skill-totals.js'
import { movementPlan } from '../../../../packages/rules/movement.js'
import { jumpPreview, reachFeet } from '../../../../packages/rules/jump-check.js'

export function JumpCheck({ skill, character, activeArmor, totals, armorRules }) {
  const initialSize = character.size ?? (['Super Mutant', 'Deathclaw'].includes(character.species) ? 'Large' : 'Medium-size')
  const [draft, update] = useState({ task: 'Long', feet: '5', size: Object.keys(reachFeet).find(name => name.toLowerCase() === initialSize.toLowerCase()) ?? 'Medium-size', check: '' })
  const { task, size, feet, running, longBody, check } = draft
  const set = (key, value) => update({ ...draft, [key]: value, check: key === 'check' ? value : '' })
  const plan = movementPlan(character, activeArmor, false, 0)
  const withRun = skillTotals(character, skill, activeArmor, armorRules, [{ source: 'Run', type: 'competence', amount: 2 }])
  const normal = checkModifier(totals.check.total)
  const improved = checkModifier(withRun.check.total)
  const runBonus = normal == null || improved == null ? null : improved - normal
  const speed = draft.speed ?? plan.speed ?? ''
  return <details className="jump-check">
    <summary><span>Jump distance and landing</span></summary>
    <p>Confirm movement and gravity with the GM. Adjust speed and the supplied check once for low gravity (+5 ft, +10) or high gravity (−5 ft, −10). No Jump in zero gravity. Speed adjustments count full 10 ft intervals. Movement can continue next turn.</p>
    <div className="gear-fields">
      <label>Jump<select value={task} onChange={e => set('task', e.target.value)}>
        {['Long', 'High', 'Hop', 'Down'].map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>Speed after adjustments (ft)<input type="number" name="speed" value={speed} onChange={e => set('speed', e.target.value)} /></label>
      {task !== 'Hop' && <label>{task === 'High' ? 'Height above reach' : 'Distance'} (ft)
        <input type="number" name="feet" value={feet} onChange={e => set('feet', e.target.value)} /></label>}
      {task === 'High' && <>
        <label>Confirm size<select name="size" value={size} onChange={e => set('size', e.target.value)}>
          {Object.keys(reachFeet).map(name => <option key={name}>{name}</option>)}
        </select></label>
        <label><input type="checkbox" name="longBody" checked={!!longBody} onChange={e => set('longBody', e.target.checked)} /> Long body</label>
      </>}
      {['Long', 'High'].includes(task) && <label><input name="running" type="checkbox" checked={!!running}
        onChange={e => set('running', e.target.checked)} /> Straight 20 ft running start</label>}
      <label>Jump total before speed and Run<input name="check" type="number" value={check} onChange={e => set('check', e.target.value)} /></label>
    </div>
    <p role="status">{plan.load?.overloaded ? 'Overloaded. Shed weight first.' :
      jumpPreview(character, skill.ranks >= 1, { ...draft, runBonus, speed: Number(speed), feet: Number(feet) })}</p>
    <p>Hop onto a waist-high object. Down means an intentional drop. Include armor penalties and confirmed Tumble synergy once.
      Take 10 under normal conditions. Take 20 only without danger on failure.</p>
    <small>Core pp. 66–67, 87 · CORE-08, CORE-14 · Future pp. 82–83</small>
  </details>
}
