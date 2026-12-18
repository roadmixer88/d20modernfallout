import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { creationContext } from '../character-creation.js'
import { skillOptions } from '../skill-options.js'
import { invalidSkillPurchase } from '../../../../packages/rules/character-creation.js'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import './skill-picker.css'

export function Budget({ context }) {
  const total = context.stats?.skillPoints ?? 0
  const remaining = total - context.skillSpent
  return <div role="status" className="rank-budget">
    <strong>{context.skillSpent} of {total} skill points spent</strong>
    <span className={remaining < 0 ? 'creation-error' : undefined}>
      {remaining < 0 ? -remaining + ' over budget' : remaining + ' remaining'}
    </span>
    <progress aria-label="Skill points spent" max={total || 1} value={context.skillSpent} />
  </div>
}

function RankControls({ skill, remaining, change }) {
  const { name, id, ranks, cost, limit, invalid, grantedRanks } = skill
  const choices = Array.from({ length: limit * cost + 1 }, (_, index) => index / cost)
  const allowed = value => value <= ranks || (value - ranks) * cost <= remaining
  const lower = choices.findLast(value => value < ranks)
  const higher = choices.find(value => value > ranks && allowed(value))
  return <div className="rank-controls">
    <div className="rank-buttons">
      <button type="button" aria-label={invalid && lower !== undefined ? 'Reduce ' + name + ' to ' + lower + ' ranks' : 'Refund one point from ' + name} disabled={lower === undefined}
        onClick={() => change(id, lower)}>−</button>
      <select aria-label={name + ' purchased ranks'} aria-invalid={invalid} aria-describedby={'allocation-' + id}
        value={ranks} onChange={event => {
          const value = Number(event.target.value)
          if (choices.includes(value) && allowed(value)) change(id, value)
        }}>
        {invalid && <option value={ranks}>{ranks} · adjust</option>}
        {choices.map(value => <option key={value} disabled={!allowed(value)} value={value}>{value}</option>)}
      </select>
      <button type="button" aria-label={invalid && higher !== undefined ? 'Increase ' + name + ' to ' + higher + ' ranks' : 'Spend one point on ' + name} disabled={higher === undefined}
        onClick={() => change(id, higher)}>+</button>
    </div>
    <small id={'allocation-' + id}>
      {ranks} purchased · {ranks + grantedRanks} total · {ranks * cost} pt
      <br />{limit ? 'Purchase limit ' + limit : 'No additional purchases'}
      {invalid && <span className="creation-error"> · Adjust ranks</span>}
      {skill.requirements && <span className={skill.needsRanks ? 'creation-error' : 'rank-met'}> · {skill.requirements}</span>}
    </small>
  </div>
}

function matches(skill, query, filter) {
  if (filter === 'attention') return skill.invalid || skill.needsRanks
  if (filter === 'assigned' && !skill.assigned) return false
  const crossClass = skill.classContext === 'Cross-class'
  if (filter === 'class' && crossClass) return false
  if (filter === 'cross' && !crossClass) return false
  if (query === 'class') return !crossClass
  if (query === 'cross') return crossClass
  return [skill.name, ...skill.searchTerms].some(term => term.toLowerCase().includes(query))
}

function startingOptions(draft) {
  const context = creationContext(draft)
  return { context, ...skillOptions(draft, context) }
}

