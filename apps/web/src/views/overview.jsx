import React, { useState } from 'react'
import { CustomCondition, DeleteCondition } from './custom-condition.jsx'
import { conditionTargets, otherStats } from './condition-targets.js'
import { Addiction } from './addiction.jsx'
import { InjuryRecovery } from './injury-recovery.jsx'
import { RestPreview } from './rest-preview.jsx'
import { QuickSkills } from './quick-skills.jsx'
import { activeTemporaryPools, damageReduction } from '../../../../packages/rules/damage.js'
import { EditField } from '../components/edit-field.jsx'
import { RollButton } from '../components/rolls.jsx'
import { Weather } from './weather.jsx'
import { OverviewRow } from '../components/overview-row.jsx'
import { defenseTotal } from '../defense.js'
import { QuickAttacks } from './quick-attacks.jsx'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { resistIntimidation } from '../../../../packages/rules/resist-intimidation.js'
import { maximumHitPoints, saveAbilities, saveTargets, savingThrow } from '../../../../packages/rules/character-totals.js'
import { abilityRollRows, conditionActive, conditionRows, d20ConditionRows, withdrawalSuppressed } from '../../../../packages/rules/conditions.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { featCount, hasMutation, passiveStatRows, withoutPassiveDuplicates } from '../../../../packages/rules/passives.js'
import { RadiationExposure, ConvertDrain } from './feat-actions.jsx'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { startingTraits } from '../../../../packages/compendium/character-creation.js'
import { carrying, loadSpeed } from '../../../../packages/rules/carrying.js'

function SavingThrow({ character, stat, onRoll, activeArmor }) {
  const [name] = stat
  const { rows, modifier } = savingThrow(character, name, { activeArmor })
  const displayedStat = modifier !== null
    ? [name, signedModifier(modifier), rows.map(([label, amount], index) => [label, signedModifier(amount), index])]
    : stat
  const contexts = name === 'Fortitude' ? [
    ['radiation', 'Radiation'], ['poison', 'Poison'], ['disease', 'Disease'], ['airborne', 'Airborne pathogens'],
    ['electrical', 'Electrical damage'],
  ] : name === 'Reflex' ? [['exterior', 'Falling from a vehicle']] : []
  contexts.push(['fear', 'Fear'])
  const soaker = name === 'Fortitude' && featCount(character, 'Rad Soaker') > 0
  const showExposure = soaker || (name === 'Fortitude' && hasMutation(character, 'Radiation Resistance'))
  const hazards = onRoll ? contexts.flatMap(([against, label]) => {
    const save = savingThrow(character, name, { activeArmor, against })
    if (save.modifier === modifier && save.rows.length === rows.length && !(showExposure && against === 'radiation')) return []
    return [<RollButton key={against} onRoll={onRoll} label={`${name} versus ${label.toLowerCase()}`}
      {...save} targets={saveTargets(name, against)}>
      {label} {signedModifier(save.modifier)}
    </RollButton>]
  }) : []
  if (onRoll && soaker) hazards.unshift(<small key="rad-soaker">Rad Soaker · Reduce radiation exposure by one degree before saving. Mild exposure has no effect. Does not stack with Radiation Resistance from Apocalypse.</small>)
  if (onRoll && showExposure) hazards.unshift(<RadiationExposure key="degree" character={character} />)
  if (onRoll && name === 'Fortitude' && activeArmor?.avoidance) {
    const chance = activeArmor.avoidance
    hazards.unshift(<RollButton key="avoid" onRoll={onRoll} dice="1d100" targets={['roll.exposure']}
      label={`Avoid radiation or airborne pathogens ≤ ${chance}%`}>Avoid exposure ≤ {chance}%</RollButton>)
  }
  return <OverviewRow stat={displayedStat}
    actions={onRoll && <RollButton onRoll={onRoll} label={name} targets={['save.all', 'save.' + name.toLowerCase()]} modifier={modifier} rows={rows} />}
    secondaryActions={hazards.length ? hazards : null} />
}

