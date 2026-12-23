import { DiceText } from './inline-roll.jsx'
import React from 'react'
import { Disclosure } from './disclosure.jsx'

export function Breakdown({ rows, source }) {
  return (
    <>
      <dl className="breakdown">
        {rows.map(([label, value, id], index) => (
          <div key={id ?? 'row-' + index}><dt><DiceText>{label}</DiceText></dt><dd><DiceText>{value ?? 'Not recorded'}</DiceText></dd></div>
        ))}
      </dl>
      {source && <p className="source">Source · {source}</p>}
    </>
  )
}

export function Total({ stat, actions }) {
  const [label, value, rows] = stat
  const displayedValue = value ?? 'Not recorded'
  return rows ? (
    <Disclosure label={label} summary={displayedValue} actions={actions}>
      <Breakdown rows={rows} />
    </Disclosure>
  ) : (
    <div className="total"><span><DiceText>{label}</DiceText></span><strong><DiceText>{displayedValue}</DiceText></strong>{actions}</div>
  )
}
