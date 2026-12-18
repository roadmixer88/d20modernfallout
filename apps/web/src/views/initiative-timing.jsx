import React, { useEffect, useState } from 'react'
import { changeTiming } from '../../../../packages/rules/initiative-timing.js'

export function Timing({ hero, turns, save, resolveRoll }) {
  const [message, setMessage] = useState('')
  const [action, setAction] = useState('Attack')
  const [trigger, setTrigger] = useState('')
  const [targetId, setTargetId] = useState('')
  const [count, setCount] = useState('')
  const { ready, replacesTurn, target } = hero.initiativePlan ?? {}
  useEffect(() => {
    if (ready?.nextRound) setMessage('')
  }, [ready?.nextRound])
  const others = turns.filter(row => row.id !== hero.id)
  const selected = others.find(row => row.id === targetId)
  function apply(event) {
    const result = changeTiming(hero, event)
    if (result.error) return setMessage(result.error)
    setMessage(save(result))
    resolveRoll?.()
    setTargetId('')
    setTrigger('')
    setCount('')
  }
  return <details className="initiative-timing">
    <summary>Ready or delay{ready && ' · ' + ready.action + ' pending'}</summary>
    {target && <p>Interrupted {target}. Act immediately before them at the same count, subject to Bruisers acting last.</p>}
    {replacesTurn ? <p>The interruption used this round’s regular turn.</p> : ready ? <>
      <p style={{ overflowWrap: 'anywhere' }}>{ready.action} · {ready.trigger}</p>
      <p>Resolve before the trigger. The action may provoke. Take a 5-foot step only if otherwise stationary this round.
        {ready.nextRound && ' Triggering now replaces this round’s regular turn.'}</p>
      <div className="gear-fields"><label>Triggering participant
        <select value={selected?.id ?? ''} onChange={e => setTargetId(e.target.value)}>
          <option value="">Choose participant</option>
          {others.map(row => <option key={row.id} value={row.id}>{row.name} · {row.count}</option>)}
        </select>
      </label></div>
      {!others.length && <p>Add an opponent above or roll for another hero first.</p>}
      <button type="button" disabled={!selected} onClick={() => apply({ type: 'interrupt', target: selected })}>Interrupt now</button>
      <button type="button" onClick={() => apply({ type: 'expire' })}>Next action · expire unused ready</button>
    </> : <>
      <p>Spend an attack action to ready. Declaring does not provoke. An unused ready expires at your next action.</p>
      <div className="gear-fields">
        <label>Readied action<select value={action} onChange={e => setAction(e.target.value)}>
          <option>Attack</option><option>Move</option>
        </select></label>
        <label>Trigger and action details<input placeholder="Door opens → shoot raider" value={trigger} onChange={e => setTrigger(e.target.value)} /></label>
      </div>
      <button type="button" disabled={!trigger.trim()} onClick={() => apply({ type: 'ready', action, trigger })}>Declare ready</button>
      <p>To delay, take no action now. Choose a lower count without interrupting. After everyone acts, act or forfeit this round.</p>
      <div className="gear-fields"><label>Lower count<input type="number" value={count} onChange={e => setCount(e.target.value)} /></label></div>
      <button type="button" disabled={!count} onClick={() => apply({ type: 'delay', count: Number(count) })}>Delay turn</button>
      <small>Delay disputes use initiative modifier, then Dexterity. Winner acts first at equal counts or may go last if all want last.</small>
    </>}
    <p role="status">{message}</p>
    <small>Confirm timing and actions at the table. Keep the same round’s AP and opportunity limits. Core p. 148.</small>
  </details>
}