function ResistIntimidation({ character, activeArmor, onRoll }) {
  const check = resistIntimidation(character, activeArmor)
  const label = 'Resist intimidation'
  if (check.immune) return <OverviewRow stat={[label, 'Immune to fear']} />
  const { modifier, rows } = check
  const details = rows.map(([name, value], i) => [name, signedModifier(value), i])
  return <OverviewRow stat={[label, modifier === null ? null : signedModifier(modifier), details]}
    actions={onRoll && <RollButton onRoll={onRoll} label={label} {...check} />}>
    Roll your level plus your Will modifier against fear to oppose Intimidate. Fear-immune targets cannot be intimidated.
  </OverviewRow>
}

const sumRows = rows => rows.reduce((sum, [, amount]) => sum + amount, 0)

function initiativeTotal(character, [label, value, details], activeArmor) {
  const recorded = checkModifier(value)
  if (recorded === null) return [label, value, details ?? [['Recorded initiative', value]]]

  const ability = getAbilityCheck(character, 'DEX', activeArmor)
  const baseline = details ? [...details] : []
  if (!details) {
    if (ability.base !== null) baseline.push(['Dexterity', signedModifier(ability.base)])
    if (character.feats?.some(({ name }) => name === 'Improved Initiative')) baseline.push(['Improved Initiative', '+4'])
    for (const { name } of character.specialAbilities ?? []) {
      const trait = startingTraits.find(trait => trait.name === name)
      const amount = trait?.effects
        .filter(effect => effect.op === 'add' && effect.target === 'initiative' && !effect.scope)
        .reduce((sum, effect) => sum + effect.value, 0)
      if (amount) baseline.push([name, signedModifier(amount)])
    }
  }
  const remaining = recorded - baseline.reduce((sum, [, amount]) => sum + (checkModifier(amount) ?? 0), 0)
  if (remaining || !baseline.length) baseline.push(['Other recorded initiative modifiers', signedModifier(remaining)])

  const changes = [...ability.rows.slice(1), ...d20ConditionRows(character, ['initiative.check'])]
  return [label, signedModifier(recorded + sumRows(changes)), [
    ...baseline, ...changes.map(([name, amount], index) => [name, signedModifier(amount), `initiative-${index}`]),
  ]]
}

function playTotal(character, stat, activeArmor) {
  const [label, value] = stat
  if (label === 'Defense') return defenseTotal(character, stat, activeArmor)
  if (label === 'Initiative') return initiativeTotal(character, stat, activeArmor)
  if (label === 'Max HP') {
    const { base, effective, adjustment, appliedDelta, floor } = maximumHitPoints(character)
    const direct = conditionRows(character, ['stat.max-hp'])
    const constitution = adjustment - sumRows(direct)
    if (adjustment || appliedDelta || direct.length) return [label, effective, [
      ...(stat[2] ?? [['Recorded maximum', base]]),
      ...(constitution ? [['Condition-adjusted Constitution', signedModifier(constitution)]] : []),
      ...direct.map(([source, amount]) => [source, signedModifier(amount)]),
      ...(adjustment !== appliedDelta ? [[`Minimum of ${floor} HP after adjustments`, signedModifier(appliedDelta - adjustment)]] : []),
    ]]
  }
  if (label !== 'Speed') return stat
  const details = []
  let speed = Number(/^([0-9]+) ft$/.exec(value)?.[1])
  if (!Number.isSafeInteger(speed)) return stat
  const load = carrying(character, activeArmor)
  const limited = load.overloaded && load.weight > 2 * load.thresholds[2] ? 0 : loadSpeed(speed, load.level)
  if (Number.isFinite(activeArmor?.speedFeet) && activeArmor.speedFeet < speed) {
    speed = activeArmor.speedFeet
    details.push([`Speed in ${activeArmor.name}`, `${speed} ft`])
  }
  const effects = conditionRows(character, ['movement.speed'])
  speed += sumRows(effects)
  details.push(...effects.map(([source, amount], index) => [source, `${signedModifier(amount)} ft`, index]))
  if (load.level && speed > limited) {
    speed = limited
    details.push([load.overloaded ? 'Overloaded · stagger only' : 'Encumbrance', speed + ' ft'])
  }
  return details.length ? [label, `${Math.max(0, speed)} ft`, [['Base speed', value], ...details]] : stat
}

