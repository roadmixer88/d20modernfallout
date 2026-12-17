import React, { useId, useState } from 'react'
import { OptionDialog } from '../components/option-dialog.jsx'
import { equipmentName } from './equipment-catalog.jsx'
import './custom-equipment-dialog.css'

function EquipmentFields({ kind, profile }) {
  const [attack, setAttack] = useState(profile.kind ?? 'firearm')
  const [category, setCategory] = useState(profile.category ?? 'light')

  function field(name, label, props = {}) {
    return <label>{label}<input name={name} defaultValue={profile[name]} {...props} /></label>
  }

  function number(name, label, props) {
    return field(name, label, { type: 'number', min: 0, ...props })
  }

  return <>
    <div className="gear-fields">
      {field('name', 'Item name', { required: true })}
      {number('weightLb', 'Weight per item (lb)', { step: 'any', placeholder: 'Unknown' })}
    </div>
    {kind === 'weapon' ? <>
      <fieldset>
        <legend>Attack</legend>
        <div className="gear-fields">
          <label>Attack type
            <select name="kind" value={attack} onChange={event => setAttack(event.target.value)}>
              <option value="firearm">Ranged</option>
              <option value="melee">Melee</option>
            </select>
          </label>
          {field('damage', 'Damage', { required: true, placeholder: 'e.g. 1d6' })}
          {field('damageType', 'Damage type')}
          {field('critical', 'Critical threat')}
          {field('size', 'Size')}
          {field('proficiency', 'Proficiency feat')}
          {number('rangeIncrementFeet', 'Range increment (ft)')}
        </div>
      </fieldset>
      {attack === 'firearm' && <fieldset>
        <legend>Ranged attack</legend>
        <div className="gear-fields">
          <label>Weapon group
            <select name="weaponGroup" defaultValue={profile.weaponGroup ?? ''}>
              <option value="">Other or unspecified</option>
              <option value="handgun">Handgun</option>
              <option value="longarm">Longarm</option>
              <option value="shotgun">Shotgun (longarm)</option>
            </select>
          </label>
          {field('rateOfFire', 'Rate of fire')}
          {field('action', 'Action')}
          {field('ammunition', 'Ammunition')}
          {number('magazineCapacity', 'Magazine capacity', { min: 1 })}
          {field('magazineType', 'Magazine type')}
        </div>
      </fieldset>}
    </> : <fieldset>
      <legend>Protection and movement</legend>
      <div className="gear-fields">
        <label>Armor category
          <select name="category" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="light">Light</option>
            <option value="medium">Medium</option>
            <option value="heavy">Heavy</option>
            <option value="powered">Powered</option>
          </select>
        </label>
        <label key={category}>Proficiency feat
          <input name="proficiency" defaultValue={category === profile.category && profile.proficiency
            ? profile.proficiency : `Armor Proficiency (${category})`} required />
        </label>
        {field('type', 'Armor type')}
        {number('equipmentBonus', 'Defense bonus', { required: true })}
        {number('nonproficientBonus', 'Nonproficient Defense bonus', { required: true })}
        {number('dr', 'Damage reduction', { required: true })}
        {number('maxDexBonus', 'Maximum Dexterity bonus', { placeholder: 'Uncapped' })}
        {number('armorPenalty', 'Armor check penalty', { required: true, min: undefined, max: 0 })}
        {number('speedFeet', 'Speed (ft)')}
        {number('strengthBonus', 'Proficient Strength bonus')}
        {number('moveSilentlyPenalty', 'Move Silently penalty', { min: undefined, max: 0 })}
      </div>
    </fieldset>}
    <div className="gear-fields">
      {number('price', 'Price', { step: 'any' })}
      {field('progressLevel', 'Progress level', { placeholder: 'e.g. 4 or 0–4' })}
      {kind === 'weapon' && field('special', 'Special')}
    </div>
    <label>Notes<textarea name="description" rows="2" defaultValue={profile.description} /></label>
  </>
}

export function CustomEquipmentDialog({ kind, item, catalog, parseImport, onSave, onClose }) {
  const formId = useId()
  const [draft, setDraft] = useState({ profile: item?.customEquipment ?? {}, revision: 0 })
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const templates = catalog.items.filter(record => record.stockUnit === kind)

  function replace(profile, templateId) {
    setDraft({ profile, templateId, revision: draft.revision + 1 })
    setError('')
  }

  async function importFile(event) {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    setReading(true)
    try {
      if (file.size > 65536) throw new Error('Choose a single equipment JSON file up to 64 KB.')
      replace(parseImport(await file.text(), kind), 'import')
    } catch (err) {
      setError(err.message || 'Could not read this file.')
    } finally {
      setReading(false)
    }
  }

  function save(event, finish) {
    event.preventDefault()
    const form = event.currentTarget
    const profile = { stockUnit: kind }
    for (const [key, value] of new FormData(form)) {
      if (value.trim()) profile[key] = form.elements.namedItem(key).type === 'number' ? Number(value) : value.trim()
    }
    if (kind === 'armor') profile.kind = 'armor'
    const result = onSave(profile)
    if (result.ok) finish()
    else setError(result.message || 'Could not save this item.')
  }

  return <OptionDialog title={`${item ? 'Edit' : 'Add'} custom ${kind}`} onFinish={onClose}>
    {finish => <>
      <form id={formId} className="custom-equipment" onSubmit={event => save(event, finish)}>
        {!item && <>
          <div className="gear-fields">
            <label>Catalog template
              <select value={draft.templateId ?? ''} disabled={reading} onChange={event => {
                const template = templates.find(record => record.id === event.target.value)
                replace(template ? { ...template, name: equipmentName(template) } : {}, template?.id)
              }}>
                <option value="">Blank {kind}</option>
                {draft.templateId === 'import' && <option value="import">Imported JSON</option>}
                {templates.map(record => <option key={record.id} value={record.id}>{equipmentName(record)}</option>)}
              </select>
            </label>
            <label>Import JSON
              <input type="file" accept=".json,application/json" onChange={importFile} disabled={reading} />
            </label>
          </div>
          <p className="status" role="status">
            {catalog.status === 'loading' && 'Loading templates… '}
            {catalog.status === 'error' && 'Catalog templates unavailable. '}
            {draft.templateId === 'import'
              ? 'Imported. Review the details before adding this item.'
              : 'Selecting a template or importing a file replaces the fields below.'}
          </p>
        </>}
        <EquipmentFields key={draft.revision} kind={kind} profile={draft.profile} />
      </form>
      <div className="custom-equipment-actions">
        {error && <p role="alert" className="creation-error">{error}</p>}
        <button form={formId} type="submit" className="creation-primary" disabled={reading}>
          {item ? 'Save changes' : `Add ${kind}`}
        </button>
      </div>
    </>}
  </OptionDialog>
}
