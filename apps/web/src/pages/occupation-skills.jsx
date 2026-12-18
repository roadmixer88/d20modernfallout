import React from 'react'
import { ABILITY_KEYS, abilityNames, invalidSkillPurchase, skillPurchaseLimit, startingSkillTerms } from '../../../../packages/rules/character-creation.js'
import { CharacterOptions } from '../components/character-options.jsx'

function occupationSkillOptions(context) {
  const purchases = new Map(context.purchases.map(skill => [skill.id, skill]))
  return context.occupationSkills.map(skill => {
    if (skill.language) return {
      ...skill, status: 'available', summary: 'One free language · No skill points',
      benefit: skill.mode === 'spoken' ? 'Speak and understand one language.' : 'Read and write one language.',
    }
    const purchase = purchases.get(skill.id)
    const { ranks, grantedRanks } = purchase
    const base = startingSkillTerms(skill, context.smartySkill, false)
    const chosen = startingSkillTerms(skill, context.smartySkill, true)
    const selected = context.activeOccupationSkills.includes(skill.name)
    const next = { ...purchase, ...(selected ? base : chosen) }
    const summary = [skill.ability, chosen.occupationBonus
      ? 'Already a class skill · +1 competence' : 'Permanent class skill · 1 point per rank']
    if (ranks && purchase.cost !== next.cost) {
      summary.push((selected ? 'Remove' : 'Select') + ' · ' + ranks * purchase.cost + ' → ' + ranks * next.cost + ' points')
    }
    if (invalidSkillPurchase(next)) summary.push('Review purchased ranks')
    return {
      ...skill, status: 'available', summary: summary.join(' · '),
      searchTerms: [skill.ability, abilityNames[ABILITY_KEYS.indexOf(skill.ability)]],
      benefit: chosen.occupationBonus
        ? base.classContext + '. This skill stays a class skill and gains +1 competence on checks.'
        : 'Cross-class → permanent class skill. The first-level cap increases from ' + base.cap + ' to ' + chosen.cap + '.',
      ranks, grantedRanks, limit: skillPurchaseLimit({ ...purchase, ...chosen }),
    }
  })
}

export function OccupationSkills({ draft, context, onChange, onLanguages, onNativeLanguage }) {
  const { occupation, activeOccupationSkills: active } = context
  const options = occupationSkillOptions(context)
  const selectedIds = options.filter(skill => active.includes(skill.name)).map(skill => skill.id)
  const excess = active.length - occupation.skillCount
  const remove = name => onChange(draft.occupationSkills.filter(skill => skill !== name))
  return <div className="occupation-skills">
    <p role="status">Occupation skills · {active.length} of {occupation.skillCount} selected
      {excess > 0 && <span className="creation-error"> · Deselect {excess} to fit this occupation. Purchased ranks are preserved.</span>}
    </p>
    {draft.occupationSkills.length > 0 && <div className="trait-chips" aria-label="Selected occupation skills" role="group">
      {draft.occupationSkills.map(name => <button key={name} type="button" onClick={() => remove(name)}>
        {active.includes(name) ? 'Remove · ' : 'Remove inactive skill · '}{name}
      </button>)}
    </div>}
    {options.some(row => row.language && active.includes(row.name)) &&
      <label>Native language
        <input value={draft.nativeLanguage} onChange={event => onNativeLanguage(event.target.value)} />
      </label>}
    {options.filter(row => row.language && active.includes(row.name)).map(({ name, mode }) =>
      <label key={mode}>{name} · Free language
        <input aria-label={'Occupation language for ' + name} value={draft.occupationLanguages?.[mode] ?? ''}
          onChange={event => onLanguages({ ...draft.occupationLanguages, [mode]: event.target.value })} />
      </label>)}
    <CharacterOptions key={occupation.id} title="Occupation skills" selectedIds={selectedIds}
      options={options} selectionLimit={occupation.skillCount} showAvailabilityFilter={false}
      searchPrompt="Search by skill or ability"
      description={'Choose permanent class skills. Skills you already have as class skills also gain +1 competence.' +
        (options.some(row => row.language) ? ' Language choices instead grant a free capability. They give no competence bonus or credit toward Linguist.' : '')}
      renderDetails={skill => skill.language ? null : <>
        <p>{skill.ranks} purchased · {skill.grantedRanks} granted · Purchase limit if selected {skill.limit}</p>
        <p>{skill.trainedOnly ? 'Trained only' : 'Can be used untrained'}{skill.untrainedUse && ' · ' + skill.untrainedUse}</p>
      </>}
      onSelect={(skill, checked) => checked ? onChange([...draft.occupationSkills, skill.name]) : remove(skill.name)} />
  </div>
}
