import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { ammunitionLots, wastelandWeapons } from '../../../../packages/compendium/apocalypse-gear.js'
import { models } from '../../../../packages/rules/apocalypse-load.js'
import { debrisExposure, loadCost, reloadApocalypse } from '../../../../packages/rules/apocalypse-ammo.js'

export function ApocalypseGear({ onAdd }) {
  const [name, choose] = useState('Dirty gun')
  const [lots, setLots] = useState('1')
  const [notice, setNotice] = useState('')
  const weapon = wastelandWeapons.find(row => row.profile.name === name)
  const lot = ammunitionLots.find(row => row.ammunition === name)
  const quantity = lot ? lot.quantity * Number(lots) : 1
  const price = weapon ? weapon.tradeUnits : lot.tradeUnits * Number(lots)
  function add(event) {
    event.preventDefault()
    if (!Number.isSafeInteger(quantity) || quantity < 1) return setNotice('Enter a positive whole number of lots.')
    const result = onAdd(weapon ? { customEquipment: weapon.profile, loaded: 0,
      apocalypse: { model: name, charges: 0 } } : { name, quantity, stockType: 'ammunition' })
    if (result.ok) event.currentTarget.elements.acquired.checked = false
    setNotice(result.message || (result.ok ? 'Recorded ' + name + ' × ' + quantity + '.' : 'Could not record acquisition.'))
  }
  return <details className="apocalypse-gear">
    <summary><span>Apocalypse weapons and ammunition</span></summary>
    <form className="gear-form" onSubmit={add} onChange={() => setNotice('')}>
      <label>Acquired item<select name="choice" value={name} onChange={event => { choose(event.target.value); setLots('1') }}>
        <optgroup label="Weapons">{wastelandWeapons.map(({ profile }) => <option key={profile.name}>{profile.name}</option>)}</optgroup>
        <optgroup label="Reserve ammunition">{ammunitionLots.map(({ ammunition }) => <option key={ammunition}>{ammunition}</option>)}</optgroup>
      </select></label>
      {lot && <label>Lots of {lot.quantity}<input type="number" min="1" required name="lots" value={lots}
        onChange={event => setLots(event.target.value)} /></label>}
      <p>{quantity} × {name} · {Number.isFinite(price) ? price + ' TU' : 'Confirm local value with the GM'}</p>
      <small>{weapon ? 'Starts empty. Load it in Weapons, then fire from Combat or Quick Attacks.' :
        'Recorded as loose units. Enter individual weight in Inventory if known.'} Trade separately. Apocalypse pp. 25–26.</small>
      <label key={name + lots}><input type="checkbox" name="acquired" required /> Acquisition confirmed</label>
      <button>Record acquired item</button>
      <p role="status">{notice}</p>
    </form>
  </details>
}

export function DebrisWarning({ character }) {
  const [rounds, setRounds] = useState('')
  const [cover, setCover] = useState('0')
  const result = rounds && cover && debrisExposure(character, Number(rounds), Number(cover))
  return <div className="gear-form">
    <p>Outside a lead-lined container, irradiated debris is a moderately radioactive source within 5 ft.
      Track exposure time separately from a hit. <a href="/compendium/guide-health.html" target="_blank" rel="noreferrer">Radiation rules</a></p>
    <label>Exposed rounds in 24 hours (10 per minute)
      <input name="exposedRounds" type="number" min="0" max="14400" value={rounds} onChange={e => setRounds(e.target.value)} /></label>
    <label>Qualifying total cover hardness (0 for none)
      <input name="coverHardness" type="number" min="0" value={cover} onChange={e => setCover(e.target.value)} /></label>
    <output>{result ? result.degree + ' · ' + (result.immune ? 'No save needed' : 'Fortitude DC ' + result.dc)
      : 'Enter whole rounds and hardness.'}</output>
    <small>Preview for this character. Record the exposure and resolve any save separately.</small>
  </div>
}

export function ApocalypseLoad({ character, item, onReload }) {
  const { model, charges, payload } = item.apocalypse
  const { payloads, shots } = models[model]
  const [choice, choose] = useState(payloads[0])
  const [notice, setNotice] = useState('')
  const plan = loadCost(item, choice, character)
  function load(event) {
    event.preventDefault()
    event.currentTarget.elements.confirmed.checked = false
    const result = onReload(reloadApocalypse, item.id, choice)
    setNotice(result.message || (result.ok ? '' : 'Could not reload.'))
  }
  return <div className="apocalypse-load">
    {shots > 0 && <p>CO₂ shots remaining · {charges}/{shots} including any loaded shot</p>}
    {model === 'Tire shredder' && <small>+2 on attacks · Four bolts deal <DiceText>3d6</DiceText> together.</small>}
    {payload && <p>Loaded · {payload}</p>}
    {payload === 'Irradiated debris' && <DebrisWarning character={character} />}
    {!item.loaded && plan && onReload && <form className="gear-form" onSubmit={load}>
      <label>Payload<select name="payload" value={choice} onChange={e => { choose(e.target.value); setNotice('') }}>
        {payloads.map(value => <option key={value}>{value}</option>)}
      </select></label>
      {['Rock', 'Debris'].includes(choice) && <small>Confirm available material · 0 TU</small>}
      {choice === 'Irradiated debris' && <small>Low radiation exposure on a hit in addition to damage.</small>}
      {Object.entries(plan.costs).map(([name, count]) => {
        const available = character.inventory.filter(row => row.stockType === 'ammunition' && row.name === name &&
          row.carryStatus !== 'stored' && row.capacity == null).reduce((sum, row) => sum + row.quantity, 0)
        return <p key={name}>{name} · {count} required · {available} carried</p>
      })}
      <label key={choice}><input type="checkbox" name="confirmed" required /> {plan.action} · actions and supplies confirmed</label>
      <button disabled={item.carryStatus === 'stored'}>Load one shot</button>
    </form>}
    <p role="status">{notice}</p>
  </div>
}
