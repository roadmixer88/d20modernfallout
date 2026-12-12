import React, { useId, useLayoutEffect, useRef, useState } from 'react'
import { startingFeats } from '../../../../packages/compendium/character-creation.js'
import { parseStartingFeat, startingFeatDetails } from '../../../../packages/rules/starting-feats.js'
import { StartingGear } from './starting-gear.jsx'

const featNames = [...new Set(startingFeats.map(feat => feat.name))]
const featSlots = [
  ['featOne', 'Starting feat 1'],
  ['featTwo', 'Starting feat 2'],
  ['featThree', 'Additional feat from Fear the Reaper'],
]

function ChoiceSection({ id, title, problem, children }) {
  return <section className="creation-choice-section" aria-labelledby={id} aria-describedby={problem ? id + '-error' : undefined}>
    <h3 id={id} tabIndex={-1} aria-describedby={problem ? id + '-error' : undefined}>{title}</h3>
    {children}
  </section>
}

function Options({ label, value, names, placeholder = 'Choose…', onChange, ...props }) {
  const unavailable = value && !names.includes(value)
  return <label>{label}<select {...props} value={value} onChange={event => onChange(event.target.value)}>
    <option value="">{placeholder}</option>
    {unavailable && <option value={value}>{value} · unavailable</option>}
    {names.map(name => <option key={name}>{name}</option>)}
  </select></label>
}

function FeatRequirements({ details, compact = false, id, summaryProblem }) {
  const { feat, requirements, unmet } = details
  if (!feat) return null
  const missing = unmet.filter(message => message !== summaryProblem)
  return <div className="creation-feat-requirements" id={id}>
    {!compact && <p>{requirements.length ? 'Requires ' + requirements.join(', ') : 'No prerequisites.'}</p>}
    {!!missing.length && <p className="creation-error">Missing or unavailable · {missing.join(', ')}</p>}
    {compact && !unmet.length && <p>Available</p>}
    <details>
      <summary>Rules reference</summary>
      {compact && <p>{requirements.length ? 'Requires ' + requirements.join(', ') : 'No prerequisites.'}</p>}
      {(feat.description || feat.rulesText) && <p>{feat.description || feat.rulesText}</p>}
      <p className="source">{feat.sourcePdf}, PDF {feat.source.pdfPages.length === 1 ? 'p.' : 'pp.'} {feat.source.pdfPages.join(', ')}</p>
    </details>
  </div>
}

function FeatParameters({ label, details, onChange }) {
  const parameter = details?.parameter
  if (!parameter) return null
  const selectedOptions = details.selectedOptions ?? []
  const count = parameter.count ?? 1
  function choose(index, option) {
    const values = selectedOptions.slice(0, index)
    if (option) {
      values.push(option)
      values.push(...selectedOptions.slice(index + 1).filter(value => value.toLowerCase() !== option.toLowerCase()))
    }
    onChange(details.feat.name + (values.length ? ' (' + values.join(', ') + ')' : ''))
  }
  return <div className="creation-grid">
    {Array.from({ length: count }, (_, index) => {
      const value = parameter.options.find(option => option.toLowerCase() === selectedOptions[index]) ?? selectedOptions[index] ?? ''
      const otherValues = selectedOptions.filter((_, position) => position !== index)
      return <Options key={index} label={label + ' ' + parameter.label + (count > 1 ? ' ' + (index + 1) : '')}
        names={parameter.options.filter(option => !otherValues.includes(option.toLowerCase()))}
        value={value} disabled={index > selectedOptions.length} onChange={option => choose(index, option)} />
    })}
  </div>
}

