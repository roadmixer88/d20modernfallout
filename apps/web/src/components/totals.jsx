import React from 'react'
import { Disclosure } from './disclosure.jsx'

export function Breakdown({ rows, source }) {
  return (
    <>
      <dl className="breakdown">
        {rows.map(([label, value, id], index) => (
          <div key={id ?? 'row-' + index}><dt>{label}</dt><dd>{value ?? 'Not recorded'}</dd></div>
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
    <div className="total"><span>{label}</span><strong>{displayedValue}</strong>{actions}</div>
  )
}
