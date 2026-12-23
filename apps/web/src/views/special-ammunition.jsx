import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { materials, nano, needles } from '../../../../packages/compendium/special-ammunition.js'
import { needlePlan, nanoPlan } from '../../../../packages/rules/special-ammunition.js'

export function SpecialAmmunition({ character, recordRoll }) {
  const [draft, set] = useState({ model: nano.ammunition })
  const [duration, setDuration] = useState(null)
  const { model, designation, approved, hit } = draft
  const needle = needles.find(row => row.weapon === model)
  const plan = needle ? needlePlan(character, draft) : nanoPlan(draft)
  function update({ target }) {
    const { name, value, type, checked } = target
    const next = name === 'model' ? {} : { ...draft }
    if (['designation', 'setting', 'weapon'].includes(name)) {
      next.approved = false
      next.hit = false
    }
    set({ ...next, [name]: type === 'checkbox' ? checked : value })
  }
  function check(name, label) {
    return <label><input name={name} type="checkbox" checked={!!draft[name]} onChange={update} /> {label}</label>
  }
  return <details className="special-ammunition">
    <summary><span>PL 7 nanorounds and needle weapons</span></summary>
    <div className="gear-form">
      <p>Temporary estimates. Resolve the attack, record ammunition spent and apply target effects separately. Future Tech pp. 20–21.</p>
      <fieldset disabled={duration != null}>
        <legend>Prototype and ammunition</legend>
        <label>Profile<select name="model" value={model} onChange={update}>
          <option>{nano.ammunition}</option>
          {needles.map(row => <option key={row.weapon}>{row.weapon}</option>)}
        </select></label>
        <label>Designation<input name="designation" value={designation ?? ''} onChange={update} /></label>
        {!needle && <>
          <label>Compatible firearm<select name="weapon" value={draft.weapon ?? ''} onChange={update}>
            <option value="">Choose weapon</option><option value="handgun">Handgun</option><option value="longarm">Longarm</option>
          </select></label>
          <label>Programmed material<select name="setting" value={draft.setting ?? ''} onChange={update}>
            <option value="">Select material</option>
            {materials.map(row => <option key={row.setting}>{row.setting}</option>)}
          </select></label>
        </>}
        {check('approved', 'GM approved this named prototype and configuration')}
        {approved && designation?.trim() && (needle ? <>
          <p>Autofire only · virtually silent · {needle.rangeIncrementFeet} ft increment · {needle.magazine}. Never use poison.</p>
          <label>Needles loaded<input name="loaded" type="number" min="0" value={draft.loaded ?? ''} onChange={update} /></label>
          {check('poison', 'Poison applied to coil')}
          {check('burst', 'Aimed burst with Burst Fire')}
          <p role="status">{!plan ? 'Enter a whole count within magazine capacity.' : plan.blocked ??
            <>{plan.area} · <DiceText>{plan.damage}</DiceText> piercing before modifiers · spend {plan.cost} on firing · {plan.remaining} remaining.
              {!draft.burst && ' Defense 10, Reflex DC 15 negates.'} Apply attack modifiers at the table.</>}</p>
        </> : <>
          <label>Base ammunition purchase DC<input name="purchase" type="number" min="0" value={draft.purchase ?? ''} onChange={update} /></label>
          {plan ? <>
            <p>Purchase DC {plan.dc} (+4) · {nano.restriction} · FUTURE-23. No impact damage.</p>
            {check('hit', 'Confirmed hit on programmed material')}
            <button type="button" disabled={!hit} onClick={() => setDuration(recordRoll({
              label: 'Nanoround · ' + draft.setting + ' · duration', dice: '1d3+1',
            }))}>Roll delayed duration</button>
          </> : <small>Choose a weapon and material and enter a whole purchase DC.</small>}
        </>)}
      </fieldset>
      {duration != null && <p role="status">{duration} following rounds · <DiceText>{plan.damage}</DiceText> per round. Confirm paired rolls with the GM.
        Record the result before leaving Gear.</p>}
      <button type="button" onClick={() => { setDuration(null); set({ model }) }}>Clear estimate</button>
    </div>
  </details>
}