export function RankEditor({ draft, onFinish, evaluate = startingOptions }) {
  const [ranks, setRanks] = useState(draft.ranks)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const search = useRef(null)
  const results = useRef(null)
  const lastControl = useRef(null)
  const { context, options, featWarnings } = useMemo(() =>
    evaluate({ ...draft, ranks }), [draft, ranks, evaluate])
  const remaining = (context.stats?.skillPoints ?? 0) - context.skillSpent
  const attention = context.unavailableRanks.length + options.filter(s => s.invalid || s.needsRanks).length
  const visible = options.filter(skill => matches(skill, query.trim().toLowerCase(), filter))
  function change(id, value) {
    lastControl.current = document.activeElement
    setRanks(previous => ({ ...previous, [id]: value }))
  }
  useLayoutEffect(() => {
    const control = lastControl.current
    if (control && !control.isConnected) search.current.focus()
    else if (control?.disabled) control.closest('.rank-buttons')?.querySelector('select')?.focus()
    lastControl.current = null
  }, [ranks])
  useLayoutEffect(() => { results.current.scrollTop = 0 }, [query, filter])
  function chooseFilter(value) {
    if (value === 'attention') setQuery('')
    setFilter(value)
  }
  return <OptionDialog title="Allocate skills" onFinish={apply => onFinish(apply ? ranks : null)}
    onKeyDown={event => { if (event.key === 'Enter' && event.target.type === 'search') event.preventDefault() }}>
    {apply => <>
      <div className="rank-editor">
        <div className="rank-filters">
          <label>Filter skills<input ref={search} type="search" aria-label="Filter skills" value={query}
            placeholder="Name or ability" onChange={event => {
              if (filter === 'attention') setFilter('all')
              setQuery(event.target.value)
            }} /></label>
          <label>Show<select value={filter} onChange={event => chooseFilter(event.target.value)}>
            <option value="all">All skills</option>
            <option value="class">Class</option>
            <option value="cross">Cross-class</option>
            <option value="assigned">Assigned</option>
            <option value="attention">Needs attention</option>
          </select></label>
        </div>
        <div className="rank-count" role="status">
          <span>{visible.length} of {options.length} skills</span>
          {(attention > 0 || featWarnings.length > 0) && <button type="button" className="text-button" onClick={() => {
            chooseFilter('attention')
            results.current.scrollTop = 0
            results.current.focus()
          }}>{attention ? attention + (attention === 1 ? ' needs attention' : ' need attention') : 'Check feat requirements'}</button>}
        </div>
        <div className="rank-results" ref={results} tabIndex={0} aria-label="Skill allocation results" role="region">
          {context.unavailableRanks.map(skill => <div key={skill.id} className="rank-unavailable">
            {skill.name} · {skill.ranks} purchased · unavailable
            <button type="button" onClick={() => change(skill.id, 0)}>Remove {skill.name} ranks</button>
          </div>)}
          {featWarnings.length > 0 && <ul className="rank-warnings" aria-label="Feat requirements">
            {featWarnings.map(message => <li key={message}>{message}</li>)}
          </ul>}
          <CharacterOptions compact embedded title="Available skill ranks" options={visible}
            emptyMessage={filter === 'attention' ? 'No further eligible skills need correction.' : 'No skills match. Try another name or filter.'}
            renderDetails={skill => skill.details.map(([label, value]) => <p key={label}><strong>{label}</strong> · {value}</p>)}
            renderControls={skill => <RankControls skill={skill} remaining={remaining} change={change} />} />
        </div>
      </div>
      <div className="rank-footer">
        <Budget context={context} />
        <button type="button" className="creation-primary" onClick={apply}>Apply ranks</button>
      </div>
    </>}
  </OptionDialog>
}

export function SkillPicker({ draft, context, update }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const assigned = context.purchases.filter(skill => skill.ranks || skill.grantedRanks || skill.occupationBonus)
  const issues = [...context.unavailableRanks, ...context.purchases.filter(invalidSkillPurchase)]
  return <div className="rank-summary">
    <div className="rank-footer">
      <Budget context={context} />
      <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {context.skillSpent || issues.length ? 'Edit ranks' : 'Allocate skills'}
      </button>
    </div>
    {issues.length > 0 && <p className="creation-error">Review purchases ({issues.length}) · {issues.map(skill => skill.name).join(', ')}</p>}
    {assigned.length > 0 && <table aria-label="Assigned skills">
      <thead><tr><th>Skill</th><th>Bought</th><th>Granted</th><th>Total</th></tr></thead>
      <tbody>{assigned.map(skill => <tr key={skill.id}>
        <th scope="row">{skill.name}{skill.occupationBonus > 0 && <small> +1 occupation competence</small>}</th>
        <td>{skill.ranks}</td><td>{skill.grantedRanks}</td><td>{skill.ranks + skill.grantedRanks}</td>
      </tr>)}</tbody>
    </table>}
    {open && <RankEditor draft={draft} onFinish={ranks => {
      if (ranks) update({ ranks })
      setOpen(false)
      trigger.current.focus()
    }} />}
  </div>
}
