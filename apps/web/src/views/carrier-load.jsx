import React, { useEffect, useState } from 'react'
import { carrierLoad } from '../../../../packages/rules/carrier-load.js'

export function CarrierLoad({ inventory = [] }) {
  const [capacity, setCapacity] = useState('')
  const [other, setOther] = useState('0')
  const [selected, setSelected] = useState([])
  const stored = inventory.filter(item => item.carryStatus === 'stored' && item.quantity !== 0)
  useEffect(() => {
    const available = new Set(stored.map(item => item.id))
    if (selected.some(id => !available.has(id))) setSelected(selected.filter(id => available.has(id)))
  }, [stored, selected])
  const result = carrierLoad(stored.filter(item => selected.includes(item.id)), capacity, other)
  return <details className="carrier-load">
    <summary><span>Pack animal or vehicle load</span></summary>
    <div className="gear-form">
      <p>Confirm access and capacity with the GM. Set Carry status to Stored elsewhere for transferred gear.
        Select only the stacks on this carrier. This estimate is temporary. Record the manifest separately.</p>
      <label>Capacity (lb)<input type="number" min="0" step="any" value={capacity} onChange={e => setCapacity(e.target.value)} /></label>
      <label>Other cargo (lb)<input type="number" min="0" step="any" value={other} onChange={e => setOther(e.target.value)} /></label>
      {stored.map(item => <label key={item.id}>
        <input type="checkbox" checked={selected.includes(item.id)} onChange={e =>
          setSelected(e.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))} />
        {[item.name, item.prototypeGrenade?.designation ?? item.prototypeWeapon?.designation ?? item.pl7Weapon?.designation ?? item.pl7Supply?.designation].filter(Boolean).join(' · ')}
        {' × '}{item.quantity ?? 1} · {item.weight ? 'Base weight ' + item.weight + ' each' : 'Unknown weight'}
      </label>)}
      <p role="status">{result ? <>
        {result.unknown > 0 && 'Minimum '}load {result.total} lb
        {result.remaining !== null && <> · {Math.abs(result.remaining)} lb {result.remaining < 0 ? 'over capacity' : 'remaining'}</>}
        {result.unknown > 0 && ' · Missing weight. Verify the full load before travel.'}
      </> : 'Enter nonnegative weights.'}</p>
    </div>
  </details>
}
