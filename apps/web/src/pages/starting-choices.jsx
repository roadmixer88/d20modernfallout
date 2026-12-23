import { InlineRoll } from '../components/inline-roll.jsx'
import { charmBenefit } from '../../../../packages/compendium/gender.js'
import { GenderOptions } from '../components/gender-options.jsx'
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { startingFeats } from '../../../../packages/compendium/character-creation.js'
import { featBenefit } from '../choice-benefits.js'
import { parseStartingFeat, startingFeatDetails, startingFeatOption } from '../../../../packages/rules/starting-feats.js'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import { TraitPicker } from './trait-picker.jsx'
import { SkillPicker } from './skill-picker.jsx'
import { LanguagePicker, LanguageSummary } from './language-picker.jsx'
import { SkillSpecialization } from './skill-specialization.jsx'
import './feat-specialization.css'
import { StartingGear } from './starting-gear.jsx'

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

function FeatRequirements({ details }) {
  const { feat, requirements, unmet } = details
  if (!feat) return null
  return <div className="creation-feat-requirements">
    <p>{requirements.length ? 'Requires ' + requirements.join(', ') : 'No prerequisites.'}</p>
    {!!unmet.length && <p className="creation-error">Missing or unavailable · {unmet.join(', ')}</p>}
    <details>
      <summary>Rules reference</summary>
      <p className="source">{feat.sourcePdf}, PDF {feat.source.pdfPages.length === 1 ? 'p.' : 'pp.'} {feat.source.pdfPages.join(', ')}</p>
    </details>
  </div>
}

const retainClassFeat = {
  id: 'good-natured-keep', name: 'Keep Simple Weapons Proficiency', status: 'available', canApply: true,
  benefit: 'Keep the class grant and skip the Good Natured exchange.',
  source: 'Fallout d20 Rules.pdf · PDF 15',
}

function FeatPicker({ label, value, onChange, rules, exchange }) {
  const [browsing, setBrowsing] = useState(false)
  const opener = useRef(null)
  const current = value && startingFeatOption(value, rules)
  const pending = current && (current.status !== 'available' || !current.canApply)
  return <div className={exchange ? 'exchange-slot' : 'creation-feat-slot'}>
    <div>
      <strong>{label}</strong>
      <p>{value || (exchange ? retainClassFeat.name : 'No feat selected')}</p>
      {current?.benefit && <p>{current.benefit}</p>}
      {value && <small className={pending || !current ? 'creation-error' : 'source'}>
        {!current ? 'Choose a listed feat.' : pending ? current.reason : 'Requirements met'}
      </small>}
    </div>
    <button ref={opener} type="button" aria-haspopup="dialog" aria-label={(value ? 'Change ' : 'Choose ') + (exchange ? label : label.toLowerCase())}
      onClick={() => setBrowsing(true)}>{value ? 'Change' : 'Choose'}</button>
    {browsing && <FeatBrowser label={label} value={value} rules={rules} exchange={exchange} onFinish={next => {
      if (next !== undefined) onChange(next)
      setBrowsing(false)
      opener.current?.focus()
    }} />}
  </div>
}

const skillKey = name => name.toLowerCase().replace(/[^a-z0-9]/g, '')

function Specializations({ choice, selected, onChange, purchases }) {
  const { parameter } = choice.details
  const many = parameter.count > 1
  const options = parameter.options.map(name => {
    const skill = purchases.find(item => skillKey(item.name) === skillKey(name))
    return {
      id: name, name, status: 'available', benefit: choice.benefit, source: choice.source,
      summary: skill && [skill.ability, skill.classContext, (skill.ranks + skill.grantedRanks) + ' ranks'].join(' · '),
      searchTerms: skill ? [skill.ability] : [],
    }
  })
  return <CharacterOptions embedded compact={options.length <= 7} title={choice.name + ' · ' + parameter.label}
    options={options} showAvailabilityFilter={false} searchPrompt="Search specializations"
    selectedIds={many ? selected : undefined} selectedId={many ? undefined : selected[0]} selectionLimit={parameter.count}
    onSelect={({ name }, checked) => {
      const values = !many ? [name] : checked ? [...selected, name] : selected.filter(value => value !== name)
      onChange(choice.name + (values.length ? ' (' + values.join(', ') + ')' : ''))
    }} />
}

