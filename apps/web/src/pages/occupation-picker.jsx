import React, { useRef, useState } from 'react'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import { creationContext } from '../character-creation.js'

function bonuses(occupation) {
  return 'Wealth +' + occupation.wealth + ' · Reputation +' + occupation.reputation
}

function occupationDetails(option) {
  const { skills, overlapSkills, feats, skillCount, featCount } = option
  return <>
    <p><strong>Eligible skills · Choose {skillCount}</strong><br />
      {skills.map(name => name + (overlapSkills.includes(name) ? ' (+1)' : '')).join(', ') || 'None'}</p>
    {overlapSkills.length > 0 && <p className="source">+1 means a competence bonus for an existing class skill.</p>}
    {featCount > 0 && <p><strong>Eligible bonus feats · Choose {featCount}</strong><br />
      {feats.join(', ') || 'None'}</p>}
  </>
}

function OccupationChange({ draft, context, choice }) {
  // Preview the same draft used on Apply. Preserve purchased ranks even when their cost or cap changes.
  const next = creationContext({ ...draft, occupation: choice.name })
  const kept = context.activeOccupationSkills.filter(name => next.activeOccupationSkills.includes(name))
  const restored = next.activeOccupationSkills.filter(name => !context.activeOccupationSkills.includes(name))
  const lost = context.activeOccupationSkills.filter(name => !kept.includes(name))
  const overflow = next.activeOccupationSkills.length - choice.skillCount
  const current = context.occupation
  const changedRanks = next.purchases.filter(skill => {
    if (!skill.ranks) return false
    const old = context.purchases.find(item => item.id === skill.id)
    return old && (skill.cost !== old.cost || skill.cap !== old.cap)
  })
  return <div className="occupation-impact">
    <strong>{draft.occupation} → {choice.name}</strong>
    <p>{current ? <>Wealth +{current.wealth} → +{choice.wealth} · Reputation +{current.reputation} → +{choice.reputation}
      {' · '}Skills {current.skillCount} → {choice.skillCount}</> : choice.summary}</p>
    {kept.length > 0 && <p>Retained skills · {kept.join(', ')}</p>}
    {restored.length > 0 && <p>Restored skills · {restored.join(', ')}</p>}
    {lost.length > 0 && <p>Lose occupation benefits · {lost.join(', ')}</p>}
    {overflow > 0 && <p>Deselect {overflow} after applying.</p>}
    {draft.occupationFeat && <p>{draft.occupationFeat} {!next.activeOccupationFeat
      ? 'will be inactive.' : context.activeOccupationFeat ? 'remains selected.' : 'will be restored.'}</p>}
    {changedRanks.length > 0 && <p>Ranks retained · Check cost and cap for {changedRanks.map(skill => skill.name).join(', ')}.</p>}
  </div>
}

function OccupationBrowser({ draft, context, current, onFinish }) {
  const [choice, setChoice] = useState(current?.status === 'available' ? current : null)
  const changing = choice && draft.occupation && draft.occupation !== choice.name
  return <OptionDialog title="Choose occupation" onFinish={apply => onFinish(apply ? choice : null)}
    onKeyDown={event => {
      if (event.key === 'Enter' && event.target.type === 'radio') {
        event.preventDefault()
        event.currentTarget.querySelector('.creation-primary').focus()
      }
    }}>
    {apply => <>
      <CharacterOptions embedded title="Starting occupation" options={context.occupationOptions}
        searchPrompt="Search by occupation, skill or feat" renderDetails={occupationDetails}
        selectedId={choice?.id} onSelect={item => setChoice(item)} />
      <div className="occupation-selection">
        <div aria-live="polite">
          {changing ? <OccupationChange draft={draft} context={context} choice={choice} />
            : <strong>{choice?.name ?? 'Select an occupation'}</strong>}
        </div>
        <button className="creation-primary" type="button" disabled={!choice} onClick={apply}>Apply occupation</button>
      </div>
    </>}
  </OptionDialog>
}

export function OccupationPicker({ draft, context, onChange }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const current = context.occupationOptions.find(item => item.name === draft.occupation)
  return <>
    <div className="occupation-summary">
      <div>
        <strong>{draft.occupation || 'Starting occupation'}</strong>
        {context.occupation ? <>
          <p>{current.summary}</p>
          <p className="source">Requirements met · {current.requirements}</p>
        </> : draft.occupation
          ? <p className="creation-error">Inactive · {current?.reason || 'Choose another occupation.'}</p>
          : <p>Compare skills, bonus feats, Wealth and Reputation before choosing.</p>}
      </div>
      <button ref={trigger} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {draft.occupation ? 'Change occupation' : 'Choose occupation'}
      </button>
    </div>
    {open && <OccupationBrowser draft={draft} context={context} current={current} onFinish={choice => {
      if (choice) onChange(choice.name)
      setOpen(false)
      trigger.current.focus()
    }} />}
  </>
}

export function OccupationReview({ context }) {
  const { occupation, activeOccupationSkills, activeOccupationFeat, purchases } = context
  if (!occupation) return <p>None</p>
  return <>
    <p>{occupation.name} · {bonuses(occupation)}</p>
    {occupation.featCount > 0 && <p>Bonus feat · {activeOccupationFeat || 'Choose a feat'}</p>}
    <p>Skills · {activeOccupationSkills.map(name => name +
      (purchases.find(skill => skill.name === name)?.occupationBonus ? ' (+1 competence)' : '')).join(', ') || 'Choose skills'}</p>
  </>
}
