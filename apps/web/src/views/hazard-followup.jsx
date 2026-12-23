import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { hazardProfiles } from '../../../../packages/compendium/hazard-profiles.js'
import { hazardOutcome, hazardSave } from '../../../../packages/rules/hazard-followup.js'
import { featCount, hasMutation } from '../../../../packages/rules/passives.js'
import { RollButton } from '../components/rolls.jsx'

export function HazardFollowup(props) {
  const [profile, setProfile] = useState(hazardProfiles[0])
  return <details className="hazard-followup">
    <summary><span>Poison, disease and radiation follow-up</span></summary>
    <div className="gear-fields">
      <label>Hazard profile
        <select value={profile.name} onChange={e => setProfile(hazardProfiles.find(p => p.name === e.target.value))}>
          {hazardProfiles.map(p => <option key={p.name}>{p.name}</option>)}
        </select>
      </label>
    </div>
    <HazardPhase key={profile.name} profile={profile} {...props} />
    <p>Use specific recovery rules for exceptional profiles such as Apocalypse superviruses.
      Choose + New note below to record the outcome, damage and next deadline. Pin and save before leaving.</p>
  </details>
}

function HazardPhase({ profile, ...props }) {
  const [followup, setFollowup] = useState(profile.hazard === 'radiation')
  const poison = profile.hazard === 'poison'
  return <>
    {profile.hazard === 'radiation' ? <p>Use Radiation exposure above for the initial save and for the DC and damage of your current sickness.
      RadAway removes radiation damage and preserves mutations. Track sickness and exposure separately.
      Confirm access with the GM before using advanced care. PL 6 Neutrad cures radiation poisoning and its effects in <DiceText>1d4</DiceText> hours.</p> :
      <div className="gear-fields">
        <label>Save timing
          <select value={followup ? 'later' : 'initial'} onChange={e => setFollowup(e.target.value === 'later')}>
            <option value="initial">Exposure</option>
            <option value="later">{poison ? 'Secondary save' : 'Daily save'}</option>
          </select>
        </label>
      </div>}
    {poison && <p>Nonliving creatures and creatures without metabolism are immune, as is the creature that produced its own natural poison.</p>}
    {profile.dc && <p>Fortitude DC {profile.dc} · <DiceText>{profile.incubation && 'Incubation ' + profile.incubation + ' · '}</DiceText>
      Initial <DiceText>{profile.initial}</DiceText> · Secondary <DiceText>{profile.secondary}</DiceText></p>}
    <HazardCheck key={String(followup)} profile={profile} followup={followup} {...props} />
  </>
}

function HazardCheck({ character, activeArmor, onRoll, profile, followup }) {
  const [inhaled, setInhaled] = useState(profile.airborne === 'required')
  const convertsDrain = featCount(character, 'Ultra Immune System') || hasMutation(character, 'Ultra Immune System')
  const [immune, setImmune] = useState(false)
  const [treated, setTreated] = useState(false)
  const [ranks, setRanks] = useState('0')
  const [previous, setPrevious] = useState(false)
  const [outcome, setOutcome] = useState('')
  const poison = profile.hazard === 'poison'
  const save = hazardSave(character, activeArmor, profile.hazard, followup, treated ? Number(ranks || NaN) : 0, inhaled)
  function resetCare() {
    setRanks('0')
    setTreated(false)
    setOutcome('')
  }
  return <>
    <label><input type="checkbox" checked={immune} onChange={e => {
      setImmune(e.target.checked)
      resetCare()
      setPrevious(false)
    }} /> Immune to this effect (confirmed)</label>
    {immune ? <p role="status">Skip this save.</p> : <>
      {!followup && profile.airborne === 'optional' && <label><input type="checkbox" checked={inhaled}
        onChange={e => { setInhaled(e.target.checked); setOutcome('') }} /> Airborne exposure</label>}
      {!followup && inhaled && <p>Inhaled exposure. {activeArmor?.avoidance > 0 && 'Check suit avoidance in Overview first.'}</p>}
      {followup && <>
        <p>Treat Injury DC 15 before this save · {poison ? 'attack action' : '10 minutes'}.
          Use a medical kit (−4 without one). Self-treatment takes −5. No retry for this save.</p>
        <label><input type="checkbox" checked={treated} onChange={e => {
          setRanks('0')
          setTreated(e.target.checked)
        }} /> Treat Injury succeeded for this save</label>
        {treated && <div className="gear-fields">
          <label>Caregiver ranks
            <input type="number" min="0" value={ranks} onChange={e => setRanks(e.target.value)} />
          </label>
          <small>If a condition already adds these ranks, leave this at 0.</small>
        </div>}
      </>}
      {save ? <RollButton {...save} label={'Fortitude against ' + profile.name} onRoll={spec => {
        if (onRoll(spec) != null) {
          if (outcome) setPrevious(outcome === 'success' && !previous)
          resetCare()
        }
      }}>Roll Fortitude ({save.modifier >= 0 ? '+' : ''}{save.modifier})</RollButton> :
        <p role="alert">Check the Fortitude modifier and enter nonnegative whole ranks.</p>}
      {followup && !poison && <label><input type="checkbox" checked={previous}
        onChange={e => setPrevious(e.target.checked)} /> Previous daily save succeeded</label>}
      <div className="gear-fields">
        <label>Confirmed result
          <select value={outcome} onChange={e => {
            setOutcome(e.target.value)
            if (e.target.value === 'failure') setPrevious(false)
          }}>
            <option value="">Awaiting outcome</option>
            <option value="success">Success</option>
            <option value="failure">Failure</option>
          </select>
        </label>
      </div>
      {outcome && <p role="status"><DiceText>{hazardOutcome(profile, followup, outcome === 'success', previous, convertsDrain)}</DiceText></p>}
    </>}
  </>
}