function FeatPicker({ label, value, onChange, detailsFor, invalid }) {
  const [browsing, setBrowsing] = useState(false)
  const field = useRef(null)
  const opener = useRef(null)
  const id = useId()
  const selected = value.trim() ? detailsFor(value) : null

  function finishBrowse(name) {
    if (name) onChange(name)
    setBrowsing(false)
    if (name) field.current?.focus()
    else opener.current?.focus()
  }

  return <div className="creation-feat-picker">
    <label>{label}<input ref={field} type="search" id={id} list="starting-feats" value={value}
      aria-invalid={Boolean(selected?.unmet.length || invalid && !selected?.feat)}
      aria-describedby={id + '-help' + (selected?.feat ? ' ' + id + '-requirements' : '')}
      onChange={event => onChange(event.target.value)} /></label>
    <p id={id + '-help'} className="source">Type a feat name for suggestions, or browse the list to compare requirements.</p>
    <button ref={opener} type="button" aria-haspopup="dialog"
      onClick={() => setBrowsing(true)}>Browse {label.toLowerCase()}</button>
    <FeatParameters label={label} details={selected} onChange={onChange} />
    {selected?.feat && <FeatRequirements details={selected} id={id + '-requirements'} summaryProblem={invalid} />}
    {browsing && <FeatBrowser label={label} detailsFor={detailsFor} onFinish={finishBrowse} />}
  </div>
}

function FeatBrowser({ label, detailsFor, onFinish }) {
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState(8)
  const modal = useRef(null)
  const searchField = useRef(null)
  const selection = useRef('')
  const title = useId()
  const matches = featNames.filter(name => name.toLowerCase().includes(search.trim().toLowerCase()))

  useLayoutEffect(() => {
    modal.current.showModal()
    searchField.current.focus()
  }, [])

  return <dialog ref={modal} className="creation-feat-browser panel" aria-labelledby={title}
    onClose={() => onFinish(selection.current)} onKeyDown={event => {
      if (event.key === 'Enter' && event.target === searchField.current) event.preventDefault()
    }}>
    <div className="creation-feat-modal-header">
      <h3 id={title}>Browse {label.toLowerCase()}</h3>
      <button type="button" onClick={() => modal.current.close()}>Close</button>
    </div>
    <div className="creation-feat-modal-content">
      <label>{'Search ' + label.toLowerCase() + ' options'}<input ref={searchField} type="search" value={search}
        onChange={event => { setSearch(event.target.value); setShown(8) }} /></label>
      <p role="status">{matches.length} matching feats</p>
      <ul>
        {matches.slice(0, shown).map(name => <li key={name}>
          <button type="button" onClick={() => {
            selection.current = name
            modal.current.close()
          }}>Choose {name}</button>
          <FeatRequirements details={detailsFor(name)} compact />
        </li>)}
      </ul>
      {matches.length > shown && <button type="button" onClick={() => setShown(shown + 8)}>Show more feats</button>}
    </div>
  </dialog>
}

