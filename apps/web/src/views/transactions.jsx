import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { availableWealth, adjustWealth, localPrice, purchase, reward, sale, wealthBonus, wealthCheck, wealthReference } from '../../../../packages/rules/wealth.js'
import { Requisitions } from './requisitions.jsx'
import { Market } from './market.jsx'
import { valuation } from '../../../../packages/rules/valuation.js'

const number = value => value === '' ? NaN : Number(value)

export function Transactions({ character, onRoll, recordRoll, onSaveTrade }) {
  const [method, setMethod] = useState('local')
  const wealth = availableWealth(character)
  return <details className="transactions">
    <summary><span>Purchases and requisitions</span></summary>
    <p>Confirm stock, technology access and permission first. Use one payment method per exchange.
      Approved starting packages are free.</p>
    <div className="gear-fields">
      <label>Transaction method
        <select aria-label="Transaction method" value={method} onChange={e => setMethod(e.target.value)}>
          <option value="local">Fixed local price</option>
          <option value="buy">Buy with Wealth</option>
          <option value="sell">Sell for Wealth</option>
          <option value="license">License or black market</option>
          <option value="issue">Faction requisition</option>
          <option value="market">Special purchases</option>
          <option value="valuation">Unlisted item value</option>
          <option value="hand">On-hand object</option>
          <option value="award">Adventure reward</option>
        </select>
      </label>
    </div>
    {method === 'local' && <LocalPrice />}
    {method === 'valuation' && <Valuation />}
    {['buy', 'sell', 'award'].includes(method) && <WealthTrade key={method} {...{ character, wealth, method, recordRoll, onSaveTrade }} />}
    {['issue', 'license'].includes(method) && <Requisitions key={method} {...{ character, method, recordRoll, onRoll }} />}
    {method === 'hand' && <OnHand character={character} recordRoll={recordRoll} />}
    {method === 'market' && <Market {...{ character, recordRoll }} />}
    <small>Add or remove the item separately in Gear. Record loan terms in Campaign &amp; notes.</small>
  </details>
}

function Valuation() {
  const [value, setValue] = useState('')
  const result = valuation(value)
  return <>
    <div className="gear-fields">
      <label>Estimated cost in Core dollars
        <input inputMode="decimal" value={value} onChange={e => setValue(e.target.value.trim())} />
      </label>
    </div>
    <p role="status">{!result ? 'Enter a nonnegative dollar amount without commas.' :
      result.aboveTable ? 'Above the Core table. Ask the GM to set the purchase DC.' :
        'Table cost $' + result.price.toLocaleString('en-US') + ' · Purchase DC ' + result.dc}</p>
    <small>GM estimate for unlisted equipment only. Caps and Trade Units have separate local values.
      Confirm the DC before using Buy with Wealth.</small>
  </>
}

function LocalPrice() {
  const [price, setPrice] = useState('')
  const [count, setCount] = useState('1')
  const amount = localPrice(price, number(count))
  return <>
    <div className="gear-fields">
      <label>Agreed unit price<input inputMode="decimal" value={price} onChange={e => setPrice(e.target.value.trim())} /></label>
      <label>Units purchased<input type="number" min="1" value={count} onChange={e => setCount(e.target.value)} /></label>
    </div>
    <p role="status">{amount ? 'Pay ' + amount + ' in the accepted currency.' : 'Enter a nonnegative price in the accepted currency and a positive whole quantity.'}</p>
    <small>Record payment in Campaign &amp; notes. For negotiated prices use Skills → Barter. Neither method deducts Wealth here.</small>
  </>
}

function WealthTrade({ character, wealth, method, recordRoll, onSaveTrade }) {
  const [status, setStatus] = useState('')
  function apply(amount, reason) {
    const updated = adjustWealth(character, amount, reason)
    if (!updated) return setStatus('Check the Wealth total before continuing.')
    const result = onSaveTrade(updated)
    setStatus('Last transaction · ' + reason + ' · Recorded Wealth ' + wealthBonus(character) + ' → ' + wealthBonus(updated) + '. ' + result)
  }
  if (!Number.isSafeInteger(wealth) || wealth < 0) return <p>Record a valid Wealth bonus first.</p>
  const reference = wealthReference(wealth, character.level)
  return <>
    <p>Current Wealth {wealth}{wealth !== wealthBonus(character) && ' · Recorded Wealth ' + wealthBonus(character)} · {reference.condition}</p>
    {reference.typical != null && <small>Typical Wealth at level {character.level} is +{reference.typical}. This is a comparison only.</small>}
    {method === 'award' ? <Award key={wealthBonus(character)} apply={apply} /> :
      <Exchange character={character} key={wealthBonus(character)} selling={method === 'sell'} {...{ wealth, apply, recordRoll }} />}
    <p role="status">{status}</p>
  </>
}

