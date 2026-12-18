import React, { useState } from 'react'
import { marketPrice, mastercraftPrice, robotCeiling } from '../../../../packages/rules/market.js'

const number = value => value === '' ? NaN : Number(value)

export function Market({ recordRoll }) {
  const [method, setMethod] = useState('grade')
  const [base, setBase] = useState('')
  const [grade, setGrade] = useState('1')
  const [local, setLocal] = useState('')
  const [item, setItem] = useState('')
  const [exception, setException] = useState('')
  const [average, setAverage] = useState('')
  const [die, setDie] = useState(null)
  const input = (label, name, value, update) => <label>{label}
    <input name={name} type="number" min="0" value={value} onChange={e => {
      update(e.target.value)
      setDie(null)
    }} />
  </label>
  const gradeDC = mastercraftPrice(number(base), number(grade))
  const price = marketPrice(number(base), number(local), number(item), exception)
  const ceiling = robotCeiling(number(base), number(average), die)
  const canRoll = !!robotCeiling(number(base), number(average), 20)
  return <div className="market-preview">
    <div className="gear-fields">
      <label>Special purchase
        <select name="pricing" value={method} onChange={e => {
          setMethod(e.target.value)
          setDie(null)
          setBase('')
        }}>
          <option value="grade">Mastercraft</option>
          <option value="pl">Optional Future market</option>
          <option value="robot">Robot design ceiling</option>
        </select>
      </label>
      {input('Listed purchase DC', 'base', base, setBase)}
      {method === 'grade' && <label>Custom bonus
        <select name="grade" value={grade} onChange={e => setGrade(e.target.value)}>
          <option value="0">Already included</option>
          {[1, 2, 3].map(n => <option key={n} value={n}>+{n}</option>)}
        </select>
      </label>}
      {method === 'pl' && <>
        {input('Local market PL', 'local', local, setLocal)}
        {input('Item PL', 'item', item, setItem)}
        <label>Price exception
          <select name="exception" value={exception} onChange={e => setException(e.target.value)}>
            <option value="">Individual purchase</option>
            <option value="routine">Routine technology by GM ruling</option>
            <option value="antique">Valuable antique (older item)</option>
          </select>
        </label>
      </>}
      {method === 'robot' && input('Party average Wealth', 'average', average, setAverage)}
    </div>
    {method === 'grade' && <p role="status">{gradeDC == null ? 'Enter a nonnegative whole DC.' :
      'Purchase DC ' + gradeDC + ' if available. Confirm custom work with the GM.'}</p>}
    {method === 'pl' && <>
      <p role="status">{!price ? 'Enter nonnegative whole numbers for the DC and both PLs.' : price.permission ?
        'More than one PL ahead. Confirm permission and price with the GM.' :
        'Comparison DC ' + price.dc + (price.dc < 0 ? ' · Confirm the minimum DC with the GM.' : '')}</p>
      {price && <p>{Number(item) > 7 ? 'Outside the 2277 ceiling. Reference only.' :
        Number(item) === 7 ? 'Requires a GM-approved named prototype.' :
        Number(item) === 6 ? 'Requires faction stock, a vault or rare salvage.' : 'Confirm local availability.'}</p>}
    </>}
    {method === 'robot' && <>
      <p>GM reference only. Robot heroes are outside the 2277 player roster. No Wealth is spent. No take 20.</p>
      <button type="button" disabled={!canRoll} onClick={() => setDie(10)}>Take 10 for design</button>
      <button type="button" disabled={!canRoll} onClick={() =>
        setDie(recordRoll({ label: 'Robot design die', dice: '1d20', modifier: 0 }))}>Roll design die</button>
      {ceiling && <p role="status">Wealth check {ceiling.total} · {ceiling.allowed ?
        'Design within ceiling.' : 'Downgrade the design to DC ' + ceiling.total + ' or less.'}</p>}
    </>}
  </div>
}
