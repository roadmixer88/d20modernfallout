import React, { useState } from 'react'
import { historicalArmor, historicalProfile } from '../../../../packages/compendium/historical-armor.js'

export function HistoricalArmor({ character, onAdd }) {
  const [selection, setSelection] = useState(historicalArmor[0])
  const [notice, setNotice] = useState('')
  const speed = character.play.find(([label]) => label === 'Speed')?.[1]
  const standard = speed === '30 ft'
  function add(event) {
    event.preventDefault()
    const form = event.currentTarget
    const speedFeet = standard ? selection.speedAtBase30Feet : Number(form.elements.speed.value)
    const result = onAdd({ customEquipment: historicalProfile(selection, speedFeet) })
    if (result.ok) form.elements.acquired.checked = false
    setNotice(result.message || (result.ok ? selection.armor + ' added. Equip it in Armor.' : 'Could not add armor.'))
  }
  return <details className="historical-armor">
    <summary><span>Historical armor</span></summary>
    <form className="ability-form" onSubmit={add}>
      <label>Armor from Past<select value={selection.armor} onChange={event => {
        setSelection(historicalArmor[event.target.selectedIndex])
        setNotice('')
      }}>
        {historicalArmor.map(row => <option key={row.armor}>{row.armor}</option>)}
      </select></label>
      <p>{selection.category} · {selection.type} · {selection.weightPounds} lb · Purchase DC {selection.purchaseDC}
        {selection.restriction && ' · ' + selection.restriction}</p>
      <p>Defense +{selection.equipmentBonus} proficient or +{selection.nonproficientBonus} otherwise · Max Dex +{selection.maxDexBonus} ·
        Listed penalty {selection.armorPenalty} · Speed {selection.speedAtBase30Feet} ft at base 30 ft</p>
      <div key={selection.armor}>
        {!standard && <label>Armor speed in feet for your base speed ({speed ?? 'unknown'}), confirmed with the GM
          <input type="number" name="speed" min="0" max={Number.parseInt(speed, 10) || Number.MAX_SAFE_INTEGER} required /></label>}
        <label><input type="checkbox" name="acquired" required /> Acquired this suit and settled any cost or restrictions</label>
      </div>
      <button>Record acquired armor</button>
      <small>Creates an editable custom item. Wealth and currency stay unchanged. <a href="/compendium/guide-armor.html#table-2-11-armor" target="_blank" rel="noreferrer">Past p. 28</a></small>
      <p role="status">{notice}</p>
    </form>
  </details>
}
