import React from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Total } from '../components/totals.jsx'

export function Gear({ character, onNavigate }) {
  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Gear</h2>
      <Total stat={character.carriedWeight} />
      <h3>Inventory</h3>
      {character.inventory.length ? character.inventory.map(({ name, weight, equipment, note }) => (
        <Disclosure key={name} label={name} summary={weight}>
          {equipment ? (
            <button type="button" onClick={() => onNavigate('combat', `equipment-${equipment}`)}>
              View equipped details
            </button>
          ) : <p>{note ?? 'Not recorded'}</p>}
        </Disclosure>
      )) : <p>No inventory recorded.</p>}
    </section>
  )
}
