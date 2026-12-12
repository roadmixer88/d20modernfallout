import React from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Breakdown, Total } from '../components/totals.jsx'

function entries(rows) {
  return rows.length ? rows.map(({ name, option, details = [] }) => (
    <Disclosure key={name} label={name} summary={option}>
      {details.length > 0 && <Breakdown rows={details} />}
    </Disclosure>
  )) : <p>None recorded.</p>
}

export function Progression({ character }) {
  return (
    <section className="panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Progression</h2>
      <div className="stats">
        <Total stat={['Character level', character.level]} />
        {character.created && <Total stat={['Effective character level', character.effectiveLevel]} />}
        <Total stat={['Experience points', character.xp]} />
      </div>
      <h3>Classes</h3>
      <ul>{character.classes.map(({ name, levels }) => (
        <li key={name}>{name} · {levels} level{levels === 1 ? '' : 's'}</li>
      ))}</ul>
      <h3>Feats</h3>
      {entries(character.feats)}
      <h3>Talents</h3>
      {entries(character.talents)}
      <h3>Special abilities</h3>
      {entries(character.specialAbilities)}
      <h3>FX abilities</h3>
      {entries(character.fx)}
    </section>
  )
}
