import React, { useState } from 'react'
import { applyDamage, damageReduction, radiationDamage, setRadiationDamage, temporaryHitPoints } from '../../../../packages/rules/damage.js'

export function Damage({ character, activeArmor, onDamageChange }) {
  const [type, setType] = useState('physical')
  const [status, setStatus] = useState('')
  const [radiationStatus, setRadiationStatus] = useState('')
  const physical = type === 'physical' ? true : type === 'internal' ? false : type
  const reduction = damageReduction(character, activeArmor, physical)
  const temporary = temporaryHitPoints(character)
  const radiation = radiationDamage(character)

  function takeDamage(event) {
    event.preventDefault()
    const field = event.currentTarget.elements.damage
    const amount = field.valueAsNumber
    if (!Number.isSafeInteger(amount) || amount <= 0) return setStatus('Enter a positive whole number.')
    const { hp, conditions } = applyDamage(character, activeArmor, amount, physical)
    if (!Number.isSafeInteger(hp)) return setStatus('Check current HP and enter a smaller damage amount.')
    const result = onDamageChange(conditions, hp)
    if (result?.ok === false) return setStatus(result.message)
    const spent = temporary - temporaryHitPoints({ conditions })
    setStatus([`${Math.min(reduction, amount)} prevented · ${spent} temporary HP used · ${character.hp - hp} HP lost.`, result?.message].join(' '))
    field.value = ''
  }

  function saveRadiation(event) {
    event.preventDefault()
    const amount = event.currentTarget.elements.radiationDamage.valueAsNumber
    if (!Number.isSafeInteger(amount) || amount < 0) return setRadiationStatus('Enter zero or a positive whole number.')
    const result = onDamageChange(setRadiationDamage(character, amount), character.hp)
    setRadiationStatus(result?.message ?? (amount ? 'Radiation damage recorded.' : 'Radiation damage cleared.'))
  }

  return (
    <>
      <h3>Damage</h3>
      <p>Current HP {character.hp} · Temporary HP {temporary} · Applicable DR {reduction}</p>
      <form className="gear-form" onSubmit={takeDamage}>
        <div className="gear-fields">
          <label>Incoming damage
            <input type="number" name="damage" required min="1" step="1" />
          </label>
          <label>Damage type
            <select name="damageType" value={type} onChange={event => setType(event.target.value)}>
              <option value="physical">Physical weapon</option>
              <option value="energy">Energy, electrical or laser</option>
              <option value="armor">Other hit against armor</option>
              <option value="internal">Internal damage</option>
            </select>
          </label>
        </div>
        <button type="submit">Take damage</button>
        <p role="status" className="status">{status}</p>
      </form>
      <h3>Radiation damage</h3>
      <form className="gear-form" onSubmit={saveRadiation}>
        <div className="gear-fields">
          <label>Total Constitution damage from radiation
            <input key={radiation} type="number" name="radiationDamage" required min="0" step="1" defaultValue={radiation} />
          </label>
        </div>
        <p className="source">Enter the total after resolving exposure and saves. Use 0 to clear.</p>
        <button type="submit">Save radiation damage</button>
        <p role="status" className="status">{radiationStatus}</p>
      </form>
    </>
  )
}
