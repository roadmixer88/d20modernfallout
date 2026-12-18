import React from 'react'

// Future pp. 73–74. The GM resolves the target's save and escape attempts.
export function GravitySnare({ last, onRoll, update }) {
  if (!last?.attack) return <small>On a hit, ask the GM for the target’s Reflex save against DC 13.</small>
  if (last.hit === false) return <small>Miss · No snare effect.</small>
  if (last.hit == null && !last.snareHit) {
    return <button type="button" onClick={() => update({ last: { ...last, snareHit: true } })}>Confirm snare hit</button>
  }
  const result = last.snare
  function failedSave() {
    const rounds = last.duration ?? onRoll({ label: 'Gravity snare duration', dice: '1d6', modifier: 0, targets: [], snareDuration: true })
    if (rounds != null) update({ last: { ...last, snare: { saved: false, rounds } } })
  }
  return <div className="gravity-snare">
    <small>Target’s Reflex save · DC 13</small>
    {!result ? <>
      <button type="button" onClick={() => update({ last: { ...last, snare: { saved: true } } })}>Reflex passed</button>
      <button type="button" disabled={!onRoll} onClick={failedSave}>{last.duration ? 'Reflex failed · Keep rolled duration' : 'Reflex failed · Roll duration'}</button>
    </> : <p role="status">{result.saved ? 'Save passed. No snare effect.' :
      <>Entangled and unable to move for {result.rounds} {result.rounds === 1 ? 'round' : 'rounds'}.
        Escape Artist DC 40 or Strength DC 30 to break free. Track on the target’s sheet.</>}</p>}
    {result && <button type="button" onClick={() => update({ last: { ...last, snare: null, snareHit: true,
      duration: result.rounds ?? last.duration } })}>Correct save result</button>}
  </div>
}
