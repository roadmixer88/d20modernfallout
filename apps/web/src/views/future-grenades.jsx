import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { grenadeProfile, grenadeProfiles } from '../../../../packages/compendium/future-grenades.js'

export function FutureGrenades({ onAdd }) {
  const [profile, select] = useState(grenadeProfiles[0])
  const [notice, report] = useState('')
  function add(event) {
    event.preventDefault()
    const fields = event.currentTarget.elements
    const designation = fields.designation.value.trim()
    if (!designation) return report('Enter the prototype designation.')
    const result = onAdd({ prototypeGrenade: { model: profile.model, designation, approved: fields.approved.checked } })
    if (result.ok) fields.approved.checked = false
    report(result.message || (result.ok ? profile.model + ' recorded. Open it under Inventory to resolve the burst.' : 'Could not add grenade.'))
  }
  return <details className="future-grenades">
    <summary><span>PL 7 prototype grenades</span></summary>
    <form className="gear-form" onSubmit={add} onChange={event => {
      report('')
      if (event.target.name !== 'approved') event.currentTarget.elements.approved.checked = false
    }}>
      <label>Grenade<select name="model" value={profile.model} onChange={e => select(grenadeProfiles[e.target.selectedIndex])}>
        {grenadeProfiles.map(row => <option key={row.model}>{row.model}</option>)}
      </select></label>
      <p>{profile.size} · {profile.weightLb} lb · Purchase DC {profile.purchaseDC} · {profile.restriction}
        {' · '}{profile.burstRadiusFeet} ft radius · {profile.damageType ? profile.damage + ' ' + profile.damageType : 'Stun only'}</p>
      <label>Prototype designation<input name="designation" required /></label>
      <label><input type="checkbox" name="approved" required /> GM approved this named prototype and acquisition is settled</label>
      <button>Record grenade</button>
      <small>Trade separately. Future pp. 73–74.</small>
      <p role="status">{notice}</p>
    </form>
  </details>
}

function StunTargets({ effect, use }) {
  const [target, setTarget] = useState('')
  const [fortitude, setFortitude] = useState('')
  function resolve() {
    use({ action: 'target', target, fortitude })
    setTarget('')
    setFortitude('')
  }
  return <>
    <p>No damage. Record each result at the table before resolving the next target.</p>
    <label>Target Reflex DC 18<select name="target" value={target} onChange={e => {
      setTarget(e.target.value)
      setFortitude('')
    }}>
      <option value="">Select result</option>
      <option value="immune">Robot or stun immune · no save</option>
      <option value="passed">Succeeded</option>
      <option value="failed">Failed</option>
    </select></label>
    {target === 'failed' && <label>Target Fortitude DC 15<select name="fortitude" value={fortitude} onChange={e => setFortitude(e.target.value)}>
      <option value="">Select result</option>
      <option value="passed">Succeeded</option>
      <option value="failed">Failed · roll 1d4 rounds</option>
    </select></label>}
    <button type="button" disabled={!target || (target === 'failed' && !fortitude)} onClick={resolve}>Resolve target</button>
    {effect.target && <p role="status">Last target · {effect.rounds
      ? <>Stunned for {effect.rounds} {effect.rounds === 1 ? 'round' : 'rounds'}. Drop held items, lose Dexterity bonus to Defense,
        take −2 Defense and take no move or attack actions.</>
      : 'Unaffected.'}</p>}
  </>
}

export function GrenadeUse({ item, onUse }) {
  const [notice, report] = useState('')
  const profile = grenadeProfile(item.prototypeGrenade)
  if (!profile) return null
  const cloud = profile.model === 'Dissolver grenade'
  const effect = item.grenadeEffect
  const stored = item.carryStatus === 'stored'
  function use(outcome) {
    const result = onUse(item.id, outcome)
    report(result.message)
  }
  return <div className="gear-form grenade-use">
    <p>{profile.burstRadiusFeet} ft radius · GM confirms landing point and affected targets.</p>
    {!effect ? <>
      <p>First resolve Combat → Special attacks → Thrown explosive ({profile.size}, {profile.rangeIncrementFeet} ft printed increment).
        Spend once after landing, even on a miss.</p>
      <button type="button" disabled={stored || item.quantity !== 1} onClick={() => use({ action: 'throw' })}>Spend grenade</button>
      {stored && <small>Retrieve this item first.</small>}
    </> : profile.damageType ? <>
      {cloud && <p>One minute. Even strong winds cannot disperse the cloud. Apply acid to organic materials and living creatures.
        Each affected creature saves at the start of each turn in the cloud. Advance once per round for everyone.</p>}
      <p role="status">{cloud && <>Round {effect.round} of 10 · </>}<DiceText>{effect.damage}</DiceText> {profile.damageType.toLowerCase()} damage.
        Each creature that succeeds on Reflex DC 15 takes {effect.half}.</p>
      <small>For target defenses, enter the full damage in Combat and use Reflex for half with area damage.
        Apply the save only once.</small>
      {cloud && <button type="button" disabled={effect.round >= 10} onClick={() => use({ action: 'advance' })}>Next cloud round</button>}
    </> : <StunTargets effect={effect} use={use} />}
    {notice && <small role="status">{notice}</small>}
  </div>
}