export function StartingChoices({ draft, context, update, problems = {} }) {
  const [skillQuery, setSkillQuery] = useState('')
  const [assignedOnly, setAssignedOnly] = useState(false)
  const { purchases, skillSpent, stats, feats, unavailableRanks = [] } = context
  const slots = featSlots.slice(0, context.extraFeat ? 3 : 2)
  const pickedFeats = slots.filter(([key]) => draft[key].trim() && parseStartingFeat(draft[key]).feat).length
  const pickedRows = feats.map((row, index) => ({ row, index })).filter(({ row }) => row[1] === 'Starting feat')
  const grantedFeats = feats.map(([name, source], index) => ({ name, source, index }))
    .filter(({ source }) => source !== 'Starting feat')
  const goodNaturedSelection = parseStartingFeat(draft.goodNaturedFeat ?? '').feat?.name ?? draft.goodNaturedFeat
  const search = skillQuery.trim().toLowerCase()
  const matches = purchases.filter(skill => {
    if (assignedOnly && !skill.ranks && !skill.grantedRanks && !skill.occupationBonus) return false
    if (search === 'class') return skill.cost === 1
    if (search === 'cross') return skill.cost === 2
    return skill.name.toLowerCase().includes(search)
  })

  const set = key => value => update({ [key]: value })
  const notes = (label, key) => <label>{label}<textarea rows={3} value={draft[key]}
    onChange={event => set(key)(event.target.value)} /></label>

  function detailsFor(value, excludeIndex) {
    return startingFeatDetails(value, {
      feats, occupation: context.occupation?.name, excludeIndex, featAllowed: context.featAllowed,
      character: { species: draft.species, className: draft.className, stats, purchases },
    })
  }

  const exchangeIndex = feats.findIndex(([, source]) => source === 'Good Natured')
  const exchangeDetails = context.goodNatured && draft.goodNaturedFeat
    ? detailsFor(draft.goodNaturedFeat, exchangeIndex) : null

  return <>
    <ChoiceSection id="creation-traits" title="Traits" problem={problems.traits}>
      <div className="creation-grid">
        {[0, 1].map(index => <Options key={index} label={'Fallout trait ' + (index + 1) + ' (optional)'}
          value={draft.traits[index] ?? ''} placeholder="None"
          names={context.allowedTraits.map(trait => trait.name).filter(name => draft.traits[1 - index] !== name)}
          aria-describedby={problems.traits ? 'creation-traits-error' : undefined}
          onChange={value => {
            const traits = [...draft.traits]
            traits[index] = value
            set('traits')(traits)
          }} />)}
        {context.goodNatured && <Options label="Good Natured feat exchange" value={goodNaturedSelection}
          names={context.goodNaturedFeats} placeholder="Keep Simple Weapons Proficiency" onChange={set('goodNaturedFeat')} />}
        {draft.traits.includes('Tech Wizard') && <Options label="Tech Wizard skill" value={draft.techWizardSkill}
          names={context.techWizardSkills} required onChange={set('techWizardSkill')}
          aria-describedby={problems.traits ? 'creation-traits-error' : undefined}
          aria-invalid={Boolean(problems.traits && !context.techWizardSkills.includes(draft.techWizardSkill))} />}
      </div>
      {context.goodNatured && <>
        <p>Good Natured can trade Simple Weapons Proficiency for a listed feat. Fallout d20 Rules, PDF p. 15.</p>
        <FeatParameters label="Good Natured feat" details={exchangeDetails} onChange={set('goodNaturedFeat')} />
        {exchangeDetails?.feat && <FeatRequirements details={exchangeDetails} />}
      </>}
      {draft.traits.includes('Tech Wizard') && <p>Tech Wizard adds +2 to the selected skill. Distinguishing details beyond 30 feet requires a DC 15 Intelligence check. Fallout d20 Rules, PDF p. 16.</p>}
    </ChoiceSection>

    <ChoiceSection id="creation-skills" title="Skills and languages" problem={problems.skills}>
      {draft.species === 'Human' && draft.background === 'Reaver' && <Options label="Intelligence skill granted by Reaver"
        value={draft.reaverSkill} names={purchases.filter(skill => skill.ability === 'INT').map(skill => skill.name)}
        onChange={set('reaverSkill')} />}
      <p id="creation-skill-budget" className="creation-budget" role="status">
        <strong>{skillSpent} of {stats?.skillPoints ?? 0} skill points spent</strong>
        {' · '}{skillSpent > (stats?.skillPoints ?? 0)
          ? (skillSpent - stats.skillPoints) + ' over budget' : ((stats?.skillPoints ?? 0) - skillSpent) + ' remaining'}
      </p>
      <p id="creation-skill-cost">Class skills cost 1 point per rank. Cross-class skills cost 1 point per half rank.</p>
      <label>Filter skills<input type="search" value={skillQuery} aria-describedby="creation-skill-filter-help"
        onChange={event => setSkillQuery(event.target.value)} /></label>
      <p className="source" id="creation-skill-filter-help">
        Search by skill name, or type <strong>class</strong> for class skills or <strong>cross</strong> for cross-class skills. Capitalization doesn’t matter.
      </p>
      <label className="creation-check"><input type="checkbox" checked={assignedOnly}
        onChange={event => setAssignedOnly(event.target.checked)} />Show skills with ranks or occupation bonuses</label>
      <p><a href="#creation-feats">Jump to feats</a></p>
      {!!unavailableRanks.length && <ul aria-label="Skills that need attention">
        {unavailableRanks.map(({ id, name, ranks }) => <li key={id}>
          {name} · {ranks} purchased · unavailable
          {' '}<button type="button" onClick={() => set('ranks')({ ...draft.ranks, [id]: 0 })}>Remove {name} ranks</button>
        </li>)}
      </ul>}
      <div role="group" className="creation-ranks creation-ranks-inline" aria-label="Available skill ranks"
        aria-describedby="creation-skill-cost">
        {matches.length === 0 && <p role="status">No skills match.</p>}
        {matches.map(skill => {
          const cap = Math.max(0, skill.cap - skill.grantedRanks)
          const invalid = skill.ranks > cap || !Number.isInteger(skill.ranks * skill.cost)
          const hint = 'creation-rank-' + skill.id
          return <label key={skill.id}>
            <span>{skill.name}<small id={hint}>{skill.classContext} · cap {skill.cap}
              {skill.grantedRanks ? ' · ' + skill.grantedRanks + ' granted' : ''}
              {skill.occupationBonus ? ' · +1 occupation competence' : ''}
              {invalid && ' · adjust the purchased ranks for this class or origin'}
            </small></span>
            <select value={skill.ranks} aria-label={skill.name + ' purchased ranks'}
              aria-invalid={invalid} aria-describedby={problems.skills ? hint + ' creation-skills-error' : hint}
              onChange={event => set('ranks')({ ...draft.ranks, [skill.id]: Number(event.target.value) })}>
              {invalid && <option value={skill.ranks}>{skill.ranks} · unavailable</option>}
              {Array.from({ length: cap * skill.cost + 1 }, (_, index) => <option key={index}>{index / skill.cost}</option>)}
            </select>
          </label>
        })}
      </div>
      <div className="creation-grid">
        {notes('Spoken languages (one per line)', 'languages')}
        {notes('Languages you read and write (one per line)', 'literacy')}
      </div>
      <p className="source">Confirm language training costs and availability with your GM before recording trained languages.</p>
    </ChoiceSection>

    <ChoiceSection id="creation-feats" title="Feats" problem={problems.feats}>
      <p role="status"><strong>{pickedFeats} of {slots.length} starting feat slots filled</strong></p>
      {!!grantedFeats.length && <ul aria-label="Granted and occupation feats">
        {grantedFeats.map(({ name, source, index }) => <li key={index}>
          {name} · {source}
          {source === context.occupation?.name && <FeatRequirements details={detailsFor(name, index)} />}
        </li>)}
      </ul>}
      <datalist id="starting-feats">
        {featNames.filter(context.featAllowed).map(name => <option key={name} value={name} />)}
      </datalist>
      <div className="creation-grid">
        {slots.map(([key, label], index) => {
          const priorPicks = slots.slice(0, index).filter(([prior]) => draft[prior].trim()).length
          const excludeIndex = draft[key].trim() ? pickedRows[priorPicks]?.index : undefined
          return <FeatPicker key={key} label={label} value={draft[key]} onChange={set(key)}
            invalid={problems.feats} detailsFor={value => detailsFor(value, excludeIndex)} />
        })}
      </div>
    </ChoiceSection>

    <ChoiceSection id="creation-details" title="Other details" problem={problems.details}>
      <StartingGear draft={draft} update={update} />
      <div className="creation-grid">
        {notes('Additional GM-approved gear (one item per line)', 'gear')}
        <label>Starting Wealth 2d4 roll (optional)
          <input type="number" min={2} max={8} value={draft.wealthRoll}
            onChange={event => set('wealthRoll')(event.target.value)} />
        </label>
        {notes('Allegiances (one per line)', 'allegiance')}
      </div>
      {notes('Notes and GM rulings', 'notes')}
    </ChoiceSection>
  </>
}
