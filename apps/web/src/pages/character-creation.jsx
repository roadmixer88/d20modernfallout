import React, { useLayoutEffect, useRef, useState } from 'react'
import { livingAnatomyGrant } from '../../../../packages/rules/passives.js'
import { startingBackgrounds } from '../../../../packages/compendium/character-creation.js'
import { SpeciesPicker } from './species-picker.jsx'
import { BackgroundPicker, backgroundSummary } from './background-picker.jsx'
import { speciesStats } from '../species-change.js'
import { ABILITY_KEYS, POINT_BUY_BUDGET, POINT_BUY_COSTS, pointBuyTotal } from '../../../../packages/rules/character-creation.js'
import { abilityNames, buildCharacter, creationContext, initialDraft, occupationFeatOptions, pendingIntelligence, startingChoiceProblems, stepProblem, steps } from '../character-creation.js'
import { StartingChoices } from './starting-choices.jsx'
import { OccupationPicker, OccupationReview } from './occupation-picker.jsx'
import { ClassPicker, ClassReview } from './class-picker.jsx'
import { CharacterOptions } from '../components/character-options.jsx'
import { SkillSpecialization } from './skill-specialization.jsx'
import { OccupationSkills } from './occupation-skills.jsx'

function Source({ record }) {
  return record && <p className="source">{record.sourcePdf}, PDF pp. {record.source.pdfPages.join(', ')}</p>
}

function OccupationFeats({ draft, context, onChange }) {
  const { occupation } = context
  const options = occupationFeatOptions(draft, context)
  const selected = options.find(option => option.name === context.activeOccupationFeat)
  return <>
    {draft.occupationFeat && !selected && <p role="status" className="source">
      {draft.occupationFeat} is inactive for {occupation.name}.
      {options.length > 0 && ' Choose a replacement below.'}
      <button type="button" className="text-button" onClick={() => onChange('')}>Remove inactive feat</button>
    </p>}
    {options.length > 0 && <CharacterOptions key={occupation.id} compact title="Occupation bonus feat"
      description="Choose one. Expand a feat to see its requirements and benefit."
      options={options} selectedId={selected?.id} onSelect={option => onChange(option.name)} />}
  </>
}

const stepTarget = index => ['identity', 'abilities', 'class', 'occupation'][index]

