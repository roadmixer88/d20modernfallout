import React, { useState } from 'react'
import { characterSkills } from '../../../../packages/compendium/skills.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { consumeRoll } from '../../../../packages/rules/activations.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { featCount } from '../../../../packages/rules/passives.js'
import { finishSense, senseBlock, senseOutcome, spotCircumstances } from '../../../../packages/rules/sense-mutation.js'
import { skillTotals } from '../skill-totals.js'

const label = subject => 'Sense Mutation · Spot · ' + subject
const targets = ['skill.check', 'skill.spot.check']

function Observe({ character, activeArmor, combatChoices, onRoll, save }) {
  const [subject, setSubject] = useState('')
  const [feet, setFeet] = useState('')
  const [living, setLiving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [permission, setPermission] = useState(false)
  const skill = characterSkills(character).find(s => s.id === 'core.skill.spot')
  const { check, livingSpot, mastery } = skillTotals({ ...character, combatChoices }, skill, activeArmor)
  const spot = living && livingSpot ? livingSpot : check
  const extra = feet !== '' && spotCircumstances(Number(feet), busy)
  const base = checkModifier(spot.total)
  const modifier = extra && base != null ? base + extra.reduce((sum, [, n]) => sum + n, 0) : null
  const block = senseBlock(character, subject)
  const disabled = !subject.trim() || !ready || modifier == null || !!block
  const wisdom = getAbilityCheck(character, 'WIS', activeArmor).effectiveScore
  const pendingData = { subject: subject.trim(), wisdom }
  return <>
    <label>Creature name or identifier<input name="subject" value={subject} onChange={e => {
      setSubject(e.target.value)
      setReady(false)
      setPermission(false)
      setLiving(false)
    }} /></label>
    <label>Distance in feet (0–30)<input type="number" name="feet" min="0" max="30" step="any" value={feet} onChange={e => setFeet(e.target.value)} /></label>
    <label><input type="checkbox" name="busy" checked={busy} onChange={e => setBusy(e.target.checked)} /> In the midst of activity (−5)</label>
    {livingSpot && <label><input type="checkbox" name="living" checked={living} onChange={e => setLiving(e.target.checked)} /> Living creature without total cover</label>}
    <label><input type="checkbox" name="ready" checked={ready} onChange={e => setReady(e.target.checked)} /> Spend a full round observing this creature</label>
    <small>Spot takes −1 per 10 feet. Take 10 only when permitted.</small>
    {skill.ranks < 1 && <label><input type="checkbox" name="permission" checked={permission}
      onChange={e => setPermission(e.target.checked)} /> GM permits taking 10 untrained</label>}
    <button type="button" disabled={disabled} onClick={() => onRoll({
      label: label(subject.trim()), targets, dice: '1d20', modifier, rows: [...spot.rollRows, ...extra], pendingField: 'senseMutation', pendingData,
    })}>Roll Spot{modifier != null && ' · ' + modifier}</button>
    <button type="button" disabled={disabled || (busy && !mastery) || (skill.ranks < 1 && !permission)} onClick={() =>
      save({ ...consumeRoll(character, targets), senseMutation: { ...pendingData, total: 10 + modifier } })}>Take 10{modifier != null && ' · ' + (10 + modifier)}</button>
    <span role="status">{block || (feet && !extra && 'Choose a target within 30 feet.')}</span>
  </>
}

function Oppose({ character, latestRoll, resolveRoll, save }) {
  const [disguise, setDisguise] = useState('')
  const [gm, setGM] = useState('')
  const [different, setDifferent] = useState(false)
  const [cha, setCha] = useState('')
  const pending = character.senseMutation
  const result = senseOutcome(pending, disguise === '' ? null : Number(disguise), different, cha === '' ? null : Number(cha))
  const latest = latestRoll?.label === label(pending.subject) && !latestRoll.resolved
  function finish() {
    if (latest) resolveRoll()
    if (gm) {
      const blocked = gm === 'blocked'
      save(finishSense(character, blocked), pending.subject + ' · GM resolved the check.' + (blocked ? ' Wait 24 hours.' : ''))
      return
    }
    save(finishSense(character, result.blocked), pending.subject + ' · Spot ' + pending.total +
      ' vs Disguise ' + result.opposition + ' · ' + result.text)
  }
  return <>
    <p>{pending.subject} · Spot {pending.total}{pending.failed && ' (Jinx failure)'}</p>
    {latest && <small>Adjust this roll before resolving, rolling again or reloading the page.</small>}
    <label>GM resolution<select name="gm" value={gm} onChange={e => setGM(e.target.value)}>
      <option value="">Compare against Disguise</option>
      <option value="blocked">GM withheld total and confirmed a 24-hour wait</option>
      <option value="clear">GM withheld total and confirmed no wait</option>
    </select></label>
    {!gm && <>
      <label>GM’s Disguise total before species bonus<input type="number" name="disguise" value={disguise} onChange={e => setDisguise(e.target.value)} /></label>
      <label><input type="checkbox" name="different" checked={different} onChange={e => setDifferent(e.target.checked)} /> Different species (+5 Disguise)</label>
      {result?.opposition === pending.total && !pending.failed && <label>Target Charisma for tie (if known)
        <input type="number" min="0" name="cha" value={cha} onChange={e => setCha(e.target.value)} /></label>}
    </>}
    <button type="button" disabled={!gm && !result} onClick={finish}>Resolve Sense Mutation</button>
  </>
}

export function SenseMutation(props) {
  const { character, onSaveWork } = props
  const [message, setMessage] = useState('')
  if (!character.senseMutation && !featCount(character, 'Sense Mutation')) return null
  function save(updated, text = '') {
    const status = onSaveWork(updated)
    setMessage([text, status !== 'Saved.' && status].filter(Boolean).join(' '))
  }
  return <details className="sense-mutation">
    <summary>Sense Mutation{character.senseMutation && ' · awaiting Disguise'}</summary>
    <div className="ability-form">
      {character.senseMutation ? <Oppose {...props} save={save} /> :
        <Observe {...props} save={save} onRoll={spec => { setMessage(''); props.onRoll(spec) }} />}
      <p role="status">{message}</p>
      <small>The GM determines what can be revealed. Concealed mutations remain hidden. <a href="/compendium/guide-feats.html#sense-mutation" target="_blank" rel="noreferrer">Apocalypse pp. 59–60</a> · Core p. 74</small>
    </div>
  </details>
}
