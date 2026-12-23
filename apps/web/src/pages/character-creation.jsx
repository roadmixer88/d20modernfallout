import { InlineRoll } from '../components/inline-roll.jsx'
import { featBenefit, talentBenefit, traitBenefit } from '../choice-benefits.js'
import { GenderOptions } from '../components/gender-options.jsx'
import React, { useLayoutEffect, useRef, useState } from 'react'
import { livingAnatomyGrant } from '../../../../packages/rules/passives.js'
import { startingBackgrounds } from '../../../../packages/compendium/character-creation.js'
import { PhysicalDetails } from './physical-details.jsx'
import { SpeciesPicker } from './species-picker.jsx'
import { SheetBrand } from '../components/sheet-brand.jsx'
import { BackgroundPicker, backgroundSummary } from './background-picker.jsx'
import { speciesStats } from '../species-change.js'
import { ABILITY_KEYS, POINT_BUY_BUDGET, POINT_BUY_COSTS, pointBuyTotal } from '../../../../packages/rules/character-creation.js'
import { abilityNames, buildCharacter, creationContext, firstInvalidStep, initialDraft, occupationFeatOptions, pendingIntelligence, stepProblems, steps } from '../character-creation.js'
import { StartingChoices } from './starting-choices.jsx'
import { OccupationPicker, OccupationReview } from './occupation-picker.jsx'
import { ClassPicker, ClassReview } from './class-picker.jsx'
import { CharacterOptions } from '../components/character-options.jsx'
import { OccupationSkills } from './occupation-skills.jsx'
import { LanguageSummary } from './language-picker.jsx'
import './character-creation.css'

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

const reviewStep = steps.length - 1

