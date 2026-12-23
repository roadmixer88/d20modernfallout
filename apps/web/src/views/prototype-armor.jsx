import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { prototypeProfile } from '../../../../packages/rules/prototype-armor.js'

// Future Table 3–15, p. 75. Purchase DC is independent of campaign currency.
const models = {
  'Silent suit': { category: 'medium', type: 'Concealable', equipmentBonus: 1, nonproficientBonus: 1,
    maxDexBonus: 8, armorPenalty: 0, weightLb: 1, description: 'Sonic dampening grants +10 equipment on Move Silently.' },
  'Space combat suit': { category: 'powered', type: 'Tactical', equipmentBonus: 9, nonproficientBonus: 3,
    maxDexBonus: 1, armorPenalty: -7, weightLb: 40, description: 'Lic (+1). Environmental seal, communications and a zero-gravity jetpack.' },
}

export function PrototypeArmor({ character, entry, onAdd, onEdit }) {
  const item = entry?.item
  const saved = item?.armorPrototype
  const [model, setModel] = useState(item ? saved?.model || '' : 'Silent suit')
  const [designation, setDesignation] = useState(saved?.designation || '')
  const [mods, setMods] = useState(saved || {})
  const [notice, setNotice] = useState('')
  const base = parseInt(character.play.find(([key]) => key === 'Speed')?.[1], 10)
  const space = model === 'Space combat suit'
  const standard = base === 30 || base === 20
  const armorPrototype = { model, designation: designation.trim(),
    approved: true, sealed: space || !!mods.sealed, surface: !!mods.surface, gravlight: !!mods.gravlight }
  const customEquipment = { ...models[model], kind: 'armor', stockUnit: 'armor', dr: 0, progressLevel: 7,
    name: model + ' (' + (designation.trim() || 'Preview') + ')', speedFeet: space ? base / 2 : base }
  if (item && (entry.fitting?.stripped || item.quantity !== 1)) return null
  const preview = prototypeProfile(item?.customEquipment ?? entry?.baseProfile ?? customEquipment,
    { quantity: 1, customEquipment: item ? item.customEquipment : customEquipment,
      armorPrototype: { ...armorPrototype, designation: designation.trim() || 'Preview' } }, base)
  function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (!designation.trim()) return setNotice('Name the approved prototype.')
    if (form.elements.speed) customEquipment.speedFeet = Number(form.elements.speed.value)
    const result = item ? onEdit(item.id, { armorPrototype }) : onAdd({ customEquipment, armorPrototype })
    if (result.ok) form.elements.approved.checked = false
    setNotice(result.message || (result.ok ? 'Prototype recorded.' : 'Could not save prototype.'))
  }
  function option(name, label) {
    return <label><input type="checkbox" name={name} checked={!!mods[name]}
      onChange={e => setMods({ ...mods, [name]: e.target.checked })} /> {label}</label>
  }
  return <details className="prototype-armor">
    <summary><span>{item ? 'PL 7 gadgets' + (saved ? ' · ' + saved.designation : '') : 'Record PL 7 prototype armor'}</span></summary>
    <form className="ability-form" onSubmit={save} onChange={() => setNotice('')}>
      {!item && <label>Suit<select value={model} onChange={e => { setModel(e.target.value); setMods({}) }}>
        {Object.keys(models).map(name => <option key={name}>{name}</option>)}
      </select></label>}
      <label>Prototype name<input name="designation" value={designation} required readOnly={!!item && !!model}
        onChange={e => setDesignation(e.target.value)} /></label>
      {model && <p><DiceText>{models[model].description}</DiceText> {models[model].weightLb} lb · {models[model].category}</p>}
      {!item && !standard && <label>GM-confirmed armor speed before gadgets (ft)
        <input name="speed" type="number" min="0" max={base || undefined} required /></label>}
      {!space && option('sealed', 'GM confirms an environmental seal')}
      {option('surface', 'Chameleonic Surface (+6 Purchase DC)')}
      {option('gravlight', 'Gravlight Systems (+4 Purchase DC)')}
      <p>Defense +{preview.equipmentBonus} proficient or +{preview.nonproficientBonus} otherwise · Max Dex {preview.maxDexBonus ?? 'uncapped'} · Listed penalty {preview.armorPenalty}
        {preview.speedFeet != null && (item || standard) && Number.isFinite(base) && ' · Speed up to ' + Math.min(base, preview.speedFeet) + ' ft'}
        {preview.hideBonus && ' · Hide +' + preview.hideBonus}
        {preview.purchaseDC && ' · Purchase DC ' + preview.purchaseDC}
      </p>
      <label key={JSON.stringify(armorPrototype)}><input type="checkbox" name="approved" required /> GM approved this named prototype and its gadgets. Acquisition and costs settled separately.</label>
      <button>{item ? 'Save gadgets' : 'Record prototype'}</button>
      <small>Keep one suit per row. Replacing its custom profile or changing quantity clears prototype effects. Future p. 75 · Future Tech p. 22</small>
      <p role="status">{notice}</p>
    </form>
  </details>
}
