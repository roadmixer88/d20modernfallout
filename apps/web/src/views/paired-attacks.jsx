import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { startingSpecies } from '../../../../packages/compendium/character-creation.js'
import { fullAttack, handUse, otherEnd } from '../../../../packages/rules/paired-attacks.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { diceFormula } from '../../../../packages/rules/dice.js'
import { NamedActions } from './attack-options.jsx'
import { Disclosure } from '../components/disclosure.jsx'
import { RollButton } from '../components/rolls.jsx'
import './paired-attacks.css'

function Hand({ hand, onRoll, character, onCombatChange }) {
  const { label, profile, attacks, damageRoll } = hand
  const name = label + ' · ' + profile.weapon.name
  const dice = diceFormula(profile.damage)
  const amount = dice && damageRoll.modifier != null ? dice.adjustment + damageRoll.modifier : null
  const formula = amount == null ? 'unavailable' : dice.count + 'd' + dice.sides + (amount ? signedModifier(amount) : '')
  const options = { modes: [], substitutions: [], threat: 20, ...profile.options }
  const roll = { ...profile, weapon: { ...profile.weapon, name }, options, damageRoll, highest: attacks[0],
    rollKey: 'hand-' + label + '-' + profile.key }
  const renderAttack = strike => attacks.map((attack, i) => {
    const extra = i === 1 && hand.extra
    const number = hand.extra && i > 1 ? i : i + 1
    const rollAttack = strike && (spec => strike(i === 0 && label === 'Primary' && options.forceCritical ? { ...spec, knockout: true } : spec))
    return <RollButton key={i} onRoll={rollAttack} label={name + ' ' + (extra || 'attack ' + number)} {...attack}>
      {extra || 'Attack ' + number} {attack.modifier == null ? 'unavailable' : signedModifier(attack.modifier)}
    </RollButton>
  })
  return <div className="quick-attack">
    <strong>{name}</strong>
    <div className="quick-attack-actions">
      <NamedActions profile={roll} character={character} onRoll={onRoll} onChange={onCombatChange}
        showTotals renderAttack={renderAttack} damageTotal={formula + (options.extraDice ? ' + ' + options.extraDice : '') +
          (options.mutationDice ?? []).map(die => ' + ' + die.extra).join('')} />
    </div>
  </div>
}

export function PairedAttacks({ character, profiles, activeArmor, onRoll, context, onChange, onCombatChange }) {
  const [local, setLocal] = useState({})
  const [combat, setCombat] = useState({})
  if (!onCombatChange) {
    character = { ...character, combatChoices: combat }
    onCombatChange = setCombat
  }
  const choices = onChange ? context ?? {} : local
  const change = (key, value) => (onChange ?? setLocal)({ ...choices, [key]: value })
  const size = startingSpecies.find(species => species.name === character.species)?.size
  const items = profiles.filter(({ weapon, type }) =>
    (weapon.repeatableNatural || !weapon.id?.startsWith('natural-')) && ['Melee', 'Ranged'].includes(type)).map(profile => {
    const { weapon } = profile
    const key = weapon.inventoryId ?? weapon.id
    const known = handUse(weapon, size)
    return { ...profile, key, known, use: known ?? choices['use-' + key] }
  })
  if (!items.length || !onRoll) return null
  const primary = items.find(item => item.key === choices.primary) ?? items[0]
  const offItems = items.filter(item => !item.weapon.repeatableNatural)
  const off = !primary.weapon.repeatableNatural && offItems.find(item => item.key === choices.off)
  const result = fullAttack(character, primary, off, activeArmor, size)
  const secondDie = otherEnd(primary.weapon)
  const pick = (hand, label, selected) => <label>{label}
    <select value={selected?.key ?? ''} onChange={event => change(hand, event.target.value)}>
      {hand === 'off' && <option value="">None</option>}
      {(hand === 'off' ? offItems : items).map(({ key, weapon }, index) => <option key={key} value={key}>
        {weapon.name}{items.some(item => item.key !== key && item.weapon.name === weapon.name) ? ' #' + (index + 1) : ''}
      </option>)}
    </select>
  </label>
  return <Disclosure label="Full attack" summary={off ? 'Two hands' : result.error ? 'Choose use' : result.hands[0].attacks.length + ' primary'}>
    <div className="paired-attacks">
      {pick('primary', 'Primary hand', primary)}
      {!primary.weapon.repeatableNatural && pick('off', 'Off hand', off)}
      {items.filter(item => !item.known && (item === primary || item === off) &&
        (off || item.options?.chooseHands || item.options?.shieldBlock || item.use)).map(item =>
        <label key={item.key}>{item.weapon.name} use
          <select value={item.use ?? ''} onChange={event => change('use-' + item.key, event.target.value)}>
            <option value="">Choose…</option><option value="light">Light</option>
            <option value="one">One-handed</option><option value="two">Two-handed</option>
            <option value="double">Double weapon</option>
          </select>
        </label>)}
    </div>
    {secondDie && <p>Brain buster · Choose the same weapon in both hands for <DiceText>{primary.damage}</DiceText> primary and <DiceText>{secondDie}</DiceText> light off-hand damage. Apocalypse p. 25.</p>}
    {result.error ? <p role="status">{result.error}</p> : <>
      <p>Full round. Roll each attack separately, highest bonus first. Roll damage for each hit.</p>
      {result.notices.map(message => <p key={message}>{message}</p>)}
      {result.hands.map(hand => <Hand key={hand.label} hand={hand} {...{ onRoll, character, onCombatChange }} />)}
    </>}
    <p className="source">Core PDF pp. 41, 78, 86, 89, 131–132, 138–139, 168–170 · CORE-21</p>
  </Disclosure>
}
