import React, { useState } from 'react'
import { activeOath, aidBonus } from '../../../../packages/rules/allegiances.js'
import { specialAttackHit } from '../../../../packages/rules/special-attack.js'
import { pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { attackCheck } from './attack-profiles.jsx'

export function AidAnother({ character, roster = [], species, activeArmor, onRoll, onCombatChange, history = [], latestRoll, onResolveRoll }) {
  const [allyId, select] = useState('')
  const [name, setName] = useState('')
  const [opponent, setOpponent] = useState('')
  const [shared, setShared] = useState(false)
  const [ready, setReady] = useState(false)
  const choices = character.combatChoices ?? {}
  const allies = roster.filter(row => row.id !== character.id)
  const ally = allies.find(row => row.id === allyId)
  const oath = activeOath(character)
  const qualifies = ally ? ally.allegiances?.some(a => a.trim().toLowerCase() === oath?.toLowerCase()) : shared
  const bonus = aidBonus(character, qualifies)
  const recipient = ally?.name ?? name.trim()
  const attack = attackCheck(character, species, activeArmor, 'Melee')
  const block = combatActionBlock(character) || (pendingAttack(character) && 'Finish the pending attack first.') ||
    (attack.modifier == null && 'Melee attack unavailable.')
  const aid = choices.aid
  const current = aid && !aid.benefit && history.find(row => row.targets === aid.targets)
  function roll() {
    const foe = opponent.trim()
    const label = 'Aid Another · ' + recipient + ' vs ' + foe
    if (onRoll({ ...attack, label, dice: '1d20' }) == null) return
    onCombatChange({ ...choices, last: null, aid: { label, recipient, foe, bonus, targets: attack.targets } })
    setReady(false)
  }
  function choose(benefit) {
    if (current === latestRoll) onResolveRoll?.()
    onCombatChange({ ...choices, aid: { ...aid, benefit } })
  }
  return <details className="aid-another">
    <summary>Aid Another</summary>
    <div className="ability-form">
      <small>Attack action · Melee against Defense 10. Deals no damage. <a href="/compendium/guide-combat.html#helping-allies-and-attacking-an-area" target="_blank" rel="noreferrer">Core p. 149</a></small>
      {!!allies.length && <label>Ally<select name="recipient" value={allyId} onChange={e => {
        select(e.target.value)
        setReady(false)
        setShared(false)
      }}>
        <option value="">Other ally</option>
        {allies.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select></label>}
      {!ally && <label>Ally name<input name="ally" value={name} onChange={e => {
        setName(e.target.value)
        setReady(false)
        setShared(false)
      }} /></label>}
      {oath && !ally && <label><input type="checkbox" name="shared" checked={shared}
        onChange={e => setShared(e.target.checked)} /> Ally shares my oath to {oath}</label>}
      <label>Opponent<input name="opponent" value={opponent} onChange={e => {
        setOpponent(e.target.value)
        setReady(false)
      }} /></label>
      <label><input type="checkbox" name="position" checked={ready} onChange={e => setReady(e.target.checked)} />
        I can attack this opponent in melee and my ally is engaging them.</label>
      <button type="button" disabled={!onRoll || !!block || !recipient || !opponent.trim() || !ready} onClick={roll}>
        Roll Aid Another {signedModifier(attack.modifier)} · +{bonus} on success</button>
      {block && <small>{block}</small>}
      <div role="status">
        {current && <>{aid.label} · {current.result} vs Defense 10 · {specialAttackHit(current, 10)
          ? <>Success. Choose one benefit.
            <button type="button" onClick={() => choose('attack')}>Attack +{aid.bonus}</button>
            <button type="button" onClick={() => choose('Defense')}>Defense +{aid.bonus}</button></>
          : 'Miss. No bonus.'}</>}
        {aid?.benefit && <>{aid.recipient} gets +{aid.bonus} circumstance to {aid.benefit} against {aid.foe} on their next turn.
          Apply once at the table. This includes any Improved Aid Another or Oathbound bonus.</>}
      </div>
    </div>
  </details>
}