function Conditions({ character, equipment, onSave, onDismiss, onEvent }) {
  const [message, setMessage] = useState('')
  const pools = activeTemporaryPools(character)
  const suppressed = withdrawalSuppressed(character)
  const all = character.conditions ?? []
  const saved = all.filter(row => row.kind === 'custom')
  const conditions = all.filter(row => row.kind !== 'custom' && row.kind !== 'ability')
  const targets = onSave ? conditionTargets(character, equipment) : []
  const labels = new Map(targets.map(({ target, label }) => [target, label]))

  function saveDraft(draft, id) {
    const effects = draft.effects.map(effect => ({ ...effect, label: labels.get(effect.target)
      ?? saved.find(row => row.id === id)?.effects.find(row => row.target === effect.target)?.label }))
    const result = onSave({ ...draft, effects }, id)
    if (result.ok) setMessage(result.message || draft.name + (id ? ' updated.' : ' saved.'))
    return result
  }

  return <section className="panel conditions" aria-labelledby="conditions-heading">
    <div className="conditions-heading">
      <h3 id="conditions-heading">Conditions</h3>
      {onSave && <CustomCondition targets={targets} onSave={draft => saveDraft(draft)} />}
    </div>
    {onSave && (featCount(character, 'Ultra Immune System') > 0 || hasMutation(character, 'Ultra Immune System')) &&
      <ConvertDrain character={character} onSave={saveDraft} />}
    {conditions.some(condition => condition.durationMinutes != null || condition.durationText) &&
      <p>Resolve each dose when its in-game duration ends. Doses appear in the order taken.</p>}
    {message && <p role="status">{message}</p>}
    {saved.length > 0 && <>
      <h4>Saved conditions · {saved.filter(conditionActive).length} of {saved.length} on</h4>
      <ul className="condition-list" aria-label="Saved conditions">
        {saved.map(condition => {
          const { id, name, description, effects } = condition
          const active = conditionActive(condition)
          const copies = saved.filter(row => row.name === name)
          const suffix = copies.length > 1 ? ' (' + (copies.indexOf(condition) + 1) + ' of ' + copies.length + ')' : ''
          const unavailable = effects.filter(effect => !labels.has(effect.target)).map(effect => ({
            group: 'Unavailable', target: effect.target, label: effect.label ?? effect.target,
          }))
          return <li className="condition-chip saved-condition" key={id}>
            <div><strong>{name}</strong>{suffix}
              {description && <p>{description}</p>}
              {effects.length > 0 && <ul className="condition-effects">
                {effects.map(({ target, value, label }) => <li key={target}>
                  {labels.get(target) ?? (label ?? target) + ' (unavailable)'} <strong>{signedModifier(value)}</strong>
                </li>)}
              </ul>}
            </div>
            <div className="condition-actions">
              {onSave && <>
                <button type="button" className="condition-toggle" role="switch" aria-checked={active}
                  aria-label={'Toggle ' + name + suffix} onClick={() => {
                    const result = onSave({ active: !active }, id)
                    setMessage(result.message || '')
                  }}>{active ? 'On' : 'Off'}</button>
                <CustomCondition condition={condition} suffix={suffix} targets={[...targets, ...unavailable]}
                  onSave={draft => saveDraft(draft, id)} />
              </>}
              {onDismiss && <DeleteCondition name={name + suffix} onDelete={() => {
                const result = onDismiss(id)
                setMessage(result?.message || name + ' deleted.')
              }} />}
            </div>
          </li>
        })}
      </ul>
      {conditions.length > 0 && <h4>Other conditions</h4>}
    </>}
    {conditions.length ? <ul className="condition-list">
      {conditions.map(condition => {
        const { id, name, description, durationMinutes, durationText, kind, crash, temporaryHp, loss, save } = condition
        const copies = conditions.filter(c => c.name === name && c.kind === kind)
        const suffix = copies.length > 1 ? ' (' + (copies.indexOf(condition) + 1) + ' of ' + copies.length + ')' : ''
        const ongoing = kind === 'withdrawal' && !durationMinutes && !durationText &&
          conditions.some(c => c.kind === 'addiction' && c.sourceId === condition.sourceId)
        const action = loss ? 'Resolve delayed loss' : save ? 'End and roll save' : crash ? 'End dose' : 'Dismiss'
        const duration = durationText ?? (durationMinutes == null ? null : `${durationMinutes} min`)
        const showDuration = duration && !description?.toLowerCase().includes(duration.toLowerCase())
        return <li className="condition-chip" key={id}>
          <div><strong>{name}</strong>{suffix}{kind === 'withdrawal' && suppressed && <span> · Suppressed</span>}
            {description && <p>{description}</p>}
            {showDuration && <small>Duration {duration}</small>}
            {temporaryHp != null && <p>{temporaryHp} temporary HP remaining.{!pools.includes(condition) && ' Overlaps a stronger or equal dose.'}</p>}
            {['addiction', 'recovery'].includes(kind) && <Addiction condition={condition} onEvent={onEvent} />}
            {crash && <p>When this ends, remove its remaining temporary HP and start the crash. {crash.description}</p>}
          </div>
          {onDismiss && !ongoing && !['addiction', 'recovery', 'radiation', 'failed-miracle'].includes(kind) && <button type="button"
            onClick={() => setMessage(onDismiss(id)?.message || '')}
            aria-label={(crash ? `End dose of ${name}` : action + ' ' + name) + suffix}>
            {action}
          </button>}
        </li>
      })}
    </ul> : !saved.length && <p>No active conditions.</p>}
  </section>
}