export function CharacterCreation({ onCancel, onCreate }) {
  const [draft, setDraft] = useState(initialDraft)
  const [step, setStep] = useState(0)
  const [attempt, setAttempt] = useState(null)
  const [reviewEdit, setReviewEdit] = useState(false)
  const heading = useRef(null)
  const errorSummary = useRef(null)
  const context = creationContext(draft)
  const { heroClass, occupation, purchases, skillSpent, species } = context
  const stats = step === reviewStep && speciesStats(draft, context)
  const spent = pointBuyTotal(draft.buy)
  const remaining = POINT_BUY_BUDGET - spent

  const errors = attempt ? stepProblems(step, draft, context) : {}
  const errorEntries = Object.entries(errors)

  useLayoutEffect(() => {
    if (attempt && errorSummary.current) errorSummary.current.focus()
    else heading.current?.focus()
  }, [step, attempt])

  function update(changes) {
    setDraft(previous => ({ ...previous, ...changes }))
  }

  const set = key => value => update({ [key]: value })

  function navigate(destination, editing = false) {
    const blocked = destination > step ? firstInvalidStep(destination, draft, context) : -1
    const next = blocked === -1 ? destination : blocked
    setReviewEdit(editing && next !== reviewStep)
    setAttempt(blocked === -1 ? null : { destination })
    setStep(next)
  }

  function advance(event) {
    event.preventDefault()
    if (step !== reviewStep) return navigate(reviewEdit ? reviewStep : step + 1, reviewEdit)
    const blocked = firstInvalidStep(reviewStep, draft, context)
    if (blocked === -1) return onCreate(buildCharacter(draft, context))
    setStep(blocked)
    setAttempt({ destination: reviewStep })
  }

  function target(key) {
    return {
      id: 'creation-' + key,
      'aria-describedby': errors[key] ? 'creation-' + key + '-error' : undefined,
    }
  }

  function input(label, key, props = {}) {
    return <label>{label}<input {...target(key)} {...props} value={draft[key]} onChange={event => set(key)(event.target.value)} /></label>
  }

  function notes(label, key) {
    return <label>{label}<textarea rows={3} value={draft[key]} onChange={event => set(key)(event.target.value)} /></label>
  }

  return <main className="sheet creation">
    <SheetBrand />
    <h1>Create a character</h1>
    <nav aria-label="Creation steps">
      <ol className="creation-steps">
        {steps.map((label, index) => <li key={label}>
          {step === index
            ? <span aria-current="step">{index + 1}. {label}</span>
            : <button type="button" onClick={() => navigate(index)}>{index + 1}. {label}</button>}
        </li>)}
      </ol>
    </nav>
    <form className="panel" noValidate onSubmit={advance}>
      <h2 ref={heading} tabIndex={-1}>{steps[step]}</h2>
      {errorEntries.length > 0 && <div className="creation-error-summary" ref={errorSummary} tabIndex={-1} role="alert">
        <h3>Complete {steps[step]} before going to {steps[attempt.destination]}</h3>
        <ul>{errorEntries.map(([target, message]) => <li key={target}>
          <a id={'creation-' + target + '-error'} href={'#creation-' + target} onClick={event => {
            event.preventDefault()
            const control = document.getElementById('creation-' + target)
            const accordion = control?.closest('details')
            if (accordion) accordion.open = true
            control?.focus()
          }}>{message}</a>
        </li>)}</ul>
      </div>}

      {step === 0 && <section id="creation-identity">
        <div className="creation-grid">
          {input('Character name', 'name', { required: true })}
          {input('Player name', 'player')}
          {input('Gender', 'gender', { list: 'creation-genders', placeholder: 'Choose or type (optional)' })}
          <GenderOptions id="creation-genders" />
          {input('Age in years', 'age', { type: 'number', min: 1, required: true })}
          {input('Origin or home settlement', 'origin')}
        </div>
        <p className="source">Age determines occupation eligibility. Track <a href="/compendium/guide-characters.html#table-1-9-aging-effects"
          target="_blank" rel="noreferrer">aging effects</a> manually. The sheet leaves ability scores unchanged.</p>
        <PhysicalDetails species={draft.species} age={draft.age} />
        <SpeciesPicker draft={draft} context={context} update={update} />
        {draft.species === 'Human' && <div {...target('background')} tabIndex={-1}>
          <BackgroundPicker draft={draft} context={context} update={update} />
        </div>}
        <label className="creation-check"><input type="checkbox" checked={draft.groundTransport}
          onChange={event => set('groundTransport')(event.target.checked)} />
          My origin includes ground transport experience</label>
        {notes('Appearance', 'appearance')}
        <Source record={(draft.species === 'Human' && startingBackgrounds.find(item => item.name === draft.background)) || species} />
      </section>}
      {step === 1 && <section {...target('abilities')} tabIndex={-1}>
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
        <div className="creation-grid" {...target('adjustedScores')} tabIndex={-1}>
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
          <p>Roll <InlineRoll expression="d100" purpose="Intelligence" /> once for Intelligence. On 1–10 use <InlineRoll expression="1d6" purpose="Intelligence" />, on 11–20 subtract <InlineRoll expression="1d4" purpose="Intelligence penalty" />, on 21–85 subtract 2, and on 86–100 add <InlineRoll expression="1d4" purpose="Intelligence bonus" />. Apply traits afterward.</p>
          {input('Intelligence after species roll', 'mutantIntelligence', { type: 'number', min: 1, max: 22 })}
          <p className="source">Fallout d20 Rules, PDF p. 14</p>
        </>}
        {context.validScores && draft.species !== 'Human' && <p>Adjusted scores · {
          ABILITY_KEYS.map(key => key === 'INT' && pendingIntelligence(draft) ? 'INT pending' : key + ' ' + context.scores[key]).join(' / ')
        }</p>}
        <p className="source">d20 Modern Core Rulebook, PDF p. 16 · Campaign ruling FALLOUT-10</p>
      </section>}

      {step === 2 && <section {...target('class')} tabIndex={-1}>
        <ClassPicker draft={draft} context={context} update={update} />
        <Source record={heroClass} />
      </section>}
      {step === 3 && <section {...target('occupation')} tabIndex={-1}>
        {draft.species === 'Deathclaw'
        ? <p>Deathclaws start without an occupation.</p>
        : <>
          <OccupationPicker draft={draft} context={context} onChange={set('occupation')} />
          {!draft.age && <p>Enter your character’s age in Identity &amp; origin to check age requirements.</p>}
          {occupation && <>
            {(!!occupation.featCount || draft.occupationFeat) && <div {...target('occupationFeat')} tabIndex={-1}>
              <OccupationFeats draft={draft} context={context} onChange={set('occupationFeat')} />
            </div>}
            {!!occupation.skillCount && <div {...target('occupationSkills')} tabIndex={-1}>
              <OccupationSkills draft={draft} context={context} onChange={set('occupationSkills')}
                onLanguages={set('occupationLanguages')} onNativeLanguage={set('nativeLanguage')} />
            </div>}
            <Source record={occupation} />
          </>}
        </>}
      </section>}

      {step === 4 && <StartingChoices draft={draft} context={context} update={update} problems={errors} />}

      {step === reviewStep && <>
        <div className="creation-review">
          {[
            ['Identity & origin', <>
              <p>{[draft.name, draft.gender, draft.species, draft.species === 'Human' && draft.background, draft.origin].filter(Boolean).join(' · ')}</p>
              {draft.species === 'Human' && <p>Background benefit · {backgroundSummary(draft, context)}</p>}
              <p>Class level 1 · Species level adjustment +{species.effectiveCharacterLevelAdjustment}</p>
            </>],
            ['Ability scores', stats && <p>{ABILITY_KEYS.map(key => key + ' ' + stats.scores[key]).join(' · ')}</p>],
            ['First class', <ClassReview draft={draft} stats={stats} />],
            ['Occupation', <OccupationReview context={context} />],
            ['Starting choices', <>
              <p>Starting talent · {draft.talent || "Choose a talent"}{draft.talentOption && " · " + draft.talentOption}</p>
              <p>{talentBenefit(draft.talent)}</p>
              <h4>Traits</h4>
              {context.activeTraits.length ? <ul>{context.activeTraits.map(({ name, option }) =>
                <li key={name}>{option ? name + ' (' + option + ')' : name}<p>{traitBenefit(name)}</p></li>)}</ul> : <p>None</p>}
              <h4>Feats</h4>
              <ul>{context.feats.map(([name, source], index) => <li key={index}>
                {name} · {source === 'Starting feat' ? 'Chosen' : source}<p>{featBenefit(name)}</p>
              </li>)}</ul>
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
              <h4>Languages · {context.training.spent} skill points</h4>
              <LanguageSummary languages={context.training.languages} />
              <h4>Starting gear</h4>
              {context.startingGear?.packageName === draft.startingGear?.packageName && context.startingGear?.inventory.length > 0
                ? <ul>{context.startingGear.inventory.map((item, index) => <li key={index}>
                  {item.name}{item.quantity !== 1 && ` × ${item.quantity}`}
                  {item.capacity !== undefined && ` · ${item.loaded}/${item.capacity} loaded`}
                </li>)}</ul>
                : !draft.gear.trim() && <p>None recorded</p>}
              {draft.gear.trim() && <p>Additional gear · {draft.gear.trim()}</p>}
              {context.pledge.names?.length > 0 && <p>Allegiances · {context.pledge.names.join(' → ')}</p>}
              {stats && <p>Starting Wealth · {stats.wealth ?? 'None recorded'}</p>}
            </>],
          ].map(([label, content], index) => <section className="creation-review-group" key={label}>
            <div className="creation-review-title">
              <h3>{label}</h3>
              <button className="text-button" type="button" onClick={() => navigate(index, true)}>Edit {label.toLowerCase()}</button>
            </div>
            {content}
          </section>)}
        </div>
        <p>This saves the character as the active sheet.</p>
      </>}

      <div className="creation-actions">
        <button type="button" onClick={onCancel}>Cancel creation</button>
        {step > 0 && <button type="button" onClick={() => navigate(step - 1)}>Back</button>}
        <button className="creation-primary" type="submit">{step === reviewStep ? 'Create character' : reviewEdit ? 'Return to review' : 'Continue'}</button>
      </div>
    </form>
  </main>
}
