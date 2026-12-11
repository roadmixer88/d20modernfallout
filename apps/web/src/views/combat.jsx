import React from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Breakdown, Total } from '../components/totals.jsx'

function equipment(rows) {
  return rows.length ? rows.map(({ id, name, summary, details }) => (
    <Disclosure key={id} id={`equipment-${id}`} label={name} summary={summary}>
      <Breakdown rows={details} />
    </Disclosure>
  )) : <p>None recorded.</p>
}

export function Combat({ character }) {
  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Combat</h2>
      <div className="stats">{character.combat.map(stat => <Total key={stat[0]} stat={stat} />)}</div>
      <h3 id="attacks" tabIndex={-1}>Attacks and weapons</h3>
      {equipment(character.attacks)}
      <h3 id="armor" tabIndex={-1}>Armor and protective items</h3>
      {equipment(character.armor)}
    </section>
  )
}
