import React from 'react'
import { vehiclePenalties } from '../../../../packages/rules/vehicle-speed.js'

export function VehicleSpeed({ choices = {}, onChange }) {
  if (!onChange) return null
  return <label>Vehicle speed for onboard attacks and skills
    <select value={choices.speed ?? ''} onChange={event => onChange({ ...choices, speed: event.target.value, last: null })}>
      <option value="">Off</option>
      {Object.keys(vehiclePenalties).map(speed => <option key={speed}>{speed}</option>)}
    </select>
  </label>
}
