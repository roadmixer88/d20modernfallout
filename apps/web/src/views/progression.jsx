import { isCharm, missingCharmIndex, normalizeGender } from '../../../../packages/rules/gender.js'
import { GenderOptions } from '../components/gender-options.jsx'
import { campaignGenderRule, objectReadingBenefit } from '../../../../packages/compendium/gender.js'
import { featBenefit, talentBenefit, traitBenefit, withBenefit } from '../choice-benefits.js'
import React, { useMemo, useState } from 'react'
import { Disclosure } from '../components/disclosure.jsx'
import { Breakdown, Total } from '../components/totals.jsx'
import { useSharedCatalog } from '../catalog.js'
import { fetchRulesCatalog } from '../rules-catalog.js'
import { progressionCatalog } from '../../../../packages/compendium/advancement.js'
import { progressionState, recordExperience } from '../../../../packages/rules/advancement.js'
import { LevelPreview } from './level-preview.jsx'
import { Sidekick } from './sidekick.jsx'
import { sidekickGrant } from '../../../../packages/rules/sidekick.js'
import './progression.css'

function entries(rows = [], benefit) {
  return rows.length ? rows.map(({ name, option, details = [] }, index) => (
    <Disclosure key={name + index} label={name} summary={name === 'Charm' && !normalizeGender(option) ? 'Choice needed' : option}>
      <Breakdown rows={withBenefit(name === 'Charm' || name === 'Object Reading'
        ? details.filter(([label]) => label !== 'Benefit') : details,
        name === 'Object Reading' ? objectReadingBenefit : benefit?.(name))} />
      {name === 'Charm' && <p>{campaignGenderRule}</p>}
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

function RestoreCharm({ character, index, save }) {
  const [value, setValue] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const key = normalizeGender(value)
  const duplicate = key && character.talents.some(t => isCharm(t) && normalizeGender(t.option) === key)
  function restore(event) {
    event.preventDefault()
    if (!key || duplicate || !confirmed) return
    const talents = character.talents.map((talent, i) => i === index ? { ...talent, option: value.trim() } : talent)
    save({ ...character, talents }, 'Restored Charm (' + value.trim() + ').')
  }
  return <form className="level-change" onSubmit={restore}>
    <h3>Restore a missing Charm choice</h3>
    <p>This selection is inactive until you restore it. Choose a specific gender for the full bonus or All genders for half, rounded down (minimum +1). This costs no talent.</p>
    <label>Gender affected by Charm
      <input list="restore-genders" required value={value} onChange={event => {
        setValue(event.target.value)
        setConfirmed(false)
      }} />
    </label>
    <GenderOptions id="restore-genders" benefit />
    {duplicate && <p role="alert">You already have this Charm choice.</p>}
    <label className="level-verify">
      <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />
      GM confirmed this choice
    </label>
    <button disabled={!key || !!duplicate || !confirmed}>Restore Charm</button>
  </form>
}

function Experience({ character, catalog, save }) {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState('')
  const [add, setAdd] = useState(character.xp != null)
  const { xp, capped, error } = recordExperience(character, catalog, amount === '' ? null : Number(amount), add)
  if (!editing) return <button type="button" onClick={() => {
    setAmount('')
    setAdd(character.xp != null)
    setEditing(true)
  }}>Record XP</button>
  return <form className="level-xp" onSubmit={event => {
    event.preventDefault()
    if (error) return
    save({ ...character, xp }, number(xp) + ' XP recorded.')
    setEditing(false)
  }}>
    {character.xp != null && <select aria-label="XP entry" value={add ? 'add' : 'set'}
      onChange={event => setAdd(event.target.value === 'add')}>
      <option value="add">Add award</option><option value="set">Set total</option>
    </select>}
    <label>{add ? 'XP earned' : 'Total XP'} <input autoFocus required type="number" min={add ? 1 : 0}
      value={amount} onChange={event => setAmount(event.target.value)} /></label>
    <button className="creation-primary" disabled={!!error}>Save XP</button>
    <button type="button" onClick={() => setEditing(false)}>Cancel</button>
    <span role="status">{amount && (error ?? (number(xp) + ' XP total' +
      (capped ? ' · Capped at one level per award (Core PDF p. 40).' : '')))}</span>
  </form>
}

export function Progression({ character, rulesCatalog, loadRules = fetchRulesCatalog, onSaveProgression, onRoll }) {
  const [notice, setNotice] = useState('')
  const [includeAdvanced, setIncludeAdvanced] = useState(() => character.classes.some(c =>
    c.id && !c.id.endsWith('-hero')))
  function save(updated, message) {
    const status = onSaveProgression(updated)
    setNotice(message + ' ' + status)
    if (updated.level !== character.level) document.getElementById('section-heading')?.focus()
  }
  const rules = useSharedCatalog(rulesCatalog, loadRules, includeAdvanced)
  const catalog = useMemo(() => progressionCatalog(character, rules.items), [character, rules.items])
  const state = progressionState(character, catalog)
  const missing = missingCharmIndex(character)
  const grant = sidekickGrant(character)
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
        {onSaveProgression && <Experience key={character.level} character={character} catalog={catalog} save={save} />}
      </div>}
      {notice && <p role="status" className="level-change">{notice}</p>}
      {missing >= 0 && onSaveProgression && <RestoreCharm key={character.id + ':' + missing}
        character={character} index={missing} save={save} />}
      {grant && <Sidekick key={character.id} character={character} grant={grant} save={onSaveProgression && save} />}
      {character.mutationPoints != null && <p>Banked mutation points · {character.mutationPoints}</p>}
      <LevelPreview key={(character.id ?? 'sample') + character.level} character={character} catalog={catalog}
        state={state} advanced={advanced} onRoll={onRoll} save={onSaveProgression && save} />
      {!!character.advancementHistory?.length && <Disclosure label="Level history" summary={character.advancementHistory.length + ' saved'}>
        {character.advancementHistory.slice().reverse().map(entry => <p key={entry.level}>
          <strong>Level {entry.level} · {entry.className} {entry.classLevel}</strong> · {number(entry.xp)} XP
          {entry.increase && ' · +1 ' + entry.increase} · +{entry.hpGain} HP · +{entry.actionPoints} AP · {entry.skillPoints} skill points
        </p>)}
      </Disclosure>}
      <p className="source">Effective level sets the XP threshold. Character level sets feats, ability increases and rank caps.
        {!character.species && character.effectiveLevel == null && ' No species is recorded. The XP preview assumes no level adjustment.'}
        {' '}Core Rulebook · PDF pp. 19, 40–42 · Fallout campaign advancement rules</p>
      {benefits && <Disclosure label="Training" summary={'Rank caps ' + benefits.classSkillMaxRanks + ' / ' + benefits.crossClassSkillMaxRanks}>
        <Breakdown rows={[['Class skill cap', benefits.classSkillMaxRanks], ['Cross-class cap', benefits.crossClassSkillMaxRanks]]} />
        {(character.skills ?? []).some(s => s.ranks > 0) ? <Breakdown rows={character.skills.filter(s => s.ranks > 0)
          .map((s, index) => [s.name, s.ranks + ' ranks' + (s.classContext ? ' · ' + s.classContext : ''), index])} /> : <p>No ranks recorded.</p>}
      </Disclosure>}
      <div className="level-abilities">
        <section><h3>Feats</h3>{entries(character.feats, featBenefit)}</section>
        <section><h3>Talents</h3>{entries(character.talents, talentBenefit)}</section>
        <section><h3>Special abilities</h3>{entries(character.specialAbilities, traitBenefit)}</section>
        <section><h3>FX abilities</h3>
          {Object.keys(fx).length ? Object.entries(fx).map(([group, records]) =>
            <div key={group}><h4>{group}</h4>{entries(records)}</div>) : <p>None recorded.</p>}
        </section>
      </div>
    </section>
  )
}
