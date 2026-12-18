import React, { useState } from 'react'
import { barterQuote, merchantOffer, wealthTrade } from '../../../../packages/rules/barter.js'

export function Barter() {
  const [method, setMethod] = useState('check')
  const [price, setPrice] = useState('')
  const [buyer, setBuyer] = useState('')
  const [seller, setSeller] = useState('')
  const [attitude, setAttitude] = useState('')
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [diplomacy, setDiplomacy] = useState('')
  const trade = wealthTrade(first, second, diplomacy)
  const result = barterQuote(price, buyer, seller)
  const offer = merchantOffer(price, attitude)
  return <fieldset className="barter-preview" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
    <legend>Trade estimate</legend>
    <p>Confirm stock, permission and local values with the GM. Choose one method. Trade Units alone do not change the rules.</p>
    <div className="gear-fields">
      <label>Method
        <select value={method} onChange={e => setMethod(e.target.value)}>
          <option value="check">Fallout Barter</option>
          <option value="attitude">Merchant attitude</option>
          <option value="wealth">Opposed Wealth</option>
        </select>
      </label>
      {method !== 'wealth' && <label>Local asking price or TU
        <input inputMode="decimal" value={price} onChange={e => setPrice(e.target.value.trim())} />
      </label>}
      {method === 'check' && <>
        <label>Buyer final total<input type="number" value={buyer} onChange={e => setBuyer(e.target.value)} /></label>
        <label>Seller final total<input type="number" value={seller} onChange={e => setSeller(e.target.value)} /></label>
      </>}
      {method === 'attitude' && <label>Merchant attitude
        <select value={attitude} onChange={e => setAttitude(e.target.value)}>
          <option value="">Choose attitude</option>
          <option>Indifferent</option><option>Friendly</option><option>Helpful</option>
          <option value="Parity">Needed goods at parity (GM approved)</option>
        </select>
      </label>}
      {method === 'wealth' && <>
        <label>First Wealth total before Diplomacy<input type="number" value={first} onChange={e => setFirst(e.target.value)} /></label>
        <label>Second Wealth total before Diplomacy<input type="number" value={second} onChange={e => setSecond(e.target.value)} /></label>
        <label>Diplomacy winner
          <select value={diplomacy} onChange={e => setDiplomacy(e.target.value)}>
            <option value="">No bonus</option>
            <option value="first">First trader +2</option>
            <option value="second">Second trader +2</option>
          </select>
        </label>
      </>}
    </div>
    {method === 'check' && <small>Offer comparable value. Roll Barter once per side, 20 minutes per attempt.
      No take 10 or 20. Decline or retry if needed.</small>}
    <p role="status">
      {method === 'wealth' && (!trade ? 'Enter both whole Wealth totals.' : trade.loser
        ? trade.left + ' vs ' + trade.right + ' · Both receive goods. ' + trade.loser + ' trader reduces Wealth by 1.'
        : 'Resolve the tied Wealth checks with the GM.')}
      {method === 'attitude' && (offer !== undefined ? 'Offer goods worth ' + offer + ' in the same units.' : 'Enter the value and choose an attitude.')}
      {method === 'check' && (result?.tie ? 'Tie. Compare Charisma scores, then reroll if still tied. Confirm any zero-margin adjustment with the GM.'
        : result ? result.winner + ' wins by ' + result.margin + ' · ' + result.adjustment + '% · Base quote ' + result.amount
        : 'Enter a nonnegative price and both whole check totals.')}
    </p>
    <small>{method === 'check' && 'Apply special percentage benefits separately. '}
      Settle fractions with the GM. Record the exchange once.</small>
  </fieldset>
}