function FeatBrowser({ label, value, rules, exchange, onFinish }) {
  const [staged, setStaged] = useState(value)
  const [specializing, setSpecializing] = useState(false)
  const footer = useRef(null)
  const options = useMemo(() => exchange
    ? [retainClassFeat, ...exchange.map(name => startingFeatOption(name, rules))]
    : startingFeats.map(feat => startingFeatOption(feat.name, rules)), [rules, exchange])
  const choice = staged ? startingFeatOption(staged, rules) : exchange && retainClassFeat
  const parameter = choice?.details?.parameter
  const selected = parameter ? choice.details.selectedOptions.map(value =>
    parameter.options.find(name => name.toLowerCase() === value)).filter(Boolean) : []
  const canSpecialize = parameter && ['available', 'conditional'].includes(choice.status)

  useLayoutEffect(() => {
    const dialog = footer.current.closest('dialog')
    const input = dialog.querySelector('input[type=search]') ?? dialog.querySelector('input:checked') ?? dialog.querySelector('input:enabled')
    input?.focus()
  }, [specializing])

  function focusSelection(event) {
    if (event.key !== 'Enter' || !['radio', 'checkbox'].includes(event.target.type)) return
    event.preventDefault()
    if (!specializing && canSpecialize) setSpecializing(true)
    else footer.current.querySelector('.creation-primary:enabled')?.focus()
  }

  return <OptionDialog title={label} onKeyDown={focusSelection} onFinish={apply => onFinish(apply ? staged : undefined)}>
    {apply => <>
      {specializing
        ? <Specializations choice={choice} selected={selected} onChange={setStaged} purchases={rules.character.purchases} />
        : <CharacterOptions embedded compact={Boolean(exchange)} title={label} options={options} selectedId={choice?.id}
          renderFollowUp={() => canSpecialize && <button type="button" className="feat-specialize"
            onClick={() => setSpecializing(true)}>{selected.length ? 'Edit' : 'Choose'} specialization</button>}
          onSelect={item => setStaged(item === retainClassFeat ? '' : item.name)} />}
      <div ref={footer} className="feat-selection feat-actions">
        <div aria-live="polite">
          <strong>{choice?.name || 'Select a feat'}</strong>
          {choice?.reason && !specializing && <p>{choice.reason}</p>}
          {parameter && <p>{parameter.label} · {selected.length} of {parameter.count} selected</p>}
          {selected.length > 0 && <p>{selected.join(', ')}</p>}
        </div>
        <div className="feat-buttons">
          {specializing && <button type="button" onClick={() => setSpecializing(false)}>Back to feats</button>}
          <button className="creation-primary" type="button" disabled={!choice?.canApply}
            onClick={apply}>Apply feat</button>
        </div>
      </div>
    </>}
  </OptionDialog>
}

