import React, { useMemo, useState } from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Breakdown, Total } from '../components/totals.jsx'
import { useCatalog } from '../catalog.js'
import { fetchRulesCatalog } from '../rules-catalog.js'
import { progressionCatalog } from '../../../../packages/compendium/advancement.js'
import { progressionState } from '../../../../packages/rules/advancement.js'
import { LevelPreview } from './level-preview.jsx'
import './progression.css'

function entries(rows = []) {
  return rows.length ? rows.map(({ name, option, details = [] }, index) => (
    <Disclosure key={name + index} label={name} summary={option}>
      {details.length > 0 && <Breakdown rows={details} />}
    </Disclosure>
  )) : <p>None recorded.</p>
}

function fxGroup(fx) {
  const type = [fx.kind, fx.type, fx.option].join(' ')
  if (/arcane/i.test(type)) return 'Arcane spells'
  if (/divine/i.test(type)) return 'Divine spells'
  if (/psionic|power/i.test(type)) return 'Psionic powers'
  return 'Other FX'
}

const number = n => n == null ? null : n.toLocaleString('en-US')

export function Progression({ character, loadRules = fetchRulesCatalog }) {
  const [includeAdvanced, setIncludeAdvanced] = useState(false)
  const rules = useCatalog(includeAdvanced ? loadRules : undefined)
  const catalog = useMemo(() => progressionCatalog(character, rules.items), [character, rules.items])
  const state = progressionState(character, catalog)
  const { effective, remaining, threshold, benefits } = state
  const fx = Object.groupBy(character.fx ?? [], fxGroup)
  function requestAdvanced(event) {
    // The load or retry button disappears. Keep keyboard users in the preview.
    const planner = event.currentTarget.closest('.level-planner')
    const target = planner.querySelector('dialog input[type=search]') ?? planner.querySelector('.level-class-open') ?? planner
    target.focus()
    if (includeAdvanced) rules.retry()
    else setIncludeAdvanced(true)
  }
  const advanced = !includeAdvanced
    ? <button type="button" className="text-button" onClick={requestAdvanced}>Include advanced classes</button>
    : rules.status === 'error'
      ? <p role="alert">Advanced classes unavailable. <button type="button" onClick={requestAdvanced}>Retry</button></p>
      : rules.status === 'loading' ? <p role="status">Loading advanced classes…</p> : null
  return (
    <section className="panel progression" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Progression</h2>
      <div className="stats">
        <Total stat={['Character level', character.level]} />
        <Total stat={['Experience points', number(character.xp)]} />
        <Total stat={['Effective character level', effective]} />
        <Total stat={['Next XP threshold', number(threshold) ?? 'Unavailable']} />
      </div>
      {threshold != null && <div className="level-threshold">
        {remaining != null && <progress aria-label="Experience toward next level"
          value={Math.min(threshold, Math.max(0, character.xp))} max={threshold} />}
        <span>{remaining == null ? 'XP remaining unknown' : remaining ? number(remaining) + ' XP to go' : 'XP threshold reached'}</span>
      </div>}
      <LevelPreview key={character.id ?? 'sample'} character={character} catalog={catalog} state={state} advanced={advanced} />
      <p className="source">Effective level sets the XP threshold. Character level sets feats, ability increases and rank caps.
        {!character.species && character.effectiveLevel == null && ' No species is recorded. The XP preview assumes no level adjustment.'}
        {' '}Core Rulebook · PDF pp. 19, 40–42 · Fallout campaign advancement rules</p>
      {benefits && <Disclosure label="Training" summary={'Rank caps ' + benefits.classSkillMaxRanks + ' / ' + benefits.crossClassSkillMaxRanks}>
        <Breakdown rows={[['Class skill cap', benefits.classSkillMaxRanks], ['Cross-class cap', benefits.crossClassSkillMaxRanks]]} />
        {(character.skills ?? []).some(s => s.ranks > 0) ? <Breakdown rows={character.skills.filter(s => s.ranks > 0)
          .map((s, index) => [s.name, s.ranks + ' ranks' + (s.classContext ? ' · ' + s.classContext : ''), index])} /> : <p>No ranks recorded.</p>}
      </Disclosure>}
      <div className="level-abilities">
        <section><h3>Feats</h3>{entries(character.feats)}</section>
        <section><h3>Talents</h3>{entries(character.talents)}</section>
        <section><h3>Special abilities</h3>{entries(character.specialAbilities)}</section>
        <section><h3>FX abilities</h3>
          {Object.keys(fx).length ? Object.entries(fx).map(([group, records]) =>
            <div key={group}><h4>{group}</h4>{entries(records)}</div>) : <p>None recorded.</p>}
        </section>
      </div>
    </section>
  )
}
