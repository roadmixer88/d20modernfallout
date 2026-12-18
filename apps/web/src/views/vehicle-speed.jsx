import React, { useState } from 'react'
import { vehiclePenalties, vehicleRange } from '../../../../packages/rules/vehicle-speed.js'

function VehicleScale() {
  const [chase, setChase] = useState(false)
  const [count, setCount] = useState('')
  const feet = vehicleRange(count === '' ? null : Number(count), chase)
  return <details className="vehicle-scale">
    <summary><span>Vehicle roles and attack range</span></summary>
    <p>Assign a driver, copilot, gunners and passengers as needed. Driving takes at least a move action. A copilot may aid the driver as a move action.</p>
    <label>Map scale<select value={chase ? 'chase' : 'character'} onChange={event => setChase(event.target.value === 'chase')}>
      <option value="character">Character · 5 ft</option>
      <option value="chase">Chase · 50 ft</option>
    </select></label>
    <p>{chase ? 'Enter 0 for two vehicles in the same chase square.' : 'Use this scale with people on foot. Count range from the weapon and movement from the rear.'}</p>
    <label>Squares to target<input type="number" min="0" step="1" value={count} onChange={event => setCount(event.target.value)} /></label>
    <p role="status">{feet === null ? 'Enter a whole number of squares, zero or more.' : `Attack range · ${feet} ft. Enter this distance separately on the attack.`}</p>
    <small>Core PDF p. 156</small>
  </details>
}

export function VehicleSpeed({ choices = {}, onChange }) {
  if (!onChange) return null
  return <><label>Vehicle speed for onboard attacks and skills
    <select value={choices.speed ?? ''} onChange={event => onChange({ ...choices, speed: event.target.value, last: null })}>
      <option value="">Off</option>
      {Object.keys(vehiclePenalties).map(speed => <option key={speed}>{speed}</option>)}
    </select>
  </label>
    {choices.speed && <VehicleScale />}
  </>
}
