import React, { useState } from 'react'
import { characterSkills } from '../../../../packages/compendium/skills.js'
import { availableWealth } from '../../../../packages/rules/wealth.js'
import { workshops, improvements, complexities, crafts, workshopStep, partsCost, xpFloor, craftReserve, mastercraftGrades } from '../../../../packages/rules/workshop.js'
import { featCount } from '../../../../packages/rules/passives.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { skillTotals } from '../skill-totals.js'

function options(names) {
  return names.map(name => <option key={name}>{name}</option>)
}

function Plan({ available, reserve }) {
  const [feat, setFeat] = useState(available[0])
  const [skill, setSkill] = useState(crafts[0])
  const [grade, setGrade] = useState(mastercraftGrades[0])
  const parts = feat === workshops[2]
  return <>
    <label>Workshop feat<select name="feat" value={feat} onChange={e => {
      setFeat(e.target.value)
      setSkill(crafts[0])
      setGrade(mastercraftGrades[0])
    }}>{options(available)}</select></label>
    <label>Project name<input name="name" required /></label>
    {!parts && <>
      <label>Item Progress Level<input type="number" name="pl" required min="0" max="7" /></label>
      <label>Base purchase DC<input type="number" name="purchase" required min="0" /></label>
      <label><input name="access" type="checkbox" /> GM confirmed PL 6 supply or named PL 7 prototype</label>
    </>}
    {feat !== workshops[0] && <>
      <label>Workshop skill<select name="skill" value={skill} onChange={e => setSkill(e.target.value)}>
        {options(parts ? [...crafts, 'Repair'] : crafts)}
      </select></label>
      <label>Base skill DC<input type="number" name="dc" required min="1" /></label>
    </>}
    {parts && <>
      <label>Complexity<select name="complexity">{options(complexities)}</select></label>
      {skill === 'Repair' && <label>Predominant parts<select name="parts">{options(['Mechanical', 'Electrical'])}</select></label>}
      <small>Use the parts system when agreed with the GM. Count matching parts at the table. Apocalypse pp. 30, 60.</small>
    </>}
    {feat === workshops[1] && <>
      <label>Single improvement<select name="improvement">{options(improvements)}</select></label>
      <label>Bonus<select name="bonus" value={grade.bonus} onChange={e => setGrade(mastercraftGrades[e.target.selectedIndex])}>
        {mastercraftGrades.map(({ bonus, xp }) => <option value={bonus} key={bonus}>+{bonus} · {xp} XP</option>)}
      </select></label>
      <output>Craft DC +{grade.craftDC} · Purchase DC +{grade.bonus}</output>
      <label>Ordinary hours<input type="number" name="hours" required min="0" step="any" /></label>
      {reserve.balance === null && <label>Craft XP Reserve remaining (maximum {reserve.cap})
        <input type="number" name="balance" required min="0" max={reserve.cap} /></label>}
      <small>Choose one feature of an electronic or mechanical object. To upgrade that feature, pay the full new grade.
        Work takes twice the usual time. Engineer 5 halves that time. Future pp. 13, 21–22.</small>
    </>}
    {feat === workshops[0] && <small>After purchasing components, spend 24 hours and make both DC 30 Craft checks. Future p. 13.</small>}
    <button>Start project</button>
  </>
}

export function Workshop({ character, activeArmor, onSaveWork, onRoll }) {
  const available = workshops.filter(name => featCount(character, name))
  const { project: job, message } = character.workshop ?? {}
  const [notice, setNotice] = useState('')
  if (!available.length && !job) return <p className="source">
    To start a workshop project, you need {new Intl.ListFormat('en', { type: 'disjunction' }).format(workshops)}.
  </p>
  const parts = job?.stage === 'parts' && partsCost(character, job.skill, job.complexity, activeArmor)
  const skill = job?.stage === 'craft' && characterSkills(character).find(s => s.name === job.skill)
  const check = skill && skillTotals(character, skill, activeArmor).check
  const modifier = checkModifier(check?.total)
  const kit = skill && skill.name !== crafts[2]
  const wealth = availableWealth(character)
  const reserve = craftReserve(character)
  function dispatch(action) {
    const { updated, error } = workshopStep(character, action, onRoll, activeArmor)
    if (error) return setNotice(error)
    const status = onSaveWork(updated)
    setNotice(status === 'Saved.' ? '' : status ?? '')
  }
  function submit(event) {
    event.preventDefault()
    const action = Object.fromEntries(new FormData(event.currentTarget))
    for (const key of ['dc','pl','purchase','bonus','hours','count','take','balance']) if (key in action) action[key] = Number(action[key])
    if (skill && modifier != null) {
      const penalty = kit && action.missing ? -4 : 0
      action.modifier = modifier + penalty
      action.rows = [...check.rollRows, ...(penalty ? [['Missing tools', -4]] : [])]
      action.targets = ['skill.check', 'skill.' + skill.id.split('.').at(-1) + '.check']
    }
    dispatch({ ...action, type: job?.stage ?? 'plan' })
  }
  return <details className="workshop" open={!!job || !!message}>
    <summary>Workshop{job && ' · ' + job.name}</summary>
    <p role="status">{notice || message}</p>
    {!!reserve.cap && reserve.balance != null && <p>Craft XP Reserve · {reserve.balance} remaining. Spend reserve before personal XP.</p>}
    {job && <>
      <strong>{job.feat} · {job.name}</strong>
      <p>{job.skill} DC {job.dc}{job.hours && ' · ' + job.hours + ' hours'}
        {job.bonus && ' · ' + job.improvement + ' +' + job.bonus + ' · ' + job.xp + ' XP ' +
          (job.paid ? 'paid' : 'before the first check') + ' · Current XP ' + (character.xp ?? 'unknown') +
          ' · Minimum ' + (xpFloor(character) ?? 'unknown')}</p>
    </>}
    <form className="gear-form" key={[job?.stage,job?.skill,job?.retry].join('-')} onSubmit={submit}>
      {!job && <Plan available={available} reserve={reserve} />}
      {job?.stage === 'purchase' && <>
        <p>Wealth {wealth ?? 'unknown'} · Purchase DC {job.purchase}. A successful purchase can reduce Wealth.</p>
        {job.retry && <label><input name="waited" type="checkbox" required /> Repeated the shopping time</label>}
        {wealth > 0 && wealth < job.purchase && <label>Purchase method<select name="take">
          <option value="0">Roll Wealth</option><option value="10">Take 10</option><option value="20">Take 20 · twenty times the time</option>
        </select></label>}
        <button>Buy components</button>
      </>}
      {parts && <>
        <p>{job.parts} parts DC {parts.dc} · Spend {parts.cost} on the skill check.</p>
        <label>Matching parts on hand<input type="number" min="0" name="count" required /></label>
        <button>Check parts</button>
      </>}
      {job?.stage === 'craft' && <>
        {job.hours && job.first === undefined && <label><input type="checkbox" name="waited" required /> Spent {job.hours} hours</label>}
        {kit && <label><input type="checkbox" name="missing" /> Missing suitable tools (−4)</label>}
        {modifier == null || skill.untrainedTask ? <p>Train in {job.skill} before continuing.</p> :
          <>
            <label><input type="checkbox" name="take10" /> Take 10 when permitted</label>
            <button>Roll {job.skill} {check.total}</button>
          </>}
      </>}
      {job && <button type="button" onClick={() => dispatch({ type: 'cancel' })}>Close project without refund</button>}
    </form>
  </details>
}
