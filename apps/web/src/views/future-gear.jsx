import React, { useState } from 'react'
import { prototypeRounds } from '../../../../packages/compendium/future-ammunition.js'
import { lotName, matchingCaliber, normalizeLot, transferAction, transferFuture } from '../../../../packages/rules/future-ammo.js'
import { featCount } from '../../../../packages/rules/passives.js'

const effect = {
  Deflecting: 'Grants Skip Shot while firing these rounds.',
  'Plasma-coated': 'Reduces armor by up to 2. Split damage between ballistic and fire.',
  Seeker: '+1 on ranged attacks with these rounds.',
}

export function FutureGear({ onAdd }) {
  const [type, choose] = useState('Deflecting')
  const [lots, setLots] = useState('1')
  const [notice, report] = useState('')
  const row = prototypeRounds.find(option => option.name === type)
  const quantity = Number(lots) * row.quantity
  function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    const futureLot = normalizeLot(fields)
    if (!futureLot || !Number.isSafeInteger(quantity) || quantity < 1 || !Number.isInteger(Number(lots))) {
      return report('Name the approved lot, enter a caliber and choose whole lots.')
    }
    const result = onAdd({ name: lotName(futureLot), stockType: 'ammunition', quantity, futureLot,
      weight: fields.weight ? fields.weight + ' lb' : '' })
    if (result.ok) form.elements.approved.checked = false
    report(result.message || (result.ok ? quantity + ' rounds added to Inventory.' : 'Could not add ammunition.'))
  }
  return <details className="future-gear">
    <summary><span>PL 7 prototype ammunition</span></summary>
    <form className="gear-form" onSubmit={save} onChange={event => {
      report('')
      if (event.target.name !== 'approved') event.currentTarget.elements.approved.checked = false
    }}>
      <label>Round type<select name="type" value={type} onChange={event => choose(event.target.value)}>
        {prototypeRounds.map(r => <option key={r.name}>{r.name}</option>)}
      </select></label>
      <p>{effect[type]} {row.quantity} rounds per lot · Purchase DC {row.purchaseDC} · {row.restriction}</p>
      <div className="gear-fields">
        <label>Prototype designation<input name="designation" required /></label>
        <label>Caliber as recorded on weapon<input name="caliber" required /></label>
        <label>Lots<input name="lots" type="number" min="1" required value={lots} onChange={e => setLots(e.target.value)} /></label>
        <label>Weight per round in lb, if known<input name="weight" type="number" min="0" step="any" /></label>
      </div>
      <label><input type="checkbox" required name="approved" /> GM approved this named prototype and acquisition is settled</label>
      <button>Record {quantity} rounds</button>
      <small>Open an empty ballistic firearm in Weapons to load. Trade separately. Future pp. 73–74.</small>
      <p role="status">{notice}</p>
    </form>
  </details>
}

export function FutureLoad({ character, item, profile, onReload }) {
  const [notice, report] = useState('')
  const [ready, setReady] = useState(false)
  const load = item.futureLoad
  const sources = character.inventory.filter(row => row.futureLot && row.quantity > 0 && row.carryStatus !== 'stored')
  const feed = profile?.magazineType?.toLowerCase()
  const action = transferAction(character, profile, !!load, ready)
  const source = character.inventory.find(row => row.id === load?.sourceId)
  function transfer(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    form.elements.confirmed.checked = false
    const result = onReload((actor, id) => transferFuture(actor, id, load?.sourceId ?? fields.sourceId,
      Number(fields.rounds), profile, !!load, ready), item.id)
    if (result.ok) setReady(false)
    report(result.message || (result.ok ? load ? 'Returned remaining rounds to Inventory.' : 'Loaded special rounds.' : 'Transfer failed.'))
  }
  if (!load && !sources.length && !notice) return null
  return <div className="future-load">
    {load && <p>{lotName(load)} · {item.loaded} loaded. {effect[load.type]}</p>}
    {item.carryStatus === 'stored' || (load && source?.carryStatus === 'stored') ?
      <small>Carry the weapon and its reserve to transfer rounds.</small> :
      !load && item.loaded !== 0 ? <small>Record an empty magazine before loading special rounds.</small> :
      (load || sources.length > 0) && <form className="gear-form" key={load ? 'return' : 'load'} onSubmit={transfer}
        onChange={e => { if (e.target.name !== 'confirmed') e.currentTarget.elements.confirmed.checked = false }}>
        {!load && <>
          <label>PL 7 reserve<select name="sourceId" required>
            {sources.map(row => <option key={row.id} value={row.id}>{row.name} · {row.quantity} carried
              {!matchingCaliber(item, profile, row.futureLot) && ' · wrong caliber'}</option>)}
          </select></label>
          <label>Rounds (capacity {item.capacity})<input type="number" name="rounds" min="1" max={item.capacity} defaultValue="1" required /></label>
          {['box', 'cylinder'].includes(feed) && <label><input type="checkbox" checked={ready}
            onChange={e => setReady(e.target.checked)} /> {feed === 'box' ? 'Magazine already filled' : 'Prepared speed loader'}</label>}
        </>}
        <small>{action === 'confirm' ? 'Confirm action time with the GM. While disabled, only a single move is available.' :
          action + ' action' + (!load && feed === 'box' && !ready ?
            ' plus insertion as a ' + (featCount(character, 'Quick Reload') ? 'free' : 'move') + ' action' : '')}</small>
        <label><input type="checkbox" name="confirmed" required /> Confirmed compatibility and actions</label>
        <button>{load ? 'Unload to original reserve' : 'Load special rounds'}</button>
      </form>}
    <p role="status">{notice}</p>
  </div>
}
