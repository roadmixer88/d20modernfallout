import React, { useState } from 'react'
import { soundSuppressor } from '../../../../packages/rules/sound-suppressor.js'

export function SoundSuppressor() {
  const [draft, set] = useState({ designation: '', approved: false, ranged: false, purchase: '', listen: '' })
  const result = soundSuppressor(draft)
  function update({ target }) {
    const value = target.type === 'checkbox' ? target.checked : target.value
    set({ ...draft, ...(['designation', 'ranged'].includes(target.name) && { approved: false }), [target.name]: value })
  }
  return <details className="sound-suppressor">
    <summary><span>PL 7 weapon sound suppressor</span></summary>
    <div className="gear-form">
      <p>PL 7 ranged weapons only. Calculate DCs here and settle acquisition separately. This calculator saves no changes.</p>
      <label>Prototype designation<input name="designation" value={draft.designation} onChange={update} /></label>
      <label><input type="checkbox" name="ranged" checked={draft.ranged} onChange={update} /> Ranged weapon</label>
      <label><input type="checkbox" name="approved" checked={draft.approved} onChange={update}
        disabled={!draft.ranged || !draft.designation.trim()} /> GM approved this named prototype</label>
      <label>Base purchase DC<input type="number" name="purchase" value={draft.purchase} onChange={update} /></label>
      <label>Base Listen DC for firing<input type="number" name="listen" value={draft.listen} onChange={update} /></label>
      {result && <p role="status">Purchase DC (+3) · {result.purchase ?? 'Enter a whole number'}<br />
        Listen DC for firing (+10) · {result.firing ?? 'Enter a whole number'}</p>}
      <small>Other sounds retain their usual DCs. Future p. 74 · FUTURE-40</small>
    </div>
  </details>
}
