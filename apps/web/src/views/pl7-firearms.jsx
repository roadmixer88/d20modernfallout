import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { firearmProfile, supplies, pl7Firearms } from '../../../../packages/compendium/pl7-firearms.js'
import { transferPl7 } from '../../../../packages/rules/pl7-firearms.js'
import { transferAction } from '../../../../packages/rules/future-ammo.js'

const options = [...pl7Firearms, ...supplies]

export function Pl7Firearms({ onAdd }) {
  const [model, choose] = useState(options[0].name)
  const [notice, report] = useState('')
  const profile = options.find(row => row.name === model)
  function record(event) {
    event.preventDefault()
    const fields = event.currentTarget.elements
    const tag = { model, designation: fields.designation.value.trim(), approved: fields.approved.checked }
    const result = onAdd(profile.kind ? { pl7Weapon: tag } : { pl7Supply: tag })
    if (result.ok) fields.approved.checked = false
    report(result.message || (result.ok ? profile.kind ? 'Recorded empty. Open Weapons to equip and load.' :
      'Recorded in Inventory. Open a matching weapon to load.' : 'Could not record item.'))
  }
  return <details className="pl7-firearms">
    <summary><span>PL 7 plasma and rail weapons · packs and shards</span></summary>
    <form className="gear-form" onSubmit={record} onChange={e => {
      report('')
      if (e.target.name !== 'approved') e.currentTarget.elements.approved.checked = false
    }}>
      <label>Weapon or reserve<select name="model" value={model} onChange={e => choose(e.target.value)}>
        {options.map(row => <option key={row.name}>{row.name}</option>)}
      </select></label>
      <p>Purchase DC {profile.purchaseDC} · {profile.restriction ?? 'Unrestricted'}</p>
      {profile.kind ? <p><DiceText>{profile.damage}</DiceText> {profile.damageType} · {profile.rateOfFire} · {profile.rangeIncrementFeet} ft
        · {profile.size} · {profile.weightLb} lb · {profile.ammunition} · {profile.magazine} · {profile.proficiency}</p>
        : <p>{profile.quantity} {model === 'Power pack' ? 'charges' : 'shards'} per reserve. Track ammunition weight separately.</p>}
      <label>Designation<input name="designation" required /></label>
      <label><input type="checkbox" name="approved" required /> GM approved this named item and acquisition is settled</label>
      <button>Record item</button>
      <small>Trade separately. Future Tables 3–7, 3–11 and 3–13 · FUTURE-37</small>
      <p role="status">{notice}</p>
    </form>
  </details>
}

export function Pl7Reload({ character, item, onReload }) {
  const [notice, report] = useState('')
  const profile = firearmProfile(item)
  if (!profile || !onReload) return null
  const unload = item.loaded > 0
  const pack = profile.ammunition === 'Power pack'
  const reserves = character.inventory.filter(row => row.pl7Supply?.model === profile.ammunition &&
    row.carryStatus !== 'stored' && (unload ? row.id === item.pl7SourceId : row.quantity > 0))
  const source = unload && character.inventory.find(row => row.id === item.pl7SourceId)
  return <div className="pl7-reload">
    <p>{profile.ammunition} only · Track ammunition weight separately.</p>
    {item.carryStatus === 'stored' || !reserves.length
      ? <small>Carry this weapon and its {source ? 'original reserve · ' + source.pl7Supply.designation : 'matching reserve'}.
        Check Carry status in Inventory.</small>
      : <ReloadForm key={JSON.stringify(reserves.map(row => row.id))}
          {...{ character, item, onReload, profile, pack, unload, reserves, report }} />}
    <p role="status">{notice}</p>
  </div>
}

function ReloadForm({ character, item, onReload, profile, pack, unload, reserves, report }) {
  const [prepared, setPrepared] = useState(false)
  const ready = pack || prepared
  const action = transferAction(character, profile, unload, ready)
  function submit(event) {
    event.preventDefault()
    const fields = event.currentTarget.elements
    const sourceId = unload ? item.pl7SourceId : fields.sourceId.value
    fields.confirmed.checked = false
    const result = onReload(transferPl7, item.id, { sourceId, unload, ready })
    if (result.ok) setPrepared(false)
    report(result.message || (result.ok ? unload ? 'Returned unspent ammunition.' : 'Loaded.' : 'Transfer failed.'))
  }
  return <form className="gear-form" onSubmit={submit}
    onChange={e => { if (e.target.name !== 'confirmed') e.currentTarget.elements.confirmed.checked = false }}>
    {unload ? <p>Return to {reserves[0].pl7Supply.designation}</p> : <>
      <label>Reserve<select name="sourceId" onChange={() => setPrepared(false)}>
        {reserves.map(row => <option key={row.id} value={row.id}>{row.pl7Supply.designation} · {row.quantity} available</option>)}
      </select></label>
      {!pack && <label><input type="checkbox" name="ready" checked={prepared}
        onChange={e => setPrepared(e.target.checked)} /> Magazine already filled</label>}
    </>}
    <small>{unload ? 'Confirm removal time with the GM.' : ready ? action + ' action' :
      'Full-round refill plus ' + transferAction(character, profile, false, true) + ' action to insert.'}</small>
    <label><input type="checkbox" required name="confirmed" /> Confirmed actions</label>
    <button>{unload ? 'Return remainder' : 'Load reserve'}</button>
  </form>
}
