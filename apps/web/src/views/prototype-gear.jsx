import React, { useState } from 'react'
import { gaussId, prototypeBlock } from '../../../../packages/rules/prototype-gear.js'

export function PrototypeGear({ character, armor, item, onUse }) {
  const [target, setTarget] = useState('')
  const [save, setSave] = useState('')
  const [message, setMessage] = useState('')
  const rifle = item.catalogId === gaussId
  const needsSave = ['armor', 'robot', 'mecha'].includes(target)
  const blocked = prototypeBlock(character, armor, item)
  function resolve() {
    const result = onUse(item.id, { target, saved: save === 'passed' })
    setMessage(result.message)
    setTarget('')
    setSave('')
  }
  return <div className="gear-form">
    {rifle ? <>
      <p>Resolve the ranged touch attack at the table. {item.loaded == null ? 'Track ammunition manually.' : 'Record the result to spend one round.'}</p>
      <label>Gauss attack result
        <select value={target} onChange={event => { setTarget(event.target.value); setSave('') }}>
          <option value="">Select result</option>
          <option value="miss">Miss</option>
          <option value="ordinary">Hit · ordinary target</option>
          <option value="armor">Hit · powered armor wearer</option>
          <option value="robot">Hit · robot</option>
          <option value="mecha">Hit · mecha</option>
        </select>
      </label>
      {needsSave && <label>Target Fortitude DC 13
        <select value={save} onChange={event => setSave(event.target.value)}>
          <option value="">Select save</option>
          <option value="passed">Succeeded</option>
          <option value="failed">Failed</option>
        </select>
      </label>}
    </> : <p>Determine the landing point first. All targets within 5 ft share one damage roll. Each rolls Reflex DC 15 for half.</p>}
    <button type="button" disabled={!!blocked || (rifle && (!target || (needsSave && !save)))} onClick={resolve}>
      {rifle ? 'Resolve Gauss shot' : 'Spend grenade and roll burst'}
    </button>
    {blocked && <small>{blocked}</small>}
    <p role="status">{message}</p>
  </div>
}