export function CharacterCreation({ onCancel, onCreate }) {
  const [draft, setDraft] = useState(initialDraft)
  const [step, setStep] = useState(0)
  const [attempt, setAttempt] = useState(null)
  const [reviewEdit, setReviewEdit] = useState(false)
  const heading = useRef(null)
  const errorSummary = useRef(null)
  const context = creationContext(draft)
  const { heroClass, occupation, purchases, skillSpent, species } = context
  const stats = step === 5 && speciesStats(draft, context)
  const spent = pointBuyTotal(draft.buy)
  const remaining = POINT_BUY_BUDGET - spent

  const errors = attempt?.step === step
    ? step === 4 ? startingChoiceProblems(draft, context)
      : { [stepTarget(step)]: stepProblem(step, draft, context) }
    : {}
  const errorEntries = Object.entries(errors).filter(([, message]) => message)
  const reviewProblems = step === 5 ? steps.slice(0, 5).map((_, index) => stepProblem(index, draft, { ...context, stats })) : []

  useLayoutEffect(() => {
    if (attempt?.step === step && errorSummary.current) errorSummary.current.focus()
    else heading.current?.focus()
  }, [step, attempt])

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
        </div>
        <SpeciesPicker draft={draft} context={context} update={update} />
        {draft.species === 'Human' && <BackgroundPicker draft={draft} context={context} update={update} />}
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
          ABILITY_KEYS.map(key => key === 'INT' && pendingIntelligence(draft) ? 'INT pending' : key + ' ' + context.scores[key]).join(' / ')
        }</p>}
        <p className="source">d20 Modern Core Rulebook, PDF p. 16 · Campaign ruling FALLOUT-10</p>
      </section>}

      {step === 2 && <section id="creation-class" tabIndex={-1} aria-describedby={errors.class ? "creation-class-error" : undefined}>
        <ClassPicker draft={draft} context={context} update={update} />
        {heroClass && <CharacterOptions key={heroClass.id} title="Starting talent"
          description="Select one talent. Expand its name to check requirements, benefits and sources."
          options={context.talentOptions} selectedId={context.talent?.id}
          onSelect={option => update({ talent: option.name, talentOption: '', membershipConfirmed: false })} />}
        {context.talent && <p><strong>{draft.talent}</strong> · {context.talentOptions.find(item => item.id === context.talent.id)?.benefit}</p>}
        <div className="creation-grid">
          {context.talent?.choices?.[0]?.id === 'skill' && <SkillSpecialization draft={draft} context={context} update={update} field="talentOption" />}
          {context.talent?.choices?.[0]?.id === 'gender' && input('Gender affected by Charm', 'talentOption')}
          {draft.talent === 'Hellfire and Brimstone 1' && <label>
            <input type="checkbox" checked={draft.membershipConfirmed}
              onChange={event => update({ membershipConfirmed: event.target.checked })} />
            My GM confirmed membership in a qualifying religion or organization.
          </label>}
        </div>
        {draft.talent === 'Linguist' && <p>Record training in three different languages in Starting choices. Spoken and written training both count.</p>}
        <Source record={heroClass} />
      </section>}
      {step === 3 && <section id="creation-occupation" tabIndex={-1} aria-describedby={errors.occupation ? "creation-occupation-error" : undefined}>
        {draft.species === 'Deathclaw'
        ? <p>Deathclaws start without an occupation.</p>
        : <>
          <OccupationPicker draft={draft} context={context} onChange={set('occupation')} />
          {!draft.age && <p>Enter your character’s age in Identity &amp; origin to check age requirements.</p>}
          {occupation && <>
            <OccupationFeats draft={draft} context={context} onChange={set('occupationFeat')} />
            {!!occupation.skillCount && <OccupationSkills draft={draft} context={context} onChange={set('occupationSkills')} />}
            <Source record={occupation} />
          </>}
        </>}
      </section>}

      {step === 4 && <StartingChoices draft={draft} context={context} update={update} problems={errors} />}

      {step === 5 && <>
        <div className="creation-review">
          {[
            ['Identity & origin', <>
              <p>{[draft.name, draft.species, draft.species === 'Human' && draft.background, draft.origin].filter(Boolean).join(' · ')}</p>
              {draft.species === 'Human' && <p>Background benefit · {backgroundSummary(draft, context)}</p>}
              <p>Class level 1 · Species level adjustment +{species.effectiveCharacterLevelAdjustment}</p>
            </>],
            ['Ability scores', stats && <p>{ABILITY_KEYS.map(key => key + ' ' + stats.scores[key]).join(' · ')}</p>],
            ['First class', <ClassReview draft={draft} stats={stats} />],
            ['Occupation', <OccupationReview context={context} />],
            ['Starting choices', <>
              <p>Traits · {context.activeTraits.map(({ name, option }) => option ? name + ' (' + option + ')' : name).join(', ') || 'None'}</p>
              <h4>Feats</h4>
              <ul>{context.feats.map(([name, source], index) => <li key={index}>{name} · {source === 'Starting feat' ? 'Chosen' : source}</li>)}</ul>
              <h4>Skill ranks</h4>
              {stats && <p>{skillSpent} of {stats.skillPoints} points spent</p>}
              <ul>{purchases.filter(skill => skill.ranks || skill.grantedRanks || skill.occupationBonus).map(skill =>
                <li key={skill.id}>{skill.name} · {skill.ranks} purchased · {skill.grantedRanks} granted
                  {!!livingAnatomyGrant(context.awards, skill) && ' · +1 Living Anatomy'}
                  {skill.occupationBonus ? ' · +1 occupation competence' : ''}
                  {' · '}{skill.ranks + skill.grantedRanks + livingAnatomyGrant(context.awards, skill)} total ranks · {skill.ranks * skill.cost} points</li>)}</ul>
              {context.unavailableRanks.map(skill => <p className="creation-error" key={skill.id}>
                {skill.name} · {skill.ranks} purchased ranks unavailable
              </p>)}
              <p>Languages · {draft.languages.trim() || (draft.species === 'Deathclaw' ? 'Deathclaw' : 'None recorded')}</p>
              <h4>Starting gear</h4>
              {context.startingGear?.packageName === draft.startingGear?.packageName && context.startingGear?.inventory.length > 0
                ? <ul>{context.startingGear.inventory.map((item, index) => <li key={index}>
                  {item.name}{item.quantity !== 1 && ` × ${item.quantity}`}
                  {item.capacity !== undefined && ` · ${item.loaded}/${item.capacity} loaded`}
                </li>)}</ul>
                : !draft.gear.trim() && <p>None recorded</p>}
              {draft.gear.trim() && <p>Additional gear · {draft.gear.trim()}</p>}
              {stats && <p>Starting Wealth · {stats.wealth ?? 'None recorded'}</p>}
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

      <div className="creation-actions">
        <button type="button" onClick={onCancel}>Cancel creation</button>
        {step > 0 && <button type="button" onClick={() => goTo(step - 1)}>Back</button>}
        <button className="creation-primary" type="submit">{step === steps.length - 1 ? 'Create character' : reviewEdit ? 'Return to review' : 'Continue'}</button>
      </div>
    </form>
  </main>
}
