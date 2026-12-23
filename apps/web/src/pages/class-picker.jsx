import { InlineRoll } from '../components/inline-roll.jsx'
import React, { useMemo, useRef, useState } from 'react'
import { signedModifier as signed } from '../../../../packages/rules/skill-check.js'
import { classChange, classOptions } from '../class-options.js'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'

function Saves({ stats }) {
  return <p>Fortitude {signed(stats.fortitude)} · Reflex {signed(stats.reflex)} · Will {signed(stats.will)}</p>
}

const totals = [
  ['maxHP', 'HP'], ['skillPoints', 'Skill points'], ['defense', 'Defense'], ['bab', 'Base attack'],
]

function ClassTotals({ stats, previous }) {
  return <dl className="class-totals">
    {totals.map(([key, label]) => {
      const display = value => key === 'bab' ? signed(value) : value
      return <div key={key}>
        <dt>{label}</dt>
        <dd>{previous && <>{display(previous[key])} → </>}{display(stats[key])}</dd>
      </div>
    })}
  </dl>
}

function classDetails(option) {
  const { stats, abilityName, keyAbility, skills, talents, trees, conditionalTalents } = option
  return <>
    <p><strong>Key ability</strong> · {abilityName} {stats.scores[keyAbility]} ({signed(stats.modifiers[keyAbility])})</p>
    <p>Hit Die <InlineRoll key={stats.hitDie} expression={'d' + stats.hitDie} purpose="class Hit Die" /> · Class Reputation {signed(option.classReputation)}</p>
    <Saves stats={stats} />
    <p><strong>Class skills</strong> · {skills.join(', ') || 'None available'}</p>
    <p><strong>Starting talents</strong> · {talents.map(name =>
      conditionalTalents.includes(name) ? name + ' (check requirements)' : name).join(', ')}</p>
    <p><strong>Talent trees</strong> · {trees.map(tree => tree.replace(/ Talent Tree$/, '')).join(', ')}</p>
  </>
}

function ClassBrowser({ draft, context, onFinish }) {
  const options = useMemo(() => classOptions(draft), [draft])
  const [choice, setChoice] = useState(() => options.find(option => option.className === draft.className))
  const change = choice && classChange(draft, context, choice)
  const changing = choice && context.heroClass && choice.className !== draft.className
  return <OptionDialog title="Choose class" onFinish={apply => onFinish(apply ? change?.patch : null)}
    onKeyDown={event => {
      if (event.key === 'Enter' && event.target.type === 'radio') {
        event.preventDefault()
        event.currentTarget.querySelector('.creation-primary').focus()
      }
    }}>
    {apply => <>
      <CharacterOptions embedded title="First-level class" options={options} showAvailabilityFilter={false}
        description="Level 1 before talents. Key abilities are suggestions. Every class is available."
        searchPrompt="Search by class, ability, skill or talent" renderDetails={classDetails}
        selectedId={choice?.id} onSelect={item => setChoice(item)} />
      <div className="class-selection">
        <div className="class-actions">
          <strong aria-live="polite">{changing ? draft.className + ' → ' + choice.className : choice?.name ?? 'Select a class'}</strong>
          <button className="creation-primary" type="button" disabled={!choice} onClick={apply}>Apply class</button>
        </div>
        {changing && <div key={choice.id} className="class-impact" aria-live="polite" tabIndex={0}>
          <p>Current → before choosing a new talent</p>
          <ClassTotals stats={choice.stats} previous={context.stats} />
          {change.warnings.length > 0 && <ul>{change.warnings.map(message => <li key={message}>{message}</li>)}</ul>}
        </div>}
      </div>
    </>}
  </OptionDialog>
}

export function ClassPicker({ draft, context, update }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const { heroClass, stats } = context
  return <>
    <div className="class-summary">
      <div className="class-actions">
        <strong>{heroClass ? heroClass.name + ' Hero · Level 1' : 'First-level class'}</strong>
        <button type="button" aria-haspopup="dialog" ref={trigger} onClick={() => setOpen(true)}>
          {heroClass ? 'Change class' : 'Choose class'}
        </button>
      </div>
      {heroClass && stats ? <div aria-live="polite">
        <p>Key ability · {heroClass.keyAbility} {stats.scores[heroClass.keyAbility]} ({signed(stats.modifiers[heroClass.keyAbility])})</p>
        <ClassTotals stats={stats} />
      </div> : <p>Compare all six basic classes with your ability scores. Choose a talent in step 5, Starting choices.</p>}
    </div>
    {open && <ClassBrowser draft={draft} context={context} onFinish={patch => {
      if (patch?.className) update(patch)
      setOpen(false)
      trigger.current.focus()
    }} />}
  </>
}

export function ClassReview({ draft, stats }) {
  return <>
    <p>{draft.className} Hero 1</p>
    {stats && <>
      <ClassTotals stats={stats} />
      <p>Hit Die <InlineRoll key={stats.hitDie} expression={'d' + stats.hitDie} purpose="class Hit Die" /> · Reputation {signed(stats.reputation)}</p>
      <Saves stats={stats} />
      <p>Effective level {stats.effectiveLevel} · {stats.actionPoints} action points</p>
    </>}
  </>
}
