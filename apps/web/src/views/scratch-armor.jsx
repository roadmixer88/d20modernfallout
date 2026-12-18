import React, { useState } from 'react'
import { areas, materials, qualities, scratchArmor } from '../../../../packages/rules/scratch-armor.js'
import { unitWeight } from '../character-inventory.js'

function describe(suit) {
  const counts = Object.entries(suit.counts).map(([group, count]) => count + ' ' + group).join(', ')
  return [
    counts + ' · ' + suit.proficiency + ' proficiency',
    'Defense +' + suit.defense + ' · Firearms or energy ' + suit.againstGunsOrEnergy + ' (−2 once)',
    'Armor penalty ' + suit.penalty +
      ' · Groups ' + suit.group + ', materials ' + suit.special + ', quality ' + suit.quality,
    'Material speed cap ' + (suit.cap ? suit.cap + ' ft' : 'none') + ' · Quality reduction ' + suit.reduction + ' ft',
    'Lowest quality ' + suit.worst + ' · ' + suit.upkeep,
    ...suit.effects,
  ]
}

export function ScratchArmor({ onAdd }) {
  const [pieces, setPieces] = useState({})
  const [notice, setNotice] = useState('')
  const suit = scratchArmor(pieces)
  const lines = suit ? describe(suit) : []
  function edit(area, patch) {
    setNotice('')
    setPieces({ ...pieces, [area]: { quality: 'Poor', ...pieces[area], ...patch } })
  }
  function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { maker, name, weight, components } = Object.fromEntries(new FormData(form))
    if (weight && unitWeight(weight) == null) return setNotice('Enter a nonnegative weight in pounds or leave it blank.')
    const details = areas.filter(area => pieces[area]?.material).map(area => {
      const { material, quality } = pieces[area]
      return area + ' · ' + material + ' (' + quality + ', DC ' + qualities[quality].dc + ')'
    })
    const note = ['Scratch-built armor · Fallout pp. 75–77', maker.trim() && 'Maker · ' + maker.trim(),
      components.trim(), ...details, ...lines].filter(Boolean).join(' / ')
    const result = onAdd({ scratchArmor: true, name: name.trim() || 'Scratch-built armor', weight: weight ? weight + ' lb' : '', note })
    setNotice(result.message || (result.ok ? 'Suit added to Gear.' : 'Could not add the suit.'))
    if (result.ok) {
      form.reset()
      setPieces({})
    }
  }
  return <details className="scratch-armor">
    <summary><span>Plan scratch-built armor</span></summary>
    <form className="gear-form" onSubmit={save}>
      <p>Choose recovered pieces or plan Craft (mechanical) checks. Confirm materials, tools, completed work and upkeep with the GM.</p>
      {areas.map(area => <div className="gear-fields" key={area}>
        <label>{area} material<select name={area} value={pieces[area]?.material ?? ''}
          onChange={e => edit(area, { material: e.target.value })}>
          <option value="">None</option>
          {Object.entries(materials).map(([name, row]) => <option key={name} value={name}>{name} · {row.group}</option>)}
        </select></label>
        {pieces[area]?.material && <label>{area} quality<select name={area + ' quality'} value={pieces[area].quality}
          onChange={e => edit(area, { quality: e.target.value })}>
          {Object.entries(qualities).map(([name, row]) => <option key={name} value={name}>{name} · DC {row.dc}</option>)}
        </select></label>}
      </div>)}
      <div aria-live="polite">{lines.map(line => <p key={line}>{line}</p>)}</div>
      <div className="gear-fields">
        <label>Suit name<input name="name" placeholder="Scratch-built armor" /></label>
        <label>Maker<input name="maker" /></label>
        <label>Recovered components and notes<input name="components" /></label>
        <label>Weight in pounds (leave blank if unknown)<input type="number" step="any" min="0" name="weight" /></label>
      </div>
      <small>Add a local inventory record when the suit is ready. Apply its effects manually. Confirm missing maximum Dexterity and nonproficient Defense with the GM. <a href="/compendium/guide-armor.html#build-a-mixed-suit" target="_blank" rel="noreferrer">Fallout pp. 72, 75–77 · FALLOUT-16</a></small>
      <button disabled={!suit}>Add suit to Gear</button>
      <p role="status">{notice}</p>
    </form>
  </details>
}
