import { DiceText } from '../components/inline-roll.jsx'
import { defensiveDodge } from '../../../../packages/rules/total-defense.js'
import { VehicleSpeed } from './vehicle-speed.jsx'
import { remainingRounds } from '../../../../packages/rules/firearms.js'
import { plasmaTarget } from '../../../../packages/rules/future-shot.js'
import { actsAsDisabled, pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import React, { useLayoutEffect, useRef } from 'react'
import { NervePinch } from './feat-actions.jsx'
import { GravitySnare } from './gravity-snare.jsx'
import { adjacentTarget, isLongarm, meleeTrades, objectSizes, improvisedAttack, rabidAttack } from '../../../../packages/rules/attack-options.js'
import { featCount } from '../../../../packages/rules/passives.js'
import { diceFormula } from '../../../../packages/rules/dice.js'
import { unarmedConfirmation, unarmedHit } from '../../../../packages/rules/unarmed.js'
import { RollButton } from '../components/rolls.jsx'

export function AttackOptions({ children, character, onCombatChange, attacks, species }) {
  const choices = character.combatChoices ?? {}
  const { maxPower, maxExpertise, power, expertise } = meleeTrades(character, choices)
  const ranged = attacks.some(item => item.attackType === 'Ranged')
  const plasma = attacks.some(item => item.futureLoad?.type === 'Plasma-coated')
  const usesDistance = ranged || attacks.some(item => item.reachFeet)
  const melee = attacks.some(item => item.attackType === 'Melee')
  const sunder = featCount(character, 'Sunder') > 0
  const fastShot = character.specialAbilities?.some(row => row.name === 'Fast Shot')
  const longarm = attacks.some(isLongarm)
  const set = (key, value) => onCombatChange({ ...choices, [key]: value, last: null,
    ...(['target', 'intoMelee'].includes(key) && { clearShot: false }),
    ...(key === 'target' && { targetArmor: '' }), ...(key === 'distance' && { adjacent: undefined }) })
  const number = (label, key, value, max) => <label>{label}
    <input type="number" min="0" max={max} value={value} onChange={e => set(key, e.target.value)} />
  </label>
  const thrown = !!choices.size && !!choices.thrown
  const sizes = objectSizes.filter(size => improvisedAttack(character, species, size, thrown))
  const canThrow = !!improvisedAttack(character, species, choices.size, true)
  const panel = useRef(null)
  const paired = choices.last?.id?.startsWith('hand-') || choices.cleave?.rollKey?.startsWith('hand-')
  const unarmed = !!(choices.unarmed?.last || choices.unarmed?.cleave)
  const pending = pendingAttack(character)
  useLayoutEffect(() => {
    if (!children || !panel.current || !(pending || paired || unarmed)) return
    panel.current.open = true
    const strike = panel.current.querySelector('.quick-strike')
    if (paired) strike.querySelector('.paired-attacks')?.closest('details')?.setAttribute('open', '')
    if (unarmed) strike.querySelector('.unarmed-strike')?.setAttribute('open', '')
  }, [!!children, paired, unarmed, pending])
  if (!onCombatChange) return null
  const summary = [
    choices.target !== '' && choices.target != null && 'Defense ' + choices.target,
    plasma && choices.targetArmor !== '' && choices.targetArmor != null && 'Armor ' + choices.targetArmor,
    power && 'Power Attack ' + power, expertise && 'Expertise ' + expertise,
    usesDistance && choices.distance !== '' && choices.distance != null && choices.distance + ' ft',
    longarm && adjacentTarget(choices) && 'Adjacent',
    choices.fightingDefensively && 'Fighting defensively', choices.prone && 'Attacking prone', choices.higherGround && 'Higher ground', choices.flanking && 'Flanking',
    choices.unseenAttacker && 'Invisible', choices.intoMelee && (choices.clearShot ? 'Clear shot' : 'Into melee'), choices.nonlethal && 'Nonlethal', choices.object && (sunder ? 'Sunder' : 'Held object'),
    choices.speed, choices.size && (thrown ? 'Thrown improvised · ' : 'Improvised · ') + choices.size, choices.mode].filter(Boolean)
  const clear = <button type="button" onClick={() => onCombatChange({})}>Clear combat choices</button>
  if (children) return <>
    {summary.length > 0 && <div className="quick-modifiers">
      <span>Target and modifiers · {summary.join(' · ')}</span>
      {clear}
    </div>}
    <details className="quick-combat-options" ref={panel}>
      <summary><span>Full attack, defense and unarmed strike</span></summary>
      <section className="quick-strike" aria-label="Full attack, defense and unarmed strike">{children}</section>
    </details>
  </>
  const style = <>
    {!!maxPower && number('Power Attack (max ' + maxPower + ')', 'power', power, maxPower)}
    {!!maxExpertise && number('Combat Expertise (max ' + maxExpertise + ')', 'expertise', expertise, maxExpertise)}
    {melee && <label><input type="checkbox" checked={!!choices.nonlethal}
      onChange={e => set('nonlethal', e.target.checked)} /> Nonlethal melee weapon attack</label>}
    {(sunder || fastShot) && <label>{sunder ? 'Sunder' : 'Object target'}<select value={choices.object ?? ''} onChange={e => set('object', e.target.value)}>
      <option value="">Off</option>
      {sunder && <option value="object">Other object</option>}
      {sunder && <option value="carried">Carried but not held</option>}
      <option value="held">Held object or weapon</option>
    </select></label>}
  </>
  const distance = <>
    {usesDistance && number('Distance (ft)', 'distance', choices.distance ?? '')}
    {longarm && <label><input type="checkbox" checked={adjacentTarget(choices)}
      onChange={e => set('adjacent', e.target.checked)} /> Adjacent target (−4 with longarms)</label>}
  </>
  const visibility = <>
    <label><input type="checkbox" checked={!!choices.unseenAttacker}
      onChange={e => set('unseenAttacker', e.target.checked)} /> Invisible to target (+2 melee and ranged)</label>
    {ranged && <label><input type="checkbox" checked={!!choices.intoMelee}
      onChange={e => set('intoMelee', e.target.checked)} /> Target in melee with ally</label>}
    {ranged && choices.intoMelee && <>
      <label><input type="checkbox" checked={!!choices.clearShot}
        onChange={e => set('clearShot', e.target.checked)} /> Target part at least 10 ft from nearest ally</label>
      <p>Check line of sight, range and cover separately. Adjacent enemies usually engage. An immobilized foe counts only while under attack.</p>
    </>}
  </>
  const vehicle = <>
    <VehicleSpeed choices={choices} onChange={onCombatChange} />
  </>
  const improvised = <>
    {!!sizes.length && <label>Improvised attack<select value={sizes.includes(choices.size) ? choices.size : ''}
      onChange={e => onCombatChange({ ...choices, size: e.target.value, thrown, last: null })}>
      <option value="">Off</option>{sizes.map(size => <option key={size}>{size}</option>)}
    </select></label>}
    {!!sizes.length && choices.size && <label><input type="checkbox" checked={thrown} disabled={!canThrow && !thrown}
      onChange={e => set('thrown', e.target.checked)} /> Thrown{!canThrow && !thrown && ' (requires a larger weapon)'}</label>}
  </>
  const targetDefense = <>
    {number('Target Defense (optional)', 'target', choices.target ?? '')}
  </>
  const position = <>
    <label><input type="checkbox" checked={!!choices.prone}
      onChange={e => set('prone', e.target.checked)} /> Attacking prone (−4 melee, no ranged bonus)</label>
    <label><input type="checkbox" checked={!!choices.flanking}
      onChange={e => set('flanking', e.target.checked)} /> Flanking confirmed (+2 melee with a threatening ally directly opposite)</label>
    <label><input type="checkbox" checked={!!choices.higherGround}
      onChange={e => set('higherGround', e.target.checked)} /> Higher ground (+1 melee)</label>
    <label><input type="checkbox" checked={!!choices.fightingDefensively}
      onChange={e => set('fightingDefensively', e.target.checked)} /> Fighting defensively (−4 attacks, +{defensiveDodge(character)} dodge this round)</label>
  </>
  const targetArmor = <>
    {plasma && number('Armor included in Defense (plasma-coated only)', 'targetArmor', choices.targetArmor ?? '')}
  </>
  return <details className="attack-options" id="attack-setup">
    <summary><span>Target and modifiers</span>{summary.length > 0 && ' · ' + summary.join(' · ')}</summary>
    <fieldset className="attack-choice-group">
      <legend>Target</legend>
      {targetDefense}{targetArmor}{distance}
    </fieldset>
    <fieldset className="attack-choice-group">
      <legend>Position</legend>
      {visibility}{position}{vehicle}
    </fieldset>
    <fieldset className="attack-choice-group">
      <legend>Attack style</legend>
      {style}{improvised}
    </fieldset>
    {clear}
    <small>These choices carry between Overview and Combat until cleared or the round advances.</small>
  </details>
}

// CORE-11 and Fallout PDF pp. 31–32, 37–38. The player declares the
// other character's outcome. Keep the attack's original modifier.
export function FollowUp({ character, attack, highest, onStrike, ranged, onRoll }) {
  if (!attack || !onStrike || pendingAttack(character)) return null
  const capstone = name => character.classes?.some(c => c.name === name && c.levels >= 10)
  const great = !ranged && featCount(character, 'Great Cleave') > 0
  const eligible = ranged ? capstone('Scourge of the Wastes') : featCount(character, 'Cleave') > 0
  const key = ranged ? 'scourge' : 'cleave'
  const label = ranged ? 'Scourge' : great ? 'Great Cleave' : 'Cleave'
  const ranks = character.skills?.find(skill => skill.name === 'Intimidate')?.ranks ?? 0
  const rabid = rabidAttack(character, highest)
  const canFollow = great || (eligible && !character.abilityUses?.['round:' + key])
  return <>
    {rabid && canFollow && <small>Choose one bonus attack for this hit.</small>}
    {rabid && <button type="button" onClick={() => onStrike(rabid)}>
      Rabid · killed a foe, another in reach
    </button>}
    {canFollow &&
      <button type="button" title={'After a drop below 0 HP or massive damage knockout, without moving. ' +
        (ranged ? 'Another target within one range increment.' : 'Another adjacent opponent.')}
        onClick={() => onStrike({ ...attack, label, cleave: !great && !ranged, scourge: ranged })}>
        {label} · foe down
      </button>}
    {capstone('Raider Ringleader') && <div>
      <button type="button" onClick={() => onRoll({ ...attack, cleave: false, scourge: false,
        label: 'Hellspawn vs original Defense' })}>Hellspawn · critical or massive damage</button>
      <small>On success, target’s allies take −2 morale on attacks, damage and saves for {ranks} rounds.</small>
    </div>}
  </>
}

export function NamedActions({ renderAttack, profile, character, onRoll, showTotals, onChange, attackTotal, damageTotal }) {
  const { weapon, attack, damageRoll, damage, options } = profile
  if (options.heldBlocked) return <small>Fast Shot prevents firing at a held object or weapon.</small>
  if (options.proneBlocked) return <small>Cannot use {weapon.name} while prone.</small>
  const { id, name } = weapon
  const state = character.combatChoices ?? {}
  const update = patch => onChange({ ...state, ...patch })
  const rollKey = profile.rollKey ?? id
  const snare = weapon.gravityModel === 'Gravity snare'
  const last = state.last?.id === rollKey ? state.last : null
  const { shot } = options
  const round = weapon.futureLoad?.type
  const plasma = round === 'Plasma-coated' && !shot?.area && !shot?.suppress
  const adjusted = plasma && plasmaTarget(state.target, state.targetArmor)
  const target = shot?.area ? 10 : adjusted?.defense ?? state.target
  const loaded = remainingRounds(character, shot)
  const empty = loaded < shot?.rounds
  const suppress = shot?.suppress
  const inRange = state.distance !== '' && state.distance >= 0 && options.increment > 0 && state.distance < 2 * options.increment
  const threat = last?.threat
  const checks = options.automatic ? 0 : options.heavy ? 2 : 1
  const knockout = last?.attack?.knockout && last.hit !== false
  const confirmed = last?.confirmed || knockout || (threat && options.automatic && last.hit !== false)
  const factor = options.criticalFactor ?? 2
  const copies = 1 + (confirmed ? factor - 1 : 0) + Number(!!options.sunder)
  const baseDice = last?.skipDice ?? damage
  const formula = diceFormula(baseDice)
  const dice = formula && copies > 1 ? formula.count * copies + 'd' + formula.sides : baseDice
  const rows = [...damageRoll.rows]
  let modifier = damageRoll.modifier
  if (copies > 1 && formula && modifier != null) {
    const extra = (copies - 1) * (modifier + formula.adjustment)
    if (formula.adjustment) rows.push(['Formula modifier', formula.adjustment])
    rows.push([confirmed && options.sunder ? 'Critical and Sunder' : confirmed ? 'Critical' : 'Sunder', extra])
    modifier += extra + formula.adjustment
  }
  const street = options.melee && options.light && featCount(character, 'Streetfighting') > 0
  const spent = !!character.abilityUses?.['round:streetfighting']
  const useStreet = street && state.street === id && !spent
  const boost = options.boosts?.find(row => row.remaining && state.boost === row.name)?.name
  const boosted = last?.boost && last.hit !== false
  const strike = (spec, fastShot = false) => onRoll({ ...spec, shot, boost, ...(snare && { snareKey: rollKey }), ...(fastShot && { fastShot }), onNatural: (die, failed, total, { weapon: publish = update } = {}) => {
    const defense = spec.cleave != null ? '' : target
    const hit = !failed && unarmedHit(die, spec.modifier, defense, total)
    publish({ boost: null, cleave: null, ...(spec.cleave != null && { target: '' }), last: { id: rollKey, attack: spec,
      defense, round, skipDice: options.mode === 'Skip Shot' ? damage : undefined,
      irradiated: weapon.apocalypse?.payload === 'Irradiated debris', boost, hit, threat: !snare && !shot?.area && hit !== false && die >= options.threat, checks: 0 } })
  } })
  function confirm() {
    const roll = unarmedConfirmation(character, last.attack)
    onRoll({ ...roll, confirmation: true, cleave: false, scourge: false, label: name + ' critical confirmation', dice: '1d20', onNatural: (die, failed, total, { weapon: publish = update } = {}) => {
      const hit = !failed && unarmedHit(die, roll.modifier, last.defense ?? state.target, total)
      const passed = last.checks + 1
      publish({ last: { ...last, checks: passed, failed: hit === false,
        confirmed: passed === checks && hit === true && !last.unknown, unknown: hit == null || last.unknown } })
    } })
  }
  function deal(spec) {
    onRoll({ ...spec, strengthDamage: weapon.damageAbility === 'STR', critical: !!confirmed, copies, multiplier: options.increased ? 1.5 : undefined,
      plasma: (last?.attack ? last.round : round) === 'Plasma-coated',
      gravityModel: weapon.gravityModel,
      mutationDice: boosted ? [...(options.mutationDice ?? []), { name: 'Mutation Damage Boost', extra: '1d6' }] : options.mutationDice,
      ...(attack.mutationUse && { mutationUse: attack.mutationUse }),
      extraDice: useStreet ? '1d4' : options.extraDice, extraName: useStreet ? 'Streetfighting' : options.mode })
    update({ last: null, street: null, mode: '',
      ...(last?.attack?.knockout && { unarmed: { ...state.unarmed, choices: { ...state.unarmed?.choices, knockout: false } } }),
      cleave: last?.hit !== false && last?.attack ? { rollKey, attack: last.attack } : null })
  }
  return <>
    {shot && <small>{shot.rounds} round{shot.rounds > 1 ? 's' : ''} · {loaded == null ? 'Track ammunition manually' : loaded + ' loaded'}{empty && ' · Reload in Gear'} <DiceText>{shot.effect}</DiceText></small>}
    {weapon.designation && <small>PL 7 · {weapon.designation}</small>}
    {weapon.apocalypse?.payload && <small>{weapon.apocalypse.payload} loaded</small>}
    {round && <small>{round} · {weapon.futureLoad.designation}</small>}
    {plasma && <small>{adjusted ? 'Plasma-coated Defense ' + adjusted.defense + ' · armor +' + adjusted.armor :
      'Enter the included armor bonus with Target Defense. Use 0 for no armor.'}</small>}
    {options.mode === 'Skip Shot' && <small>Use a solid, relatively smooth surface within 10 ft of the target.
      Enter Defense without cover up to nine-tenths. −2 attack and one fewer damage die.</small>}
    {last?.round && <small>Last shot · {last.round}{last.hit == null ? '' : last.hit ? ' · Hit' : ' · Miss'}</small>}
    {last?.irradiated && last.hit !== false && <small>Low radiation exposure {last.hit ? 'to the target' : 'if the shot hits'} in addition to damage. Resolve protection and saves separately.</small>}
    {suppress ? renderAttack ? <small>Use suppression as a separate full-round action.</small> :
      <button type="button" disabled={!onRoll || empty || !inRange || pendingAttack(character) || actsAsDisabled(character) || attack.modifier == null}
        onClick={() => onRoll({ shot })}>Suppress · full round{!inRange && ' · Set distance within first two increments'}</button>
      : renderAttack ? renderAttack(options.beyond || empty ? undefined : strike) : <RollButton onRoll={options.beyond || empty ? undefined : strike} label={name + ' attack'} {...attack} modifier={pendingAttack(character) ? null : attack.modifier}>
      {showTotals ? 'Attack ' + attackTotal : 'Attack'}
    </RollButton>}
    {snare ? <GravitySnare {...{ last, onRoll, update }} /> :
    <RollButton onRoll={suppress || (shot?.area && !last?.hit) ? undefined : deal} label={name + ' damage'} dice={dice ?? null}
      {...damageRoll} modifier={last?.pinched ? null : modifier} rows={rows} minimum={1}>
      {confirmed ? 'Critical damage' : showTotals ? 'Damage ' + (last?.skipDice ?? damageTotal) : 'Damage'}
    </RollButton>}
    <NervePinch dc={options.pinchDC} last={last} onRoll={onRoll} onResolve={() => update({ last: { id: rollKey, pinched: true }, cleave: null, street: null })} />
    {!suppress && state.cleave?.rollKey === rollKey && <FollowUp character={character} attack={state.cleave.attack}
      highest={profile.highest ?? attack} onStrike={strike} ranged={options.ranged} onRoll={onRoll} />}
    {shot?.area && last && <small>{last.hit ? 'Area hit · roll damage once' : 'Area missed'}</small>}
    {options.beyond && <small>Beyond range</small>}
    {options.boosts?.map(row => <label key={row.name}>
      <input type="checkbox" aria-label={'Boost ' + name + ' damage' + (options.boosts.length > 1 ? ' with ' + row.name : '')}
        checked={boost === row.name} disabled={!row.remaining || !!pendingAttack(character)}
        onChange={event => update({ boost: event.target.checked ? row.name : null })} />
      Mutation Damage Boost · {row.name} · {row.remaining}/{row.limit} left today. Spend on the next attack, even on a miss.
    </label>)}
    {boosted && <small>Mutation Damage Boost · +<DiceText>1d6</DiceText> on hit</small>}
    {options.mutationBlock && <small>{options.mutationBlock}</small>}
    {options.injury && <small>{options.injury}</small>}
    {knockout && <small>Knockout Punch · automatic nonlethal critical on a hit</small>}
    {options.fastShot && !suppress && !shot?.area && !empty && !renderAttack && !options.beyond && <>
      <button type="button" disabled={pendingAttack(character) || !!options.fastShotBlock || attack.modifier == null}
        aria-label={'Fast Shot · ' + name} onClick={() => strike({ ...attack, label: 'Fast Shot · ' + name, dice: '1d20' }, true)}>
        Fast Shot
      </button>
      <small>{options.fastShotBlock ?? 'Extra opportunity against a provoking opponent in melee reach.'}</small>
    </>}
    {threat && <small>{confirmed ? (options.automatic || 'Confirmed') + ' · critical on hit'
      : last.failed ? 'Not confirmed' : 'Critical threat on hit'}</small>}
    {threat && !confirmed && !last.failed && last.checks < checks &&
      <button type="button" onClick={confirm}>Confirm {name}{checks > 1 ? ' ' + (last.checks + 1) + '/2' : ''}</button>}
    <details className="attack-options">
      <summary>{showTotals ? 'Roll options' : 'Weapon settings'}{!snare && ' · ' + (options.threat === 20 ? '20' : options.threat + '–20') + ' ×' + factor}</summary>
      <div>
        {options.increment > 0 && <small>Range increment · {options.increment} ft</small>}
        {!!options.substitutions.length && <label>Attack ability<select value={state.abilities?.[id] ?? 'best'}
          onChange={e => update({ abilities: { ...state.abilities, [id]: e.target.value }, last: null })}>
          <option value="best">Highest modifier</option><option value="">Standard</option>
          {options.substitutions.map(([label]) => <option key={label}>{label}</option>)}
        </select></label>}
        {!!options.modes.length && <label>Attack mode<select value={options.mode}
          onChange={e => update({ item: id, mode: e.target.value, last: null })}>
          <option value="">Standard</option>{options.modes.map(mode => <option key={mode}>{mode}</option>)}
        </select></label>}
        {shot?.burst && weapon.burstSize !== 3 && <label><input type="checkbox" checked={state.threeRound === id}
          onChange={e => update({ threeRound: e.target.checked ? id : null })} /> Weapon has a three-round burst setting</label>}
        {street && <div><label><input type="checkbox" disabled={spent} checked={!!useStreet}
          onChange={e => update({ street: e.target.checked ? id : null })} /> Streetfighting</label> {spent ? '· Used this round' : <DiceText>+1d4</DiceText>}</div>}
        {!snare && !shot?.area && !suppress && <label><input type="checkbox" checked={!!confirmed} disabled={!!(threat && options.automatic)}
          onChange={e => update({ last: { ...last, id: rollKey, confirmed: e.target.checked } })} /> Confirmed critical</label>}
        {options.increased && <small>Increased Damage · +50% of base damage</small>}
        {!snare && options.automatic && <small>{options.automatic} · automatic confirmation on hit</small>}
      </div>
    </details>
  </>
}
