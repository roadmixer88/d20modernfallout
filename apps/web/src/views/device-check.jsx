import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { deviceCheck, deviceTasks, qualities } from '../../../../packages/rules/device-check.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'

const defaults = { task: 'lock', quality: 0, tools: 'missing' }

export function DeviceCheck({ skill, totals }) {
  const [draft, set] = useState(defaults)
  const { task, quality, tools } = draft
  const lock = task === 'lock' || task === 'vehicle'
  const graded = lock || task === 'security'
  const kit = task === 'lock' ? 'Lockpick set' : task === 'vehicle' ? 'Car opening kit'
    : task === 'security' ? 'Electrical tool kit' : 'Appropriate tools confirmed'
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!draft[key]}
    onChange={e => set({ ...draft, [key]: e.target.checked })} /> {label}</label>
  const trained = skill.ranks >= 1 || skill.untrainedUse === 'Jack of All Trades'
  const result = deviceCheck(draft, totals, trained)
  return <details className="device-check">
    <summary><span>Task DC, tools and time</span></summary>
    <div className="gear-fields">
      <label>Task<select name="task" value={task} onChange={e => set({ ...defaults, task: e.target.value })}>
        {Object.entries(deviceTasks).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      {graded && <label>Quality<select name="quality" value={quality} onChange={e => set({ ...draft, quality: Number(e.target.value) })}>
        {qualities.map((label, i) => <option key={label} value={i}>{label}</option>)}
      </select></label>}
      {task !== 'ties' && <label>Tools<select name="tools" value={tools} onChange={e => set({ ...draft, tools: e.target.value })}>
        <option value="missing">Missing (−4)</option>
        <option value="kit">{kit}</option>
        {task === 'lock' && <option value="release">Lock release gun only</option>}
      </select></label>}
    </div>
    {task === 'security' && <>
      {toggle('reached', 'Device accessible')}
      {toggle('conceal', 'Conceal tampering (+10 DC)')}
    </>}
    {['robot', 'external'].includes(task) && <>
      {toggle('pinned', 'Robot or wearer pinned')}
      <p>Repair can restore the target. Only external attachments qualify.</p>
    </>}
    {task === 'steel' && <p>Without a key, Escape Artist DC 35 is an alternative. Check fit and anatomy.</p>}
    {tools === 'release' && quality >= 2 && <p>Release gun does not cover this quality. Choose the proper kit or apply the missing-tool penalty.</p>}
    {result.dc && <>
      {(graded || task === 'steel') && !draft.conceal && toggle('complex', 'Complex device')}
      {totals.precision && trained && toggle('dex', 'GM approved manual precision (DEX)')}
    </>}
    <p aria-live="polite">{result.message ?? <>DC {result.dc} · {result.time} · {result.modifier == null
      ? !trained ? 'Trained only' : 'Confirm modifier with the GM'
      : 'GM modifier ' + signedModifier(result.modifier) + (result.penalty ? ' including −4 for tools' : '')}</>}</p>
    {result.modifier != null && <p>Take 10 · {10 + result.modifier}
      {result.take20 ? ' · Take 20 · ' + (20 + result.modifier) : ' · No Take 20'} under normal conditions. Time shown is for one attempt.</p>}
    {['trap', 'sabotage'].includes(task) && <p>Miss by 1–4 and retry only if aware. Miss by 5 or more and
      <DiceText>{task === 'trap' ? ' the trap triggers.' : ' the device still works despite apparent success. Delayed failure usually takes 1d4 rounds or minutes.'}</DiceText></p>}
    <small>Give the modifier to the GM for a secret check. This preview does not change rolls above. Confirm tools and complexity. Core pp. 59–60, 117–119 · Future p. 11.</small>
  </details>
}
