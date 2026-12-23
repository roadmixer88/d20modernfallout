import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { objects, substances } from '../../../../packages/compendium/object-profiles.js'
import { objectHit, damageTypes } from '../../../../packages/rules/object-damage.js'

const number = value => value === '' ? NaN : Number(value)
const profiles = [...objects, ...substances]

export function ObjectDamage() {
  const [index, select] = useState(0)
  return <details className="object-damage">
    <summary>Objects and barriers</summary>
    <p>Use the specific item profile if available. Manufactured values are minimums. Confirm overrides with the GM.</p>
    <div className="gear-fields"><label>Object or substance
      <select value={index} onChange={e => select(Number(e.target.value))}>
        {profiles.map(([label], i) => <option key={i} value={i}>{label}{i >= objects.length && ' · per inch'}</option>)}
      </select>
    </label></div>
    <ObjectCheck key={index} profile={profiles[index]} />
    <small>Core p. 151 · FALLOUT-22. Preview only. Record object HP, function, cover and access separately.</small>
  </details>
}

function ObjectCheck({ profile: [, hardness, hp, dc] }) {
  const [fields, set] = useState({ hardness, hp, dc: dc ?? '', current: '', amount: 0, type: 'Ordinary', inches: 1 })
  const change = (key, value) => set({ ...fields, [key]: value })
  const input = (key, name, placeholder) => <label>{name}<input type="number" min="0" step={key === 'inches' ? 'any' : 1} name={key}
    placeholder={placeholder} value={fields[key]} onChange={e => change(key, e.target.value)} /></label>
  const inches = dc ? 1 : number(fields.inches)
  const maximum = inches > 0 && number(fields.hp) > 0 ? number(fields.hp) * inches : NaN
  const result = objectHit({ maximum, hardness: number(fields.hardness), dc: fields.dc === '' ? null : number(fields.dc),
    current: fields.current === '' ? maximum : number(fields.current), amount: number(fields.amount), type: fields.type })
  return <>
    <div className="gear-fields">
      {input('hardness', 'Hardness')}
      {input('hp', dc ? 'Maximum HP' : 'HP per inch')}
      {!dc && input('inches', 'Thickness in inches')}
      {input('dc', 'Base break DC', 'GM sets DC')}
      {input('current', 'Current HP', 'Full')}
      <label>Damage source<select value={fields.type} onChange={e => change('type', e.target.value)}>
        {damageTypes.map(type => <option key={type}>{type}</option>)}
      </select></label>
      {input('amount', 'One hit after saves, before hardness')}
    </div>
    {fields.type === 'Salvage Cutter' && <p>Single use · <DiceText>4d6</DiceText> energy against one object in reach. Ignore up to 10 hardness.</p>}
    {fields.type === 'T45LE' && <p>Single use · <DiceText>6d6</DiceText> concussion in a 15-foot burst. Reflex DC 20 halves. Apply normal hardness.</p>}
    <p role="status">{result ? <>Adjusted {result.adjusted} · Hardness {result.effective} · Damage {result.damage} · HP {result.remaining}/{maximum}
      {result.breakDC != null && result.remaining > 0 && ' · Strength to break DC ' + result.breakDC}
      {result.remaining === 0 && ' · Check function and passage with the GM.'}</> :
      'Use whole HP and damage. Check maximum HP, current HP, thickness and break DC.'}</p>
    <p>Objects ignore critical hits and nonlethal damage. Unattended objects fail saves. Attended objects use the holder’s save.</p>
    <p>For an immobile object, a full-round melee attack hits automatically and a full-round ranged attack gets +5.
      Check provocation for held objects. Ordinary repair takes an hour and a DC 20 Repair check (−4 without proper tools) to restore <DiceText>2d6</DiceText> HP.</p>
  </>
}
