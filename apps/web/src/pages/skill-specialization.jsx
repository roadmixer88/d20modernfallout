import React, { useMemo, useRef, useState } from 'react'
import { startingBackgrounds } from '../../../../packages/compendium/character-creation.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { creationContext, creationSkillModifiers } from '../character-creation.js'
import { skillOptions } from '../skill-options.js'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'

const labels = {
  talentOption: 'talent skill',
  techWizardSkill: 'Tech Wizard skill',
  reaverSkill: 'Reaver skill',
}

function eligibleNames(context, field) {
  if (field === 'talentOption') return context.talentSkills.map(skill => skill.name)
  if (field === 'techWizardSkill') return context.techWizardSkills
  return context.purchases.filter(skill => skill.ability === 'INT').map(skill => skill.name)
}

function effectSource(context, field) {
  if (field === 'talentOption') return context.talent
  if (field === 'techWizardSkill') return context.techWizard
  return startingBackgrounds.find(background => background.name === 'Reaver')
}

// Use the same projected purchases and check modifiers as allocation and saving.
// A specialization can also change the skill it replaces and occupation overlap.
function comparisons(draft, context, field, source) {
  const before = skillOptions(draft, context)
  const previous = before.options.find(skill => skill.name === draft[field])
  return eligibleNames(context, field).map(name => {
    const current = name === draft[field]
    const candidate = { ...draft, [field]: name }
    const next = current ? context : creationContext(candidate)
    const after = current ? before : skillOptions(candidate, next)
    const skill = after.options.find(item => item.name === name)
    const bonus = creationSkillModifiers(candidate, next)[skill.id]?.find(item => item.source === source.name)
    const summary = bonus ? skill.summary + ' · ' + signedModifier(bonus.amount) + ' ' + source.name : skill.summary
    const impact = []
    if (previous && !current) impact.push('Replaces ' + previous.name + '.')
    if (next.skillSpent !== context.skillSpent) {
      impact.push('Skill points spent · ' + context.skillSpent + ' → ' + next.skillSpent + '.')
    }
    for (const row of after.options) {
      if (row.id !== skill.id && row.id !== previous?.id) continue
      if (row.invalid) impact.push(row.name + ' · Adjust ' + row.ranks + ' purchased ranks. Purchase limit ' + row.limit + '.')
    }
    impact.push(...after.featWarnings.filter(warning => !before.featWarnings.includes(warning)))
    return {
      ...skill, summary, impact,
      source: skill.source + ' · ' + source.sourcePdf + ', PDF ' + source.source.pdfPages.join(', '),
    }
  })
}

function SkillBrowser({ draft, context, field, source, onFinish }) {
  const options = useMemo(() => comparisons(draft, context, field, source), [draft, context, field, source])
  const [choice, setChoice] = useState(() => options.find(option => option.name === draft[field]))
  const title = 'Choose ' + labels[field]
  return <OptionDialog title={title} onFinish={apply => onFinish(apply ? choice?.name : null)}
    onKeyDown={event => {
      if (event.key === 'Enter' && event.target.type === 'radio') {
        event.preventDefault()
        event.currentTarget.querySelector('.creation-primary').focus()
      }
    }}>
    {apply => <>
      <CharacterOptions title={title} embedded options={options} selectedId={choice?.id}
        description={'Each skill shows the result of applying ' + source.name + ' to it.'}
        showAvailabilityFilter={false} searchPrompt="Search by skill or ability"
        emptyMessage="No eligible skills. Review your earlier choices."
        onSelect={option => setChoice(option)} renderDetails={option => <>
          <p><strong>Ranks</strong> · {option.ranks} purchased · {option.grantedRanks} granted · Purchase limit {option.limit}</p>
          {option.details.map(([label, value]) => <p key={label}><strong>{label}</strong> · {value}</p>)}
        </>} />
      <div className="class-selection">
        <div className="class-actions">
          <strong aria-live="polite">{choice?.name ?? 'Select a skill'}</strong>
          <button type="button" className="creation-primary" disabled={!choice} onClick={apply}>Apply skill</button>
        </div>
        {choice && <div className="class-impact" key={choice.id} tabIndex={0} aria-live="polite">
          <p>{choice.summary}</p>
          {choice.impact.map(message => <p key={message}>{message}</p>)}
        </div>}
      </div>
    </>}
  </OptionDialog>
}

export function SkillSpecialization({ draft, context, update, field, problem }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const value = draft[field]
  const source = effectSource(context, field)
  const inactive = value && !eligibleNames(context, field).includes(value)
  return <div className="skill-specialization occupation-summary" data-field={field}>
    <div>
      <strong>{source.name} · {value || 'Skill required'}</strong>
      {inactive && <p className="creation-error" role="status">Unavailable. Choose a replacement skill.</p>}
      {field === 'reaverSkill' && <p>3 granted ranks in one Intelligence skill.</p>}
      {field === 'techWizardSkill' && <p>{source.description}</p>}
    </div>
    <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}
      id={'creation-' + field} aria-describedby={problem ? 'creation-' + field + '-error' : undefined}>
      {value ? 'Change ' : 'Choose '}{labels[field]}
    </button>
    {open && <SkillBrowser draft={draft} context={context} field={field} source={source} onFinish={name => {
      if (name && name !== value) update({ [field]: name })
      setOpen(false)
      trigger.current.focus()
    }} />}
  </div>
}