function Exchange({ character, selling, wealth, apply, recordRoll }) {
  const [dc, setDC] = useState('')
  const [help, setHelp] = useState(false)
  const [illegal, setIllegal] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [result, setResult] = useState(null)
  const spec = wealthCheck(character, help ? 2 : 0)
  const plan = selling ? sale(wealth, number(dc), illegal) : spec && purchase(wealth, number(dc), spec)
  const canHelp = plan && !selling && !plan.automatic && !plan.blocked
  const reason = (selling ? 'Sale' : 'Purchase') + ' · DC ' + dc

  function check(take) {
    const roll = (dice, label, modifier = 0) => recordRoll({ dice, label, modifier })
    const total = selling || plan.automatic ? null : take ? take + plan.modifier :
      recordRoll({ dice: '1d20', label: reason, ...spec })
    if (total !== null && !Number.isSafeInteger(total)) return
    if (total !== null && total < number(dc)) return setResult({ total, failed: true })
    const { dice, fixed } = plan.change
    const amount = fixed + (dice ? roll(dice, selling ? 'Wealth gain' : 'Wealth loss') : 0)
    setResult({ total, amount: selling ? amount : -Math.min(wealthBonus(character), amount) })
  }

  return <>
    <div className="gear-fields">
      <label>{selling ? 'Purchase DC when new' : 'Final purchase DC'}
        <input type="number" min="0" value={dc} disabled={!!result}
          onChange={e => { setDC(e.target.value); setHelp(false); setConfirmed(false) }} />
      </label>
    </div>
    {selling ? <>
      <label><input type="checkbox" checked={illegal} disabled={!!result}
        onChange={e => { setIllegal(e.target.checked); setConfirmed(false) }} /> Illegal sale</label>
      <small>Reported stolen goods and restricted items without a license cannot be sold legally.</small>
    </> : <>
      <small>Buy affordable items below DC 15 first. Allow travel for common goods.
        {plan && ' Less common goods usually take ' + dc + ' hours. Taking 20 takes twenty times as long.'}</small>
      {canHelp && <label><input type="checkbox" checked={help} disabled={!!result}
        onChange={e => setHelp(e.target.checked)} /> One helper succeeded (+2). Record 1 Wealth spent on their sheet.</label>}
    </>}
    {!plan ? <p>Enter a nonnegative whole DC.</p> : plan.blocked ?
      <p>At Wealth 0, DC 10 or higher is unavailable.</p> : <>
      <p><DiceText>{selling ? 'Sale value ' + plan.value + ' · Wealth gain ' :
        (plan.automatic ? 'Automatic success' : 'Need ' + plan.needed + ' on 1d20') + ' · Wealth loss on success '}</DiceText>
        <DiceText>{plan.change.formula}</DiceText></p>
      {!result && <>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
          {selling ? ' Working, undamaged item and ' + (illegal ? 'black market contact confirmed' : 'legal sale confirmed')
            : ' Stock, permission and shopping time confirmed'}</label>
        <button type="button" disabled={!confirmed} onClick={() => check(0)}>
          {selling ? 'Calculate gain' : plan.automatic ? 'Calculate loss' : 'Roll Wealth'}
        </button>
        {plan.canTake && [10, 20].map(n => <button type="button" key={n} disabled={!confirmed}
          onClick={() => check(n)}>Take {n}</button>)}
      </>}
      {result && <>
        <p role="status">{result.total != null && 'Check ' + result.total + ' · '}
          {result.failed ? 'Purchase failed. Repeat shopping time before retrying. At creation, wait for the first adventure and GM approval.'
            : 'Recorded Wealth ' + wealthBonus(character) + ' → ' + (wealthBonus(character) + result.amount)}</p>
        {!result.failed && result.amount !== 0 && <button type="button" onClick={() => apply(result.amount, reason)}>Apply Wealth change</button>}
        <button type="button" onClick={() => { setResult(null); setConfirmed(false); setHelp(false) }}>
          {result.failed ? 'Prepare retry' : 'Clear estimate'}
        </button>
      </>}
    </>}
  </>
}

function Award({ apply }) {
  const [level, setLevel] = useState('')
  const [combined, setCombined] = useState(true)
  const [count, setCount] = useState('1')
  const [extra, setExtra] = useState(false)
  const result = reward(number(level), number(count), combined)
  return <>
    <label><input type="checkbox" checked={combined} onChange={e => { setCombined(e.target.checked); setExtra(false) }} />
      Combined encounter level (halve and round down, minimum 1)</label>
    <div className="gear-fields">
      <label>{combined ? 'Combined level' : 'Single encounter level'}
        <input type="number" min="0" value={level} onChange={e => { setLevel(e.target.value); setExtra(false) }} />
      </label>
      <label>Party size<input type="number" min="1" value={count} onChange={e => { setCount(e.target.value); setExtra(false) }} /></label>
    </div>
    {result ? <>
      <p>Table level {result.lookup} · Award {result.total} · {result.share} each, {result.remainder} left to distribute.</p>
      {result.remainder > 0 && <label><input type="checkbox" checked={extra} onChange={e => setExtra(e.target.checked)} />
        GM assigns this hero one remaining point</label>}
      <button type="button" disabled={!result.share && !extra}
        onClick={() => apply(result.share + Number(extra), 'Adventure reward')}>Apply approved share to this hero</button>
    </> : <p>Enter whole levels and party size. The reward table covers levels 1–20.</p>}
  </>
}

function OnHand({ character, recordRoll }) {
  const [dc, setDC] = useState('')
  const [allowed, setAllowed] = useState(false)
  const [total, setTotal] = useState(null)
  const check = wealthCheck(character, -10)
  const valid = check && Number.isInteger(number(dc)) && number(dc) >= 0 && number(dc) <= 10
  return <>
    <div className="gear-fields">
      <label>Object purchase DC (0–10)
        <input type="number" min="0" max="10" value={dc} onChange={e => {
          setDC(e.target.value)
          setAllowed(false)
          setTotal(null)
        }} />
      </label>
    </div>
    <label><input type="checkbox" checked={allowed} onChange={e => { setAllowed(e.target.checked); setTotal(null) }} />
      During play, the GM confirms this mundane object could be here</label>
    <button type="button" disabled={!valid || !allowed} onClick={() =>
      setTotal(recordRoll({ dice: '1d20', label: 'On-hand object', ...check }))}>Roll Wealth at −10</button>
    <p role="status">{total != null && (total >= number(dc) ? 'On hand. ' : 'Unavailable. ')}
      No take 10 or 20. Wealth stays unchanged.</p>
  </>
}
