import React, { useState } from 'react'
import { disarm, sizes } from '../../../../packages/rules/disarm.js'

export function Disarm({ character, species }) {
  const initial = { mode: 'melee', actor: sizes.find(size => size.toLowerCase() === species?.size?.toLowerCase()) ?? 'Medium',
    target: 'Medium', weapon: 'Medium', item: 'Medium', security: 'normal' }
  const [fields, setFields] = useState(initial)
  const update = (key, value) => setFields({ ...(key === 'mode' ? initial : fields), [key]: value })
  const select = (key, label, choices = sizes) => <label>{label}
    <select name={key} value={fields[key] ?? ''} onChange={e => update(key, e.target.value)}>
      {choices.map(option => <option key={option} value={option}>{option || 'Compare total'}</option>)}
    </select>
  </label>
  const number = (key, label) => <label>{label}
    <input type="number" name={key} value={fields[key] ?? ''} onChange={e => update(key, e.target.value)} />
  </label>
  const toggle = (key, label) => <label><input type="checkbox" name={key} checked={!!fields[key]}
    onChange={e => update(key, e.target.checked)} /> {label}</label>
  const { provokes, bonus, opposingBonus, defense, message } = disarm(character, fields)
  const worn = fields.mode === 'worn'
  const ranged = fields.mode === 'ranged'
  return <details className="disarm">
    <summary>Disarm or grab a worn item</summary>
    <p>Use a melee attack. Enter totals before size differences, grip and security. Include equipment and other applicable bonuses.</p>
    <div className="gear-fields">
      {select('mode', 'Target item', ['melee', 'ranged', 'worn'])}
      {select('item', 'Target item size')}
      {!ranged && <>
        {select('actor', 'Your size')}
        {select('target', 'Opponent size')}
        {select('weapon', 'Your weapon or agreed unarmed size')}
      </>}
      {worn && select('security', 'Item security', ['normal', 'loose', 'secure'])}
    </div>
    <p>{provokes ? 'Resolve the target’s attack of opportunity first.' : 'Improved Disarm prevents provocation and counter-disarm.'}</p>
    {worn ? provokes && toggle('damage', 'Provoking attack dealt damage') : <>
      {toggle('unarmed', 'Attacking unarmed')}
      {toggle('grip', 'Target holds weapon in two hands')}
    </>}
    <div className="gear-fields">
      {ranged ? <>
        {number('dex', 'Holder Dexterity contribution')}
        {number('classes', 'Holder class Defense')}
        {select('natural', 'Automatic result', ['', 'miss', 'hit'])}
      </> : number('opposing', 'Opposing attack total')}
      {!fields.natural && number('attack', 'Your attack total')}
    </div>
    <p role="status">{bonus != null && 'Your bonus +' + bonus + ' · Target bonus +' + opposingBonus + ' · '}
      {defense != null && 'Weapon Defense ' + defense + ' · '}{message}</p>
    <small>Confirm sizes and equipment changes with the GM. Core pp. 85, 151, 153.</small>
  </details>
}
