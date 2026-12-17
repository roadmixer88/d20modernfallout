import React, { useState } from 'react'
import { injuryStatus, resolveInjury } from '../../../../packages/rules/injury-recovery.js'
import { savingThrow } from '../../../../packages/rules/character-totals.js'
import { saveSucceeded } from '../../../../packages/rules/damage.js'

export function InjuryRecovery({ character, activeArmor, onRoll, latestRoll, onResolveRoll, onRecovery }) {
  const [message, setMessage] = useState('')
  const status = injuryStatus(character)
  if (!status) return null
  const { phase, tended, check, target, conscious } = status
  const pending = check && !latestRoll?.resolved && latestRoll?.targets?.includes(target)
  const titles = {
    dead: 'Dead', disabled: 'Disabled', dying: 'Dying', stable: 'Stable and unconscious',
    awake: 'Conscious and disabled', healing: 'Disabled and healing',
  }

  function roll() {
    const save = savingThrow(character, 'Fortitude', { activeArmor })
    if (save.modifier == null) return setMessage('Check the recorded Fortitude modifier before rolling.')
    const total = onRoll({ label: check + ' · Fortitude DC 20', dice: '1d20', ...save,
      targets: ['save.all', 'save.fortitude', target] })
    setMessage(total == null ? 'Unable to roll Fortitude.' : '')
  }

  function resolve(action) {
    const result = resolveInjury(character, action, latestRoll)
    if (pending && !result.error) onResolveRoll()
    setMessage(onRecovery(result))
  }

  return <section aria-label="Injury and recovery">
    <h3>{titles[phase]}</h3>
    {phase === 'dead' && <p>Ending an effect cannot restore life. For a GM correction, check Constitution and save Current HP.</p>}
    {(conscious || ['disabled', 'awake', 'healing'].includes(phase)) &&
      <p>One move or attack action per round. Attacks and other strenuous actions cost 1 HP after completion.</p>}
    {phase === 'dying' && <>
      <p>Save each round until stable. Failure costs 1 HP. If Medifreeze applies, wait one hour before resuming checks.</p>
      {conscious && <p>Remain Conscious · You stay awake if stabilized.
        {onRecovery && <button type="button" disabled={!!pending} onClick={() => resolve('fall-unconscious')}>Fall unconscious</button>}
      </p>}
      {onRecovery && <button type="button" onClick={() => resolve('stabilize')}>
        Record stabilization · Treat Injury DC 15 succeeded with medical kit
      </button>}
    </>}
    {phase === 'stable' && <>
      <p>Save one hour after stabilization and every hour thereafter until awake. Failure costs no HP.</p>
      {onRecovery && <button type="button" onClick={() => resolve('revive')}>
        Record revival · Treat Injury DC 15 succeeded with first aid or medical kit
      </button>}
    </>}
    {onRecovery && (phase === 'stable' || phase === 'awake') && <label>
      <input type="checkbox" checked={tended} onChange={() => resolve('care')} /> Receiving care
    </label>}
    {phase === 'awake' && !tended && <p>Save once per day to begin natural healing. Failure costs 1 HP.</p>}
    {(tended || phase === 'healing') && <p>Natural healing is available. Record HP from rest in Current HP.</p>}
    {check && onRoll && onRecovery && (pending ? <>
      <p>Fortitude {latestRoll.result} against DC 20 · {saveSucceeded(latestRoll, 20) ? 'Success' : 'Failure'}</p>
      <button type="button" onClick={() => resolve('save')}>Apply recovery result</button>
    </> : <button type="button" onClick={roll}>{check} · Fortitude DC 20</button>)}
    <p role="status">{message}</p>
    <small>Core PDF pp. 26, 132, 142–143 · CORE-60, CORE-63</small>
  </section>
}
