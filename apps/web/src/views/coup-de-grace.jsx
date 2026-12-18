import React, { useState } from 'react'
import { coupPreview } from '../../../../packages/rules/coup-de-grace.js'

export function CoupDeGrace({ character }) {
  const [fields, set] = useState({})
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!fields[key]}
    onChange={event => set({ helpless: fields.helpless, immune: fields.immune, ranged: fields.ranged,
      adjacent: key !== 'ranged' && fields.adjacent, [key]: event.target.checked })} /> {label}</label>
  const { blocked, dc, passed } = coupPreview(character, fields)
  return <details className="coup-de-grace">
    <summary>Coup de grace</summary>
    <p>Full-round action. Provokes attacks of opportunity. Confirm reach and available actions with the GM.</p>
    {toggle('helpless', 'Helpless target')}
    {toggle('immune', 'Immune to critical hits')}
    {toggle('ranged', 'Ranged attack')}
    {fields.ranged && toggle('adjacent', 'Adjacent target')}
    {!blocked && <>
      <p>Automatic critical hit. Resolve damage first.</p>
      {toggle('survived', 'Target survived the damage')}
      {fields.survived && <div className="gear-fields">
        <label>Damage dealt<input name="damage" type="number" min="0" value={fields.damage ?? ''}
          onChange={e => set({ ...fields, damage: e.target.value === '' ? undefined : e.target.valueAsNumber, total: undefined, natural: '' })} /></label>
        {dc && <>
          <label>Fortitude roll<select name="natural" value={fields.natural ?? ''}
            onChange={e => set({ ...fields, natural: e.target.value, total: undefined })}>
            <option value="">Use total</option><option value="1">Natural 1</option><option value="20">Natural 20</option>
          </select></label>
          {!fields.natural && <label>Final Fortitude total<input name="total" type="number" value={fields.total ?? ''}
            onChange={e => set({ ...fields, total: e.target.value === '' ? undefined : e.target.valueAsNumber })} /></label>}
        </>}
      </div>}
    </>}
    <p role="status">{blocked ?? (dc ? 'Fortitude DC ' + dc + (passed == null ? ' · Failure causes death.' :
      passed ? ' · Survives.' : ' · Target dies.') : 'Only surviving targets save.')}</p>
    <small>Preview only. Record effects separately. Core p. 147.</small>
  </details>
}
