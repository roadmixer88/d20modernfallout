import React, { useState } from 'react'

export function Addiction({ condition, onEvent }) {
  const { id, name, kind, successes = 0, reuseIntervalHours, withdrawalStarted } = condition
  const [treated, setTreated] = useState(false)
  const [message, setMessage] = useState('')
  const addicted = kind === 'addiction'
  const willDC = addicted ? 25 : 20
  const fortitudeDC = treated ? 25 : 30

  function resolve(event) {
    const result = onEvent(id, event, event === 'daily' && treated)
    if (result.ok && event === 'daily') setTreated(false)
    setMessage(result.message)
  }

  return <>
    {addicted && <>
      {withdrawalStarted
        ? <p>Withdrawal has started for this dose interval.</p>
        : <>
          <p>Start withdrawal when {reuseIntervalHours ? `${reuseIntervalHours} in-game hours have passed since the last dose` : 'the reuse deadline passes'}.</p>
          <button type="button" disabled={!onEvent} onClick={() => resolve('withdraw')}
            aria-label={`Start withdrawal for ${name}`}>Start withdrawal</button>
        </>}
      <p><strong>Recovery · {successes}/5 successful saves</strong></p>
      <p>Roll once per in-game day. Reuse resets progress. A failed save keeps your progress.</p>
      <label className="links" style={{ alignItems: 'center', flexWrap: 'nowrap' }}>
        <input type="checkbox" checked={treated} disabled={!onEvent} onChange={event => setTreated(event.target.checked)}
          aria-label={`Treat Injury DC 20 succeeded today for ${name}`} />
        Treat Injury DC 20 succeeded today
      </label>
      <button type="button" disabled={!onEvent} onClick={() => resolve('daily')}
        aria-label={`Daily Fortitude save DC ${fortitudeDC} for ${name}`}>Daily Fortitude save · DC {fortitudeDC}</button>
    </>}
    <p>When the chem is present, roll Will to resist taking it.</p>
    <button type="button" disabled={!onEvent} onClick={() => resolve('will')}
      aria-label={`Resist reuse with Will DC ${willDC} for ${name}`}>Resist reuse · Will DC {willDC}</button>
    <p className="status" role="status">{message}</p>
  </>
}
