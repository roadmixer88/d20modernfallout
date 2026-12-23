import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { detectionPreview, sounds, searches } from '../../../../packages/rules/detection-check.js'

export function DetectionCheck({ skill, totals }) {
  const listen = skill.name === 'Listen'
  const [draft, update] = useState({ distance: '0', task: 0, barrier: '0' })
  const set = (key, value) => update({ ...draft, [key]: value })
  return <details className="detection-check">
    <summary><span>{listen ? 'Sound and listener conditions' : 'Search area and difficulty'}</span></summary>
    <div className="gear-fields">
      <label>{listen ? 'Sound' : 'Task'}<select name="task" value={draft.task} onChange={e => set('task', Number(e.target.value))}>
        {(listen ? sounds : searches).map(([name], index) => <option key={name} value={index}>{name}</option>)}
      </select></label>
      <label>Distance (ft)<input type="number" name="distance" min="0" value={draft.distance} onChange={e => set('distance', e.target.value)} /></label>
      {listen && <>
        <label>Barrier<select name="barrier" value={draft.barrier} onChange={e => set('barrier', e.target.value)}>
          <option value="0">None</option><option value="5">Door (+5 DC)</option><option value="15">Solid wall (+15 DC)</option>
        </select></label>
        <label><input name="distracted" type="checkbox" checked={!!draft.distracted} onChange={e => set('distracted', e.target.checked)} /> Distracted (−5)</label>
        <label><input name="asleep" type="checkbox" checked={!!draft.asleep} onChange={e => set('asleep', e.target.checked)} /> Asleep (−10)</label>
      </>}
    </div>
    <p role="status">{detectionPreview(listen, totals.check.total, draft)}</p>
    <p><DiceText>{listen ? 'Reaction for a new opportunity. Deliberate checks and retries use a move action. Take 20 takes one minute. The GM can roll secretly and share one d20 among listeners. Apply −1 per 10 ft.'
      : 'One full round per 5-foot square or cube. Individual footprints can be found. Tracking direction or following a trail requires separate adjudication.'}</DiceText></p>
    <small>Preview only. Confirm Take 10 or 20 with the GM. Rolls above use the original modifier. Core PDF pp. 68–69, 73.</small>
  </details>
}
