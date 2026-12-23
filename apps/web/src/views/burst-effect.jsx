import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { burstEffect, burstProfiles } from '../../../../packages/rules/burst-effect.js'

export function BurstEffect({ character, activeArmor, recordRoll }) {
  const [profile, choose] = useState('Concussion')
  const [draft, set] = useState({})
  const target = draft.target ?? 'Living'
  const emp = profile === 'EMP'
  const result = burstEffect({ ...draft, target, profile }, draft.hero ? character : {}, draft.hero ? activeArmor : null)
  const field = (key, label) => <label>{label}<input type="number" min="1" name={key} value={draft[key] ?? ''}
    onChange={e => set({ ...(key === 'attachments' ? { target } : draft),
      [key]: e.target.value === '' ? undefined : Number(e.target.value) })} /></label>
  const save = (key, label) => <label>{label}<select name={key} value={draft[key] ?? ''}
    onChange={e => set({ ...draft, [key]: e.target.value })}>
    <option value="">Unresolved</option><option value="pass">Success</option><option value="fail">Failure</option>
    {key === 'fortitude' && <option value="one">Natural 1</option>}
  </select></label>
  return <details className="burst-effect">
    <summary>PL 6 grenade effects</summary>
    <p>Confirm the landing, eligible targets and cover first. Spend one grenade in Gear. Enter final saves per target. Changing target or attachment count clears the roll and saves.</p>
    <div className="gear-fields">
      <label>Grenade<select name="profile" value={profile} onChange={e => { choose(e.target.value); set({}) }}>
        {Object.keys(burstProfiles).map(key => <option key={key}>{key}</option>)}
      </select></label>
      {profile !== 'Tangler' && <label>Target<select name="target" value={target} onChange={e => set({ target: e.target.value })}>
        <option>Living</option><option value="Enhanced">Cybernetically enhanced living creature</option>
        <option>Robot</option><option>Mecha</option><option>Equipment</option>
      </select></label>}
    </div>
    <p>{burstProfiles[profile].radius} ft burst · {profile === 'Tangler' ? 'Reflex DC 12' : 'Reflex DC 15 halves direct damage'}</p>
    {emp && <p>Electronic devices shut down until repaired, independently of saves. Check specific shielding.</p>}
    {profile === 'Fireflush' && <p>Flammable items ignite. Check ignition separately under Core’s Catching on Fire rules.</p>}
    {profile === 'Tangler' ? <>
      <div className="gear-fields">{field('dex', 'Dexterity before tangler hits')}{field('hits', 'Active hits from gun and grenade')}</div>
      <p role="status">{result.penalty ? 'Dexterity −' + result.penalty + (result.immobilized ? ' · Immobilized, no actions.' : '') : 'Enter confirmed hits and Dexterity.'}</p>
      <p>Remove each effect after eight hours or with the appropriate solvent. Confirm which hits apply with the GM.</p>
    </> : <>
      {emp && target === 'Enhanced' && <div className="gear-fields">{field('attachments', 'Attachments')}{save('fortitude', 'Fortitude DC 15 against stun')}</div>}
      {result.immune && <p role="status">No direct damage.</p>}
      {result.count && <>
        <p><DiceText>{result.count + 'd6'}</DiceText> {result.type} damage</p>
        <div className="gear-fields">{field('amount', 'Rolled damage')}{save('reflex', 'Reflex result')}</div>
        {recordRoll && <button type="button" onClick={() => {
          const amount = recordRoll({ label: profile + ' damage', dice: result.count + 'd6', modifier: 0 })
          if (amount != null) set({ ...draft, amount })
        }}>Roll burst damage</button>}
        {['Living', 'Enhanced'].includes(target) && <label><input type="checkbox" checked={!!draft.hero}
          onChange={e => set({ ...draft, hero: e.target.checked })} /> Apply {character.name}’s area save features</label>}
        <p role="status">{result.direct ? result.direct.damage + ' ' + result.type + ' before reductions · ' + result.direct.source
          : 'Enter a valid damage roll and resolve Reflex.'}</p>
        {result.stun && <p role="status">{result.stun}{result.attachmentDamage && <DiceText>{' · Each of ' + result.attachmentDamage + ' attachments takes 1d6 electricity.'}</DiceText>}</p>}
      </>}
    </>}
    <button type="button" onClick={() => set({})}>Clear target and roll</button>
    <small>Preview only. Use the same burst roll where applicable. Apply damage, conditions and equipment effects separately. Future pp. 67, 69.</small>
  </details>
}