export function Overview({ combatChoices, onCombatChange, situationalAbilities, character, onNavigate, onEdit, onPreviewSearch, onRoll, activeArmor, equipment,
  latestRoll, onResolveRoll, onRecovery,
  favoriteSkills, onToggleFavorite, onSaveCondition, onDismissCondition, onAddictionEvent, onUpdateTemporaryHp }) {
  const physicalReduction = damageReduction(character, activeArmor, true)
  const saves = character.saves.filter(([name]) => Object.hasOwn(saveAbilities, name))
  const otherTotals = character.saves.filter(([name]) => !Object.hasOwn(saveAbilities, name))

  function adjustedTotal(stat) {
    const [label, recorded] = stat
    const base = checkModifier(recorded)
    const rows = withoutPassiveDuplicates(conditionRows(character, [otherStats[label]]), passiveStatRows(character, label))
    if (!rows.length || base === null) return stat
    return [label, signedModifier(base + sumRows(rows)), [['Recorded ' + label, recorded],
      ...rows.map(([source, amount]) => [source, signedModifier(amount)])]]
  }

  return (
    <div className="overview-grid">
      <section className="panel" aria-labelledby="section-heading">
        <h2 id="section-heading" tabIndex={-1}>Overview</h2>
        <h3>Play stats</h3>
        <div className="overview-rows">
          <OverviewRow stat={['Current HP', character.hp]}>
            <EditField field="hp" label="Current HP" value={character.hp} type="number" required onEdit={onEdit} />
          </OverviewRow>
          <RestPreview character={character} />
          <InjuryRecovery key={character.id} {...{ character, activeArmor, onRoll, latestRoll, onResolveRoll, onRecovery }} />
          {carrying(character, activeArmor).overloaded && <p role="status">Over capacity. Store or drop gear before attacking.</p>}
          {activeTemporaryPools(character).map(condition =>
            <OverviewRow key={condition.id} stat={[`Temporary HP (${condition.name})`, condition.temporaryHp]}>
              <p>Deduct damage here first. Apply any excess to Current HP.</p>
              <EditField field={`temp-hp-${condition.id}`} label="Remaining temporary HP" value={condition.temporaryHp}
                type="number" required onEdit={(_, value) => onUpdateTemporaryHp(condition.id, value)} />
            </OverviewRow>)}
          {character.play.map(stat => {
            const current = playTotal(character, stat, activeArmor)
            return <React.Fragment key={stat[0]}>
              <OverviewRow stat={current} actions={onRoll && stat[0] === 'Initiative' &&
                <RollButton onRoll={onRoll} label="Initiative" targets={['initiative.check']} modifier={checkModifier(current[1])} rows={current[2]} />} />
              {stat[0] === 'Defense' && physicalReduction > 0 &&
                <p className="damage-reduction">Damage reduction · Physical weapons {physicalReduction} · Internal {damageReduction(character, activeArmor, false)}</p>}
            </React.Fragment>
          })}
          <OverviewRow stat={['Action Points', character.actionPoints]}>
            <EditField field="actionPoints" label="Action Points" value={character.actionPoints}
              type="number" required onEdit={onEdit} />
          </OverviewRow>
        </div>
      </section>
      <aside key={`overview-tools-${character.id}`} className="overview-tools" aria-label="Rolls and situational abilities">
        <section className="panel quick-rolls" aria-labelledby="quick-rolls-heading">
          <h2 id="quick-rolls-heading">Quick Rolls</h2>
          <QuickAttacks combatChoices={combatChoices} onCombatChange={onCombatChange} character={character} equipment={equipment} onRoll={onRoll} onNavigate={onNavigate} />
          <QuickSkills character={{ ...character, combatChoices }} activeArmor={activeArmor} onRoll={onRoll}
            favoriteSkills={favoriteSkills} onToggleFavorite={onToggleFavorite} onSearch={onPreviewSearch} />
        </section>
        {situationalAbilities}
      </aside>
      <section className="panel overview-checks" aria-labelledby="abilities-heading">
        <h3 id="abilities-heading">Abilities</h3>
        <div className="overview-rows">
          {character.abilities.map(({ key, name, score, mod }) => {
            const temporary = character.temporary?.[key]
            const { modifier, rows, effectiveScore } = getAbilityCheck(character, key, activeArmor)
            const effects = abilityRollRows(character, key)
            const total = modifier === null ? null : modifier + sumRows(effects)
            const summary = `${effectiveScore ?? score} (${modifier == null ? mod : signedModifier(modifier)})`
            const details = [['Base score', score], ...(temporary == null ? [] : [['Temporary score', temporary]]),
              ...[...rows, ...effects].map(([label, value], index) => [
              label, signedModifier(value), index,
            ])]
            return (
              <OverviewRow key={key} stat={[`${name} (${key})`, summary, details]}
                actions={onRoll && <RollButton onRoll={onRoll} label={name} targets={['ability.check', 'ability.' + key + '.check']} modifier={total} rows={[...rows, ...effects]}>
                  {total !== modifier ? `Roll ${signedModifier(total)}` : 'Roll'}
                </RollButton>}>
                <EditField field={`temporary-${key}`} label={`Temporary ${name} score`}
                  value={temporary} type="number" onEdit={onEdit} />
              </OverviewRow>
            )
          })}
        </div>
        <h3>Saving throws</h3>
        <div className="overview-rows">{saves.map(stat => (
          <SavingThrow key={stat[0]} character={{ ...character, combatChoices }} stat={stat} onRoll={onRoll} activeArmor={activeArmor} />
        ))}</div>
        {onRoll && <Weather key={character.id} character={{ ...character, combatChoices }} activeArmor={activeArmor} onRoll={onRoll} />}
        <h3>Level checks</h3>
        <div className="overview-rows">
          <ResistIntimidation character={character} activeArmor={activeArmor} onRoll={onRoll} />
        </div>
        {otherTotals.length > 0 && <>
          <h3>Other totals</h3>
          <div className="overview-rows">{otherTotals.map(stat => <OverviewRow key={stat[0]} stat={adjustedTotal(stat)} />)}</div>
        </>}
      </section>
      <Conditions key={character.id} character={character} equipment={equipment} onSave={onSaveCondition} onDismiss={onDismissCondition} onEvent={onAddictionEvent} />
    </div>
  )
}