export function StartingChoices({ draft, context, update, problems = {} }) {
  const { purchases, stats, feats } = context
  const slots = featSlots.slice(0, context.extraFeat ? 3 : 2)
  const pickedFeats = slots.filter(([key]) => draft[key].trim() && parseStartingFeat(draft[key]).feat).length
  const pickedRows = feats.map((row, index) => ({ row, index })).filter(({ row }) => row[1] === 'Starting feat')
  const grantedFeats = feats.map(([name, source], index) => ({ name, source, index }))
    .filter(({ source }) => source !== 'Starting feat')

  const set = key => value => update({ [key]: value })
  const notes = (label, key) => <label>{label}<textarea rows={3} value={draft[key]}
    onChange={event => set(key)(event.target.value)} /></label>

  function rulesFor(excludeIndex) {
    return {
      feats, occupation: context.occupation?.name, excludeIndex, featAllowed: context.featAllowed,
      slotCount: slots.length, character: { species: draft.species, className: draft.className, stats, purchases },
    }
  }
  const detailsFor = (value, index) => startingFeatDetails(value, rulesFor(index))

  const exchangeIndex = feats.findIndex(([, source]) => source === 'Good Natured' || source === 'Class')

  const needsFollowUp = context.talent?.choices?.length || ['Hellfire and Brimstone 1', 'Linguist'].includes(draft.talent)
  const talentFollowUp = needsFollowUp && <>
    <div className="creation-grid">
      {context.talent?.choices?.[0]?.id === 'skill' && <SkillSpecialization draft={draft} context={context}
        update={update} field="talentOption" problem={problems.talentOption} />}
      {context.talent?.choices?.[0]?.id === 'gender' && <>
        <p>{charmBenefit}</p>
        <label>Gender affected by Charm
        <GenderOptions id="charm-genders" benefit />
        <input id="creation-talentOption" list="charm-genders" required aria-invalid={!!problems.talentOption}
          aria-describedby={problems.talentOption ? 'creation-talentOption-error' : undefined}
          value={draft.talentOption} onChange={event => set('talentOption')(event.target.value)} />
      </label></>}
      {draft.talent === 'Hellfire and Brimstone 1' && <label>
        <input id="creation-membershipConfirmed" type="checkbox" checked={draft.membershipConfirmed}
          aria-describedby={problems.membershipConfirmed ? 'creation-membershipConfirmed-error' : undefined}
          onChange={event => update({ membershipConfirmed: event.target.checked })} />
        My GM confirmed membership in a qualifying religion or organization.
      </label>}
    </div>
    {draft.talent === 'Linguist' && <p role="status">
      {context.talentStatus === 'available' ? 'Linguist requirements met.' : 'Linguist training incomplete.'}
      {' '}<a href="#creation-languages">Review language training</a>
    </p>}
  </>
  return <>
    <p><a href="#creation-feats">Feats · {pickedFeats} of {slots.length} selected</a></p>
    <ChoiceSection id="creation-traits" title="Traits" problem={problems.traits}>
      <TraitPicker value={draft.traits} options={context.traitOptions} onChange={set('traits')} />
      <div className="creation-grid">
        {context.goodNatured && <FeatPicker label="Good Natured feat exchange" value={draft.goodNaturedFeat}
          rules={rulesFor(exchangeIndex)} exchange={context.goodNaturedFeats} onChange={set('goodNaturedFeat')} />}
        {context.techWizard && <SkillSpecialization draft={draft} context={context} update={update} field="techWizardSkill" />}
      </div>
      {context.extraFeat && <p><a href="#creation-feats">Choose the additional feat</a> and agree on a future complication with your GM.</p>}
      {context.activeTraits.some(t => t.name === 'Ham Fisted') && <p>Brawl appears under <a href="#creation-feats">granted feats</a>.</p>}
    </ChoiceSection>

    <ChoiceSection id="creation-feats" title="Feats" problem={problems.feats}>
      <p role="status"><strong>{pickedFeats} of {slots.length} starting feat slots filled</strong></p>
      <p className="source">You can meet pending requirements with another feat or <a href="#creation-skills">skill ranks</a> before continuing.</p>
      {!!grantedFeats.length && <ul aria-label="Granted and occupation feats">
        {grantedFeats.map(({ name, source, index }) => <li key={index}>
          {name} · {source}
          <p>{featBenefit(name)}</p>
          {source === context.occupation?.name && <FeatRequirements details={detailsFor(name, index)} />}
        </li>)}
      </ul>}
      <div className="feat-slots">
        {slots.map(([key, label], index) => {
          const priorPicks = slots.slice(0, index).filter(([prior]) => draft[prior].trim()).length
          const excludeIndex = draft[key].trim() ? pickedRows[priorPicks]?.index : undefined
          return <FeatPicker key={key} label={label} value={draft[key]} onChange={set(key)}
            rules={rulesFor(excludeIndex)} />
        })}
      </div>
    </ChoiceSection>

    <ChoiceSection id="creation-talent" title="Starting talent" problem={problems.talent}>
      <p>You can adjust <a href="#creation-skills">skills and languages</a> before or after choosing a talent.</p>
      {context.heroClass && <CharacterOptions embedded title="Starting talent"
        description="Select one talent. Expand its name to check requirements, benefits and sources."
        options={context.talentOptions} selectedId={context.talent?.id} renderFollowUp={() => talentFollowUp}
        onSelect={option => update({ talent: option.name, talentOption: '', membershipConfirmed: false })} />}
      {context.talent && !needsFollowUp && <p><strong>{draft.talent}</strong> · {context.talentOptions.find(item => item.id === context.talent.id)?.benefit}</p>}
    </ChoiceSection>

    <ChoiceSection id="creation-skills" title="Skills and languages" problem={problems.skills}>
      {draft.species === 'Human' && draft.background === 'Reaver' &&
        <SkillSpecialization draft={draft} context={context} update={update} field="reaverSkill" />}
      <SkillPicker draft={draft} context={context} update={update} />
      <p><a href="#creation-feats">Jump to feats</a> · <a href="#creation-talent">Jump to starting talent</a></p>
      <h4 id="creation-languages" tabIndex={-1}>Languages · {context.training.spent} skill points</h4>
      <LanguageSummary languages={context.training.languages} />
      {context.training.locked
        ? <p>Enclave Enhanced Deathclaw level 1 grants native literacy and unlocks language training.</p>
        : <LanguagePicker nativeLanguage={draft.nativeLanguage} rows={context.training.rows} grants={context.training.grants}
          selections={context.training.selections} remaining={(context.stats?.skillPoints ?? 0) - context.skillSpent}
          onApply={(languageTraining, nativeLanguage) => update({ languageTraining, nativeLanguage })} />}
    </ChoiceSection>

    <ChoiceSection id="creation-details" title="Other details" problem={problems.details}>
      <StartingGear draft={draft} update={update} />
      <div className="creation-grid">
        {notes('Additional GM-approved gear (one item per line)', 'gear')}
        <div className="roll-field">
          <label htmlFor="creation-wealthRoll">Starting Wealth roll (optional)</label>{' '}
          <InlineRoll expression="2d4" purpose="starting Wealth" onRoll={set('wealthRoll')} />
          <input id="creation-wealthRoll" type="number" min={2} max={8} value={draft.wealthRoll}
            aria-describedby={problems.wealthRoll ? 'creation-wealthRoll-error' : undefined}
            onChange={event => set('wealthRoll')(event.target.value)} />
        </div>
        <label>Allegiances (one per line)
          <textarea rows={3} id="creation-allegiance" value={draft.allegiance}
            aria-describedby={problems.allegiance ? 'creation-allegiance-error' : undefined}
            onChange={event => set('allegiance')(event.target.value)} />
          <small>Optional. List up to three in priority order. Requires INT and WIS of at least 3.</small>
        </label>
      </div>
      {notes('Notes and GM rulings', 'notes')}
    </ChoiceSection>
  </>
}
