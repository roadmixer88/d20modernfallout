import React, { useLayoutEffect, useRef, useState } from 'react'
import { basicClasses, startingBackgrounds, startingSpecies } from '../../../../packages/compendium/character-creation.js'
import { ABILITY_KEYS, POINT_BUY_BUDGET, POINT_BUY_COSTS, pointBuyTotal } from '../../../../packages/rules/character-creation.js'
import { abilityNames, buildCharacter, creationContext, initialDraft, startingChoiceProblems, stepProblem, steps } from '../character-creation.js'
import { StartingChoices } from './starting-choices.jsx'

function SelectField({ label, value, options, onChange, placeholder = 'Choose…' }) {
  return <label>{label}<select value={value} onChange={event => onChange(event.target.value)}>
    <option value="">{placeholder}</option>
    {options.map(name => <option key={name}>{name}</option>)}
  </select></label>
}

function Source({ record }) {
  return record && <p className="source">{record.sourcePdf}, PDF pp. {record.source.pdfPages.join(', ')}</p>
}

const stepTarget = index => ['identity', 'abilities', 'class', 'occupation'][index]
const withPrevious = (options, current) => current && !options.includes(current) ? [current, ...options] : options

export function CharacterCreation({ onCancel, onCreate }) {
  const [draft, setDraft] = useState(initialDraft)
  const [step, setStep] = useState(0)
  const [attempt, setAttempt] = useState(null)
  const [reviewEdit, setReviewEdit] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const heading = useRef(null)
  const errorSummary = useRef(null)
  const cancelControl = useRef(null)
  const context = creationContext(draft)
  const { heroClass, occupation, occupations, occupationSkills, purchases, skillSpent, stats, species } = context
  const spent = pointBuyTotal(draft.buy)
  const remaining = POINT_BUY_BUDGET - spent

  const errors = attempt?.step === step
    ? step === 4 ? startingChoiceProblems(draft, context)
      : { [stepTarget(step)]: stepProblem(step, draft, context) }
    : {}
  const errorEntries = Object.entries(errors).filter(([, message]) => message)
  const reviewProblems = step === 5 ? steps.slice(0, 5).map((_, index) => stepProblem(index, draft, context)) : []

  useLayoutEffect(() => {
    if (confirmCancel) cancelControl.current?.focus()
    else if (attempt?.step === step && errorSummary.current) errorSummary.current.focus()
    else heading.current?.focus()
  }, [step, attempt, confirmCancel])

  function update(changes) {
    setDraft(previous => ({ ...previous, ...changes }))
  }

  const set = key => value => update({ [key]: value })

  function goTo(index) {
    setAttempt(null)
    setStep(index)
  }

  function editReview(index) {
    setReviewEdit(true)
    goTo(index)
  }

  function advance(event) {
    event.preventDefault()
    const count = step === steps.length - 1 ? step : step + 1
    const invalid = steps.slice(0, count).findIndex((_, index) => stepProblem(index, draft, context))
    if (invalid !== -1) {
      setStep(invalid)
      setAttempt({ step: invalid })
    } else if (step === steps.length - 1) {
      onCreate(buildCharacter(draft, context))
    } else if (reviewEdit) {
      setReviewEdit(false)
      goTo(steps.length - 1)
    } else {
      goTo(step + 1)
    }
  }

  function input(label, key, props = {}) {
    return <label>{label}<input {...props} value={draft[key]} onChange={event => set(key)(event.target.value)} /></label>
  }

  function notes(label, key) {
    return <label>{label}<textarea rows={3} value={draft[key]} onChange={event => set(key)(event.target.value)} /></label>
  }

  return <main className="sheet creation">
    <p className="brand">d20 Modern Fallout</p>
    <h1>Create a character</h1>
    <ol className="creation-steps" aria-label="Creation steps">
      {steps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}>
        {index + 1}. {label}
      </li>)}
    </ol>
    <form className="panel" noValidate onSubmit={advance}>
      <h2 ref={heading} tabIndex={-1}>{steps[step]}</h2>
      {errorEntries.length > 0 && <div className="creation-error-summary" ref={errorSummary} tabIndex={-1} role="alert">
        <h3>Resolve these issues to continue</h3>
        <ul>{errorEntries.map(([target, message]) => <li key={target}>
          <a id={'creation-' + target + '-error'} href={'#creation-' + target} onClick={event => {
            event.preventDefault()
            document.getElementById('creation-' + target)?.focus()
          }}>{message}</a>
        </li>)}</ul>
      </div>}

      {step === 0 && <section id="creation-identity" tabIndex={-1} aria-describedby={errors.identity ? "creation-identity-error" : undefined}>
        <div className="creation-grid">
          {input('Character name', 'name', { required: true })}
          {input('Player name', 'player')}
          {input('Age in years', 'age', { type: 'number', min: 1 })}
          {input('Origin or home settlement', 'origin')}
          <SelectField label="Species" value={draft.species} options={startingSpecies.map(item => item.name)}
            onChange={species => species && set('species')(species)} />
          {draft.species === 'Human' && <SelectField label="Human background" value={draft.background}
            options={startingBackgrounds.map(item => item.name)}
            onChange={set('background')} />}
        </div>
        <label className="creation-check"><input type="checkbox" checked={draft.groundTransport}
          onChange={event => set('groundTransport')(event.target.checked)} />
          My origin includes ground transport experience</label>
        {notes('Appearance', 'appearance')}
        <Source record={(draft.species === 'Human' && startingBackgrounds.find(item => item.name === draft.background)) || species} />
      </section>}
      {step === 1 && <section id="creation-abilities" tabIndex={-1} aria-describedby={errors.abilities ? "creation-abilities-error" : undefined}>
        <fieldset className="creation-method">
          <legend>Generate ability scores</legend>
          {['buy', 'rolled'].map(method => <label key={method}>
            <input type="radio" name="ability-method" checked={draft.method === method}
              onChange={() => set('method')(method)} />
            {method === 'buy' ? '30-point buy' : 'Enter rolled scores'}
          </label>)}
        </fieldset>
        {draft.method === 'buy'
          ? <p className="creation-budget" role="status">
            <strong>{remaining < 0 ? `${-remaining} points over budget` : `${remaining} points available`}</strong>
            {' · '}{spent} spent · {POINT_BUY_BUDGET} total
          </p>
          : <p>Enter the six scores you rolled before applying species adjustments.</p>}
        <div className="creation-grid">
          {ABILITY_KEYS.map((key, index) => draft.method === 'buy'
            ? <label key={key}>{abilityNames[index]}
              <select value={draft.buy[key]} onChange={event => update({
                buy: { ...draft.buy, [key]: Number(event.target.value) },
              })}>
                {Object.entries(POINT_BUY_COSTS).map(([score, cost]) => <option key={score} value={score}>
                  {score} · {cost} {cost === 1 ? 'point' : 'points'}
                </option>)}
              </select>
            </label>
            : <label key={key}>{abilityNames[index]}<input type="number" min={3} max={18}
              value={draft.rolled[key] ?? ''} onChange={event => update({
                rolled: { ...draft.rolled, [key]: event.target.valueAsNumber || '' },
              })} /></label>)}
        </div>
        {draft.species === 'Super Mutant' && <>
          <p>Roll d100 once for Intelligence. On 1–10 use 1d6, on 11–20 subtract 1d4, on 21–85 subtract 2, and on 86–100 add 1d4.</p>
          {input('Intelligence after species roll', 'mutantIntelligence', { type: 'number', min: 1, max: 22 })}
        </>}
        {context.validScores && draft.species !== 'Human' && <p>Adjusted scores · {
          ABILITY_KEYS.map(key => key + ' ' + context.scores[key]).join(' / ')
        }</p>}
        <p className="source">d20 Modern Core Rulebook, PDF p. 16 · Campaign ruling FALLOUT-10</p>
      </section>}

      {step === 2 && <section id="creation-class" tabIndex={-1} aria-describedby={errors.class ? "creation-class-error" : undefined}>
        <div className="creation-grid">
          <SelectField label="First-level class" value={draft.className} options={basicClasses.map(item => item.name)}
            onChange={set('className')} />
          {heroClass && <SelectField label="Starting talent" value={draft.talent}
            options={withPrevious(heroClass.talents, draft.talent)} onChange={talent => update({ talent, talentOption: '' })} />}
          {context.talent?.choices?.[0]?.id === 'skill' && <SelectField label="Talent skill"
            value={draft.talentOption} options={withPrevious(context.talentSkills.map(skill => skill.name), draft.talentOption)}
            onChange={set('talentOption')} />}
          {context.talent?.choices?.[0]?.id === 'gender' && input('Gender affected by Charm', 'talentOption')}
        </div>
        {context.talent && <p>{context.talent.description}</p>}
        {stats && <p>Level 1 · {stats.maxHP} HP · {stats.skillPoints} skill points · Defense {stats.defense}</p>}
        {draft.talent === 'Linguist' && <p>Linguist requires three spoken languages. Record those in Starting choices.</p>}
        <Source record={heroClass} />
      </section>}
      {step === 3 && <section id="creation-occupation" tabIndex={-1} aria-describedby={errors.occupation ? "creation-occupation-error" : undefined}>
        {draft.species === 'Deathclaw'
        ? <p>Deathclaws start without an occupation.</p>
        : <>
          <SelectField label="Starting occupation" value={draft.occupation} options={withPrevious(occupations.map(item => item.name), draft.occupation)}
            onChange={name => {
              const next = occupations.find(item => item.name === name)
              update({
                occupation: name,
                occupationSkills: draft.occupationSkills.filter(skill => next?.skills.includes(skill)),
                occupationFeat: next?.feats.includes(draft.occupationFeat) ? draft.occupationFeat : '',
              })
            }} />
          {!draft.age && <p>Enter your character’s age in Identity &amp; origin to see age-gated occupations.</p>}
          {occupation && <>
            <p>{occupation.prerequisite} · Wealth bonus +{occupation.wealth} · Reputation bonus +{occupation.reputation}</p>
            {!!occupation.skillCount && <fieldset className="creation-options">
              <legend>Choose {occupation.skillCount} occupation skills ({draft.occupationSkills.length} selected)</legend>
              {draft.occupationSkills.filter(name => !occupationSkills.some(skill => skill.name === name)).map(name =>
                <button key={name} type="button" onClick={() => set('occupationSkills')(draft.occupationSkills.filter(skill => skill !== name))}>
                  Remove unavailable skill {name}
                </button>)}
              {occupationSkills.map(skill => <label key={skill.id}>
                <input type="checkbox" checked={draft.occupationSkills.includes(skill.name)}
                  disabled={draft.occupationSkills.length >= occupation.skillCount && !draft.occupationSkills.includes(skill.name)}
                  onChange={event => update({
                    occupationSkills: event.target.checked
                      ? [...draft.occupationSkills, skill.name]
                      : draft.occupationSkills.filter(name => name !== skill.name),
                  })} />
                {skill.name}{skill.classContext !== 'Cross-class' ? ' (+1 competence)' : ''}
              </label>)}
            </fieldset>}
            {!!occupation.feats.length && <SelectField label="Occupation bonus feat" value={draft.occupationFeat}
              options={withPrevious(occupation.feats.filter(Boolean), draft.occupationFeat)} onChange={set('occupationFeat')} />}
            <Source record={occupation} />
          </>}
        </>}
      </section>}

      {step === 4 && <StartingChoices draft={draft} context={context} update={update} problems={errors} />}

      {step === 5 && <>
        <div className="creation-review">
          {[
            ['Identity & origin', <p>{[draft.name, draft.species, draft.species === 'Human' && draft.background, draft.origin].filter(Boolean).join(' · ')}</p>],
            ['Ability scores', stats && <p>{ABILITY_KEYS.map(key => key + ' ' + stats.scores[key]).join(' · ')}</p>],
            ['First class', <><p>{draft.className} Hero 1 · {draft.talent}</p>
              {stats && <p>Effective level {stats.effectiveLevel} · {stats.hp} HP · Defense {stats.defense} · {stats.actionPoints} action points</p>}</>],
            ['Occupation', <p>{[occupation?.name || 'None', ...draft.occupationSkills].join(' · ')}</p>],
            ['Starting choices', <>
              <p>Traits · {draft.traits.filter(Boolean).join(', ') || 'None'}</p>
              <h4>Feats</h4>
              <ul>{context.feats.map(([name, source], index) => <li key={index}>{name} · {source === 'Starting feat' ? 'Chosen' : source}</li>)}</ul>
              <h4>Skill ranks</h4>
              {stats && <p>{skillSpent} of {stats.skillPoints} points spent</p>}
              <ul>{purchases.filter(skill => skill.ranks || skill.grantedRanks || skill.occupationBonus).map(skill =>
                <li key={skill.id}>{skill.name} · {skill.ranks} purchased · {skill.grantedRanks} granted
                  {skill.occupationBonus ? ' · +1 occupation competence' : ''}</li>)}</ul>
              <p>Languages · {draft.languages.trim() || (draft.species === 'Deathclaw' ? 'Deathclaw' : 'None recorded')}</p>
              <h4>Starting gear</h4>
              {context.startingGear?.packageName === draft.startingGear?.packageName && context.startingGear?.inventory.length > 0
                ? <ul>{context.startingGear.inventory.map((item, index) => <li key={index}>
                  {item.name}{item.quantity !== 1 && ` × ${item.quantity}`}
                  {item.capacity !== undefined && ` · ${item.loaded}/${item.capacity} loaded`}
                </li>)}</ul>
                : !draft.gear.trim() && <p>None recorded</p>}
              {draft.gear.trim() && <p>Additional gear · {draft.gear.trim()}</p>}
              <p>Starting Wealth · {stats?.wealth ?? 'None recorded'}</p>
            </>],
          ].map(([label, content], index) => <section className="creation-review-group" key={label}>
            <div className="creation-review-title">
              <h3>{label}</h3>
              <button className="text-button" type="button" onClick={() => editReview(index)}>Edit {label.toLowerCase()}</button>
            </div>
            {reviewProblems[index] && <p className="creation-error">{reviewProblems[index]}</p>}
            {content}
          </section>)}
        </div>
        <p>This saves the character as the active sheet.</p>
      </>}

      {confirmCancel && <section className="creation-cancel panel" role="group" aria-labelledby="creation-cancel-heading">
        <h3 id="creation-cancel-heading">Discard this draft?</h3>
        <p>You can keep editing or discard the unsaved choices.</p>
        <button ref={cancelControl} type="button" onClick={() => setConfirmCancel(false)}>Keep editing</button>
        <button type="button" onClick={onCancel}>Discard draft</button>
      </section>}
      <div className="creation-actions">
        <button type="button" onClick={() => draft === initialDraft ? onCancel() : setConfirmCancel(true)}>Cancel creation</button>
        {step > 0 && <button type="button" onClick={() => goTo(step - 1)}>Back</button>}
        <button className="creation-primary" type="submit">{step === steps.length - 1 ? 'Create character' : reviewEdit ? 'Return to review' : 'Continue'}</button>
      </div>
    </form>
  </main>
}
