import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { factionTechnology } from '../../../../packages/compendium/faction-technology.js'
import { RollButton } from '../components/rolls.jsx'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { restrictions, purposes, marketPurchase, requisition, issueDelivery } from '../../../../packages/rules/requisitions.js'

const days = count => count + (count === 1 ? ' day' : ' days')

export function Requisitions(props) {
  return props.method === 'issue' ? <Issue {...props} /> : <License {...props} />
}

function License({ recordRoll }) {
  const [restriction, setRestriction] = useState('Licensed')
  const [market, setMarket] = useState(false)
  const [dc, setDC] = useState('')
  const [cut, setCut] = useState('0')
  const rule = restrictions[restriction]
  const purchase = marketPurchase(restriction, Number(dc || NaN), Number(cut || NaN))
  return <div className="license">
    <div className="gear-fields">
      <label>Restriction
        <select value={restriction} onChange={e => { setRestriction(e.target.value); setCut('0') }}>
          {Object.keys(restrictions).filter(name => restrictions[name].license).map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label>Purchase route
        <select value={market ? 'market' : 'license'} onChange={e => setMarket(e.target.value === 'market')}>
          <option value="license">Separate license</option>
          <option value="market">Black market</option>
        </select>
      </label>
      {market && <>
        <label>Item purchase DC<input type="number" min="0" value={dc} onChange={e => setDC(e.target.value)} /></label>
        <label>Days cut from {days(rule.days)}
          <input type="number" min="0" max={rule.days - 1} value={cut} onChange={e => setCut(e.target.value)} />
        </label>
      </>}
    </div>
    {market ? <>
      <p>Confirm a seller with Knowledge (streetwise) against the GM’s DC. Add +{rule.premium} and +1 per day cut.</p>
      <p role="status">{purchase ? 'Buy with Wealth at DC ' + purchase.price + ' · Wait ' + days(purchase.days) + '. No separate license fee.'
        : 'Enter whole values. Keep at least one day of waiting.'}</p>
    </> : <>
      <p role="status">License DC {rule.license} · {days(rule.days)} after payment. Use Buy with Wealth for this fee before buying the item separately.</p>
      <p>At creation pay only the fee. Otherwise a successful Knowledge (business) DC {rule.license} check shortens approval to <DiceText>1d6</DiceText> hours.</p>
      <RollButton onRoll={recordRoll} label="License approval (hours)" dice="1d6">Roll expedited approval</RollButton>
    </>}
  </div>
}

function Issue(props) {
  const [name, setName] = useState('')
  const selected = factionTechnology.find(([faction]) => faction === name)
  return <>
    <div className="gear-fields">
      <label>Faction or community (optional)
        <select aria-label="Faction or community" value={name} onChange={e => setName(e.target.value)}>
          <option value="">Other or unspecified</option>
          {factionTechnology.map(([faction]) => <option key={faction}>{faction}</option>)}
        </select>
      </label>
    </div>
    {selected && <p>Primary PL {selected[1]} · {selected[2]} Scavenged or imported stock may differ.
      Confirm this item and your access separately.</p>}
    <IssueCheck key={name} {...props} />
  </>
}

function IssueCheck({ character, onRoll, recordRoll }) {
  const [draft, setDraft] = useState({ dc: '', purpose: '', restriction: 'Unrestricted', total: '' })
  const update = (key, value) => setDraft({ ...draft, total: '', [key]: value })
  const check = requisition(character, { ...draft, dc: Number(draft.dc || NaN) })
  const delivery = issueDelivery(check, Number(draft.total || NaN), draft.common)
  return <div className="faction-issue">
    <div className="gear-fields">
      <label>Item purchase DC<input type="number" min="0" value={draft.dc} onChange={e => update('dc', e.target.value)} /></label>
      <label>Assignment use
        <select value={draft.purpose} onChange={e => update('purpose', e.target.value)}>
          <option value="">Choose use</option>
          {Object.entries(purposes).map(([name, value]) => <option key={name} value={name}>{name} {signedModifier(value)}</option>)}
        </select>
      </label>
      <label>Restriction
        <select value={draft.restriction} onChange={e => update('restriction', e.target.value)}>
          {Object.entries(restrictions).map(([name, rule]) => <option key={name} value={name}>{name} {signedModifier(rule.issue)}</option>)}
        </select>
      </label>
    </div>
    {Object.entries({ authorized: 'Faction authorized this request', stock: 'In faction stock',
      proficient: 'Skilled or proficient +2', returned: 'All prior gear returned undamaged +2',
      rare: 'Rare −2', common: 'Especially common' }).map(([key, label]) =>
      <label key={key}><input type="checkbox" checked={!!draft[key]} onChange={e => {
        const opposite = key === 'rare' ? 'common' : key === 'common' ? 'rare' : null
        if (opposite) setDraft({ ...draft, total: '', [key]: e.target.checked, [opposite]: false })
        else update(key, e.target.checked)
      }} /> {label}</label>)}
    {check && <>
      <p>{check.rows.map(([label, value]) => label + ' ' + signedModifier(value)).join(' · ')}</p>
      <RollButton {...check} label="Faction requisition" onRoll={spec => { update('total', ''); onRoll(spec) }}>
        Roll requisition {signedModifier(check.modifier)} vs DC {check.dc}
      </RollButton>
      <div className="gear-fields">
        <label>Final check total after adjustments<input type="number" value={draft.total} onChange={e => update('total', e.target.value)} /></label>
      </div>
    </>}
    <p role="status">{!check ? 'Confirm authorization, stock, assignment use, DC, level and Charisma.'
      : delivery ?? 'Enter the final whole check total.'}</p>
    {delivery === '1d4 hours' && <RollButton onRoll={recordRoll} label="Faction delivery (hours)" dice="1d4">Roll delivery</RollButton>}
    <small>Record delivered gear separately. Note the loan and return date in Campaign &amp; notes.
      Return gear after the mission except spent expendables or authorized permanent issues.</small>
  </div>
}
