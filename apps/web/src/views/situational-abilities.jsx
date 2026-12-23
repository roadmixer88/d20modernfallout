import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { hasJinx } from '../../../../packages/rules/jinxed.js'
import { actsAsDisabled, pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { effectTarget } from '../../../../packages/rules/conditions.js'
import { combatActionBlock, totalDefenseBonus, totalDefenseId } from '../../../../packages/rules/total-defense.js'
import { actionPointLimit, trustRecipients } from '../../../../packages/rules/special-rolls.js'
import { spentThisRound, recoveryKinds, targetCount, activeAbilities, availableAbilities, blocked, targetAllowed, used } from '../../../../packages/rules/activations.js'
import { activationChoices } from '../ability-activation.js'
import { conditionTargets } from './condition-targets.js'
import './situational-abilities.css'

function duration(row) {
  if (row.duration === 'round') return row.rounds + (row.rounds === 1 ? ' round' : ' rounds')
  return { instant: 'Instant', roll: 'Next matching roll', combat: 'Until combat ends',
    damage: 'Next incoming damage', manual: 'Until ended' }[row.duration]
}

function effects(row, labels) {
  const groups = new Map()
  for (const effect of row.effects) {
    const { value } = effect
    const target = effectTarget(row, effect)
    if (!value) continue
    const amount = (value > 0 ? '+' : '') + value
    if (!groups.has(amount)) groups.set(amount, [])
    groups.get(amount).push(labels.get(target) ?? (target === '$choice' ? 'selected ' + row.choice : row.choice ?? target))
  }
  const parts = [...groups].map(([amount, names]) => amount + ' ' + names.join(', '))
  if (row.extraDamageDice) parts.push('+' + row.extraDamageDice + 'd6 damage')
  if (row.heal || row.healDice) parts.push('Recover ' + (row.healDice ?? row.heal) + ' HP')
  return parts.join(' · ')
}

function AbilityForm({ character, roster, equipment, ability, labels, act }) {
  const [ids, setIds] = useState(ability.recipient === 'ally' ? [] : [character.id])
  const [choice, setChoice] = useState('')
  const eligible = [character, ...roster.filter(row => row.id !== character.id)]
    .filter(row => targetAllowed(character, row, ability))
  const targets = eligible.filter(row => ids.includes(row.id))
  const recipient = targets[0] ?? character
  const options = activationChoices(recipient, recipient === character ? equipment : undefined, ability)
  const [amount, setAmount] = useState('')
  const [option, setOption] = useState('')
  const [externalKit, setExternalKit] = useState(false)
  const count = targetCount(character, ability)
  const max = count ?? ability.maxTargets ?? 1
  const { input } = ability
  const invalid = (input && (!amount || !Number.isSafeInteger(Number(amount)) ||
    Number(amount) < input.min || Number(amount) > input.max)) ||
    (ability.changeSpecies && (!option.trim() || option.trim().toLowerCase() === ability.currentSpecies?.toLowerCase()))
  const { limit, check } = ability
  const remaining = limit && limit.uses - used(character, ability)
  const reason = (!eligible.length && 'No eligible allies saved in this browser.') ||
    blocked(character, ability, targets) || (ability.choice && !options.length && 'No eligible ' + ability.choice + ' available.')
  const dice = ability.effectDice ?? (ability.actionDice && 'Best of ' + ability.actionDice + 'd6')
  return <div className="ability-form">
    <p><DiceText>{ability.description}</DiceText></p>
    <strong>{[ability.plan ? 'Duration varies by check' : duration(ability),
      ability.cost ? ability.cost + ' AP' : null,
      ability.opportunity && (ability.opportunity - (character.abilityUses?.['round:opportunity'] ?? 0)) + ' opportunities left this round',
      limit?.period === 'harvest' ? remaining + (remaining === 1 ? ' harvest available' : ' harvests available') :
        limit && remaining + ' of ' + limit.uses + ' left this ' + limit.period,
      check && check.dc != null && 'DC ' + (check.dc + (ability.choice === 'craft' ? Number(amount) : targets.length * (check.perTarget ?? 0))),
      ability.plan ? null : dice ? '+' + dice : effects(ability, labels)].filter(Boolean).join(' · ')}</strong>
    {ability.medical === 'surgery' && <>
      {ability.carriedKit ? <p>Using a carried surgery kit.</p> :
        <label><input type="checkbox" checked={externalKit} onChange={e => setExternalKit(e.target.checked)} />
          Use a borrowed or clinic surgery kit</label>}
      <small>Equipment and feat adjustment · {check.bonus - (ability.carriedKit || externalKit ? 0 : 4)}
        {!ability.carriedKit && !externalKit && ' (includes −4 without a kit)'}</small>
    </>}
    {input && <label>{input.label}
      <input type="number" min={input.min} max={input.max} step="1" value={amount}
        onChange={event => setAmount(event.target.value)} />
      <small>{input.min === Number.MIN_SAFE_INTEGER ? 'Enter the final attack roll, including modifiers.'
        : input.max >= Number.MAX_SAFE_INTEGER - 5 ? 'At least ' + input.min : input.min + ' to ' + input.max}</small>
    </label>}
    {ability.changeSpecies && <label>Previously encountered, GM-approved species
      <input value={option} list="known-species" onChange={event => setOption(event.target.value)} />
      <datalist id="known-species">{ability.options?.map(name => <option key={name} value={name} />)}</datalist>
    </label>}
    {ability.targetDice && (count ? <p>Rolled a limit of {count} this round.</p> :
      <button type="button" disabled={!!ability.disabled || !eligible.length}
        onClick={() => act({ type: 'count', id: ability.id })}>Roll {ability.targetDice} for recipients</button>)}
    {ability.choice && options.length > 0 && <label>Choose {ability.choice}
      <select value={choice} onChange={event => setChoice(event.target.value)}>
        <option value="">Select…</option>
        {options.map(item => <option key={item.target} value={item.target}>{item.label}</option>)}
      </select>
    </label>}
    {ability.recipient && (!ability.targetDice || count) && eligible.length > 0 && <fieldset>
      <legend>Recipients {max < eligible.length && '(up to ' + max + ')'}</legend>
      {eligible.map((row, index) => <label key={row.id ?? 'self'}>
        <input type={max === 1 ? 'radio' : 'checkbox'} name="ability-recipient" checked={ids.includes(row.id)}
          disabled={(row === character && ability.includeSelf) || (max > 1 && ids.length >= max && !ids.includes(row.id))}
          onChange={event => setIds(max === 1 ? [row.id] : event.target.checked ? [...ids, row.id] : ids.filter(id => id !== row.id))} />
        {row.name}{row === character ? ' (you)' : eligible.filter(r => r.name === row.name).length > 1 ? ' #' + (index + 1) : ''}
      </label>)}
    </fieldset>}
    <small>{ability.source}</small>
    {reason && <p>{reason}</p>}
    <button type="button" disabled={!!reason || !!invalid || (!!ability.choice && !options.some(item => item.target === choice))}
      onClick={() => act({ type: 'activate', id: ability.id, targets: ids, choice, input: Number(amount), option, externalKit })}>
      {check?.take10 || ability.take10 ? 'Take 10 ·' : check ? 'Roll to activate' : 'Activate'} {ability.name}
    </button>
  </div>
}

function TransferPoints({ officers, character, act }) {
  const [id, setId] = useState('')
  const [amount, setAmount] = useState('1')
  const value = Number(amount)
  return <details>
    <summary><span>Transfer action points</span></summary>
    <div className="ability-form">
      <label>Consenting Field Officer
        <select value={id} onChange={event => setId(event.target.value)}>
          <option value="">Choose an officer…</option>
          {officers.map((officer, index) => <option key={officer.id} value={officer.id}>
            {officer.name} · {officer.actionPoints} AP{officers.length > 1 ? ' (#' + (index + 1) + ')' : ''}
          </option>)}
        </select>
      </label>
      <label>Action points ({character.actionPoints} available)
        <input type="number" min="1" max={character.actionPoints} value={amount} onChange={event => setAmount(event.target.value)} />
      </label>
      <small>Free action · D20 Future PDF p. 27</small>
      <button type="button" disabled={!id || !Number.isSafeInteger(value) || value < 1 || value > character.actionPoints}
        onClick={() => { act({ type: 'transfer', recipient: id, amount: value }); setId('') }}>Transfer AP</button>
    </div>
  </details>
}

export function SituationalAbilities({ overview, combatView, hasTurn, character, roster, equipment, onAction, nearbyJinx, onNearbyJinx }) {
  const [selected, select] = useState('')
  const [message, report] = useState('')
  const abilities = availableAbilities(character)
  const active = activeAbilities(character)
  const periods = Object.keys(character.abilityUses ?? {}).map(key => key.split(':')[0])
  periods.push(...abilities.flatMap(ability => ability.clocks ?? []))
  if (hasTurn && !periods.includes('round')) periods.push('round')
  const officers = trustRecipients(character, roster)
  if (character.conditions?.some(row => recoveryKinds.includes(row.kind)) && !periods.includes('day')) periods.push('day')
  const actionBlock = combatActionBlock(character) || (pendingAttack(character) && 'Roll any confirmation and damage before finishing your attack.')
  const labels = new Map(conditionTargets(character, equipment).map(item => [item.target, item.label]))
  const ability = abilities.find(item => item.id === selected) ??
    abilities.find(item => item.id !== 'core.surgery' || item.carriedKit || !item.check.bonus) ?? abilities[0]
  const act = event => report(onAction(event))
  const showJinx = onNearbyJinx && !hasJinx(character)
  const canReset = periods.some(period => period === 'day' || period === 'week')
  const jinx = showJinx && <label>
      <input type="checkbox" checked={nearbyJinx} onChange={event => onNearbyJinx(event.target.checked)} />
      Within 30 ft of someone with Jinxed
    </label>
  const abilitiesPanel = <>
    {ability && !actionBlock && <details>
      <summary><span>Situational abilities</span> ({abilities.length})</summary>
      <select aria-label="Situational ability" value={ability.id}
        onChange={event => { select(event.target.value); report('') }}>
        {abilities.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <AbilityForm key={ability.id + ':' + targetCount(character, ability)} {...{ character, roster, equipment, ability, labels, act }} />
    </details>}
    {!actionBlock && officers.length > 0 && <TransferPoints {...{ officers, character, act }} />}
  </>
  const resetHint = canReset && <small>Starting a new day or week ends active abilities and resets uses for that period.
        {abilities.some(item => item.limit?.period === 'harvest') && ' Unclaimed Bonsai harvests carry over.'}</small>
  const resetButtons = ['day', 'week'].filter(period => periods.includes(period)).map(period =>
        <button key={period} type="button" onClick={() => act({ type: period })}>New {period}</button>)
  const compact = overview || combatView
  const totalDefense = <button type="button" onClick={() => act({ type: 'total-defense' })}
        title={character.hp <= 0 ? 'Spend your one disabled action.' : 'Spend your attack action for one round. You may move but take no other actions.'}>
        Total Defense · +{totalDefenseBonus(character)} dodge
      </button>
  return <div className="situational">
    {pendingAttack(character)
      ? <button type="button" onClick={() => act({ type: 'finish-disabled', action: 'attack' })}>Finish attack · −1 HP</button>
      : !actionBlock && actsAsDisabled(character) && <>
        <button type="button" onClick={() => act({ type: 'finish-disabled', action: 'move' })}>Finish move</button>
        <button type="button" onClick={() => act({ type: 'finish-disabled', action: 'strenuous' })}>Finish strenuous action · −1 HP</button>
      </>}
    {!compact && jinx}
    {hasJinx(character, nearbyJinx) && <small>Jinxed · Natural 1 or 2 fails attacks, confirmations and skill checks.</small>}
    {actionBlock ? <p>{actionBlock}</p> : !overview && totalDefense}
    {compact
      ? (showJinx || canReset || (!actionBlock && (overview || ability || officers.length > 0))) && <details className="turn-options">
        <summary><span>Abilities and effects</span></summary>
        {overview && !actionBlock && totalDefense}
        {jinx}
        {abilitiesPanel}
        {resetHint}
        <div className="ability-clock">{resetButtons}</div>
      </details>
      : abilitiesPanel}
    {character.initiativeCount != null && <p>Current initiative <strong>{character.initiativeCount}</strong></p>}
    {spentThisRound(character) > 0 && <p>{spentThisRound(character)} of {actionPointLimit(character)} AP spent this round</p>}
    {active.map(row => <div className="ability-active" key={row.id}>
      <div><strong>{row.name}{row.from && ' from ' + row.from}</strong> · {duration(row)}
        <p><DiceText>{effects(row, labels) || row.choice || row.description}</DiceText></p>
        {row.fatigue && <small>Fatigue follows when this ends.</small>}
      </div>
      {!actionBlock && row.readyRounds && <button type="button" onClick={() => act({ type: 'start', id: row.id })}>
        Use item · {row.readyRounds} rounds
      </button>}
      {!row.delayedHit && row.sourceId !== totalDefenseId && <button type="button" aria-label={'End ' + row.name} onClick={() => act({ type: 'end', id: row.id })}>End</button>}
      {row.avoidFatigue && <button type="button" disabled={character.actionPoints < 1 || spentThisRound(character) >= actionPointLimit(character)}
        onClick={() => act({ type: 'end', id: row.id, prevent: true })}>End without fatigue · 1 AP</button>}
    </div>)}
    {!compact && resetHint}
    <div className="ability-clock">
      {(character.initiativeCount != null || periods.includes('round') || active.some(row => row.duration === 'round')) && <button type="button" onClick={() => act({ type: 'round' })}>Next round</button>}
      {(character.initiativeCount != null || periods.includes('combat') || active.some(row => row.duration === 'combat')) &&
        <button type="button" onClick={() => act({ type: 'combat' })}>End combat</button>}
      {!compact && resetButtons}
    </div>
    <div role="status">{message}</div>
  </div>
}
