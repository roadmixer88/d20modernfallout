import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { gravityWeapons } from '../../../../packages/compendium/gravity-weapons.js'

export function GravityWeapons({ onAdd }) {
  const [profile, select] = useState(gravityWeapons[0])
  const [notice, report] = useState('')
  function add(event) {
    event.preventDefault()
    const form = event.currentTarget
    const designation = form.elements.designation.value.trim()
    if (!designation) return report('Enter the prototype designation.')
    const result = onAdd({ prototypeWeapon: { model: profile.name, designation, approved: true } })
    if (result.ok) form.elements.approved.checked = false
    report(result.message || (result.ok ? profile.name + ' recorded. Equip it in Weapons.' : 'Could not add weapon.'))
  }
  return <details className="gravity-weapons">
    <summary><span>PL 7 concussion weapons and gravity snare</span></summary>
    <form className="gear-form" onSubmit={add} onChange={event => {
      report('')
      if (event.target.name !== 'approved') event.currentTarget.elements.approved.checked = false
    }}>
      <label>Weapon<select name="model" value={profile.name} onChange={e => select(gravityWeapons[e.target.selectedIndex])}>
        {gravityWeapons.map(row => <option key={row.name}>{row.name}</option>)}
      </select></label>
      <p>{profile.proficiency} · {profile.size} · {profile.weightLb} lb · Purchase DC {profile.purchaseDC}
        {profile.restriction && ' · ' + profile.restriction}</p>
      <p><DiceText>{profile.damage ? profile.damage + ' ' + profile.damageType : 'Reflex DC 13 or immobilized and entangled for 1d6 rounds'}</DiceText>
        {profile.rangeIncrementFeet && ' · ' + profile.rangeIncrementFeet + ' ft range increment · Standard fire only · No magazine listed'}</p>
      <label>Prototype designation<input name="designation" required /></label>
      <label><input type="checkbox" name="approved" required /> GM approved this named prototype and acquisition is settled</label>
      <button>Record weapon</button>
      <small>Trade separately. Future pp. 73–74.</small>
      <p role="status">{notice}</p>
    </form>
  </details>
}
