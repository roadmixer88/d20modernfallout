import { DiceText } from '../components/inline-roll.jsx'
import React, { useEffect, useState } from 'react'
import { attackCheck, damageCheck, weaponProfile } from './attack-profiles.jsx'
import { unarmedDamage, unarmedProfile } from '../../../../packages/rules/unarmed.js'
import { convertsWeapon, knockoutBlock, knockoutDamage, knockoutSizes } from '../../../../packages/rules/knockout-blow.js'
import { specialAttackHit } from '../../../../packages/rules/special-attack.js'
import { featCount } from '../../../../packages/rules/passives.js'

function strike(character, species, armor, weapon, silent, street) {
  if (!weapon) {
    const attack = attackCheck(character, species, armor, 'Melee', undefined, undefined, 'unarmed')
    const damage = damageCheck(character, armor, { id: 'unarmed', damageAbility: 'STR' }, 'Melee', '1d3')
    const profile = unarmedProfile(character, attack, damage, { silent, alcohol: character.combatChoices?.unarmed?.choices?.alcohol })
    return { attack: profile.attack, damage: { ...unarmedDamage(profile, true, street), strengthDamage: true } }
  }
  const actor = { ...character, combatChoices: { ...character.combatChoices, object: '', nonlethal: convertsWeapon(weapon) } }
  const profile = weaponProfile(actor, species, armor, weapon)
  const damage = knockoutDamage(profile)
  if (damage && street && profile.options.light) damage.extraDice = '1d4'
  return { attack: profile.attack, damage }
}

export function KnockoutBlow({ character, species, activeArmor, profiles, onRoll, onCombatChange, history = [] }) {
  const choices = character.combatChoices ?? {}
  const pending = choices.knockoutBlow
  const [size, setSize] = useState(pending?.size ?? 'Medium')
  const [id, select] = useState(pending?.id ?? '')
  const [helpless, confirm] = useState(!!pending)
  const [eligible, allow] = useState(!!pending)
  const [ready, spend] = useState(false)
  const [silent, setSilent] = useState(false)
  const [street, setStreet] = useState(false)
  const weapons = profiles.filter(p => p.type === 'Melee' && !p.options.beyond).map(p => p.weapon)
  const key = w => String(w.inventoryId ?? w.id)
  const weapon = weapons.find(w => key(w) === id)
  const canStreet = !!(featCount(character, 'Streetfighting') || featCount(character, 'Street Fighting')) &&
    (!id || profiles.some(p => key(p.weapon) === id && p.options.light))
  const spent = !!character.abilityUses?.['round:streetfighting']
  const { attack, damage } = strike(character, species, activeArmor, weapon, silent, canStreet && street && !spent)
  const defense = 5 + knockoutSizes[size]
  const label = 'Knockout Blow · ' + (weapon?.name ?? 'Unarmed strike')
  const unavailable = !!id && !weapon
  // A check in between can close the AP window. A later damage roll can
  // also spend the snapshotted damage bonuses, so never reuse them then.
  const entry = pending && history.find(row => row.targets === pending.targets || row.targets?.includes('damage.roll'))
  const current = !unavailable && pending?.id === id && pending.size === size && pending.targets === entry?.targets
  const blocked = knockoutBlock(character)
  useEffect(() => {
    if (!unavailable) return
    select('')
    spend(false)
    confirm(false)
    allow(false)
    setSilent(false)
    setStreet(false)
    if (pending) onCombatChange({ ...choices, knockoutBlow: null })
  }, [unavailable, pending, onCombatChange, choices])
  function reset() {
    setSilent(false)
    setStreet(false)
    if (pending) onCombatChange({ ...choices, knockoutBlow: null })
  }
  function roll() {
    if (onRoll({ ...attack, label, dice: '1d20' }) != null) {
      onCombatChange({ ...choices, last: null, knockoutBlow: { id, size, damage, targets: attack.targets } })
      setSilent(false)
      setStreet(false)
      spend(false)
    }
  }
  function deal() {
    onRoll({ ...pending.damage, label: label + ' · nonlethal critical' })
    reset()
    confirm(false)
    allow(false)
  }
  return <details className="knockout-blow">
    <summary>Knockout Blow</summary>
    <div className="ability-form">
      <small>Full-round action. Provokes attacks of opportunity. <a href="/compendium/guide-combat.html#knockout-blow"
        target="_blank" rel="noreferrer">Core p. 148</a></small>
      <label>Attack<select name="weapon" value={id} onChange={e => { reset(); select(e.target.value) }}>
        <option value="">Unarmed strike</option>
        {weapons.map(w => <option key={key(w)} value={key(w)}>{w.name}</option>)}
      </select></label>
      <label>Target size<select name="size" value={size} onChange={e => { reset(); setSize(e.target.value) }}>
        {Object.keys(knockoutSizes).map(s => <option key={s}>{s}</option>)}
      </select></label>
      {weapon && <small>{attack.rows.some(([source]) => source === 'Nonlethal attack')
        ? 'Nonlethal conversion −4 included' : 'No conversion penalty'}</small>}
      <label><input type="checkbox" name="helpless" checked={helpless} onChange={e => { reset(); confirm(e.target.checked) }} /> Helpless target within reach</label>
      <label><input type="checkbox" name="eligible" checked={eligible} onChange={e => { reset(); allow(e.target.checked) }} /> Target is susceptible to critical hits</label>
      <label><input type="checkbox" name="ready" checked={ready} onChange={e => spend(e.target.checked)} /> Spend a full round</label>
      {!id && !!featCount(character, 'Silent Death') && <label><input type="checkbox" name="silent" checked={silent}
        onChange={e => setSilent(e.target.checked)} /> Silent Death · successful Move Silently approach</label>}
      {canStreet && <div><label><input type="checkbox" name="street" disabled={spent} checked={!spent && street}
        onChange={e => setStreet(e.target.checked)} /> Streetfighting</label> · {spent ? 'Used this round' : <DiceText>+1d4 on hit</DiceText>}</div>}
      <button type="button" onClick={roll} disabled={!ready || !onRoll || !!blocked || !eligible || !helpless || unavailable ||
        attack.modifier == null || damage?.modifier == null}>Attack {attack.modifier} vs Defense {defense}</button>
      <div role="status">{blocked || (current && (specialAttackHit(entry, defense)
        ? <button type="button" disabled={!onRoll || !eligible || !helpless || damage?.modifier == null} onClick={deal}>
          Roll automatic critical damage · {pending.damage.dice}{pending.damage.extraDice && ' + 1d4'}</button>
        : 'Miss'))}</div>
      <small>No HP loss. If this hit meets or exceeds Constitution, Fortitude DC 15. Success dazes for one round. Failure knocks the target unconscious for <DiceText>1d4 + 1</DiceText> rounds. Core p. 142.</small>
    </div>
  </details>
}
