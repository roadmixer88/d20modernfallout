import React, { useState } from 'react'
import { pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { useCatalog } from '../catalog.js'
import { Disclosure } from '../components/disclosure.jsx'
import { ReloadTime } from './reload-time.jsx'
import { RollButton } from '../components/rolls.jsx'
import { Breakdown, Total } from '../components/totals.jsx'
import { startingSpecies } from '../../../../packages/compendium/character-creation.js'
import { checkModifier } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { equipmentLoadout } from '../equipment.js'
import { Cover } from './cover.jsx'
import { ActionReference } from './action-reference.jsx'
import { Grapple } from './grapple.jsx'
import { ObjectDamage } from './object-damage.jsx'
import { Disarm } from './disarm.jsx'
import { Maneuvers } from './maneuvers.jsx'
import { Movement } from './movement.jsx'
import { InitiativeOrder } from './initiative-order.jsx'
import { AttackOptions } from './attack-options.jsx'
import { KnockoutBlow } from './knockout-blow.jsx'
import { AidAnother } from './aid-another.jsx'
import { SizeReview } from './size-review.jsx'
import { CoupDeGrace } from './coup-de-grace.jsx'
import { Senses } from './senses.jsx'
import { BurstEffect } from './burst-effect.jsx'
import { ThrownExplosive } from './thrown-explosive.jsx'
import { attackCheck, namedAttacks, sourceLabel, Strike, weaponProfile, weaponRolls } from './attack-profiles.jsx'
import { Damage } from './damage.jsx'
import { combatActionBlock } from '../../../../packages/rules/total-defense.js'

function liveCombatStat(stat, attack) {
  return attack.modifier !== checkModifier(stat[1])
    ? [stat[0], signedModifier(attack.modifier), attack.rows.map(([label, value], index) => [label, signedModifier(checkModifier(value)), index])]
    : stat
}

function ActiveArmor({ activeArmor, profile }) {
  const { id, legacyId, name, equipmentBonus, proficient, armorPenalty, attackPenalty,
    maxDexBonus, speedFeet, weightLb, dr, source } = activeArmor
  const activeRows = [
    ['Equipment bonus', equipmentBonus == null ? null : signedModifier(equipmentBonus)],
    ['Proficient', proficient ? 'Yes' : 'No'],
    ['Armor penalty', armorPenalty == null ? null : signedModifier(armorPenalty)],
    ['Max Dex', maxDexBonus],
    ['Speed', speedFeet == null ? null : `${speedFeet} ft`],
  ]
  if (attackPenalty) activeRows.push(['Attack penalty', signedModifier(attackPenalty)])
  if (activeArmor.fitting) activeRows.push(['Armor fit', activeArmor.fitting.type === 'resized' ? 'Resized' : 'Purpose-built'])
  if (activeArmor.fitting?.stripped) {
    activeRows.push(['Strength bonus', 'None'], ['Environmental protection', 'None'])
  }
  if (activeArmor.matchingHelmet) activeRows.push(['Matching helmet', `+${activeArmor.helmetBonus ?? 5} Fortitude against radiation and airborne pathogens`])
  if (activeArmor.avoidance) activeRows.push(['Exposure avoidance', activeArmor.avoidance + '% against radiation and airborne pathogens'])
  if (activeArmor.electricalBonus) activeRows.push(['Electrical damage', '+' + activeArmor.electricalBonus + ' Fortitude'])
  if (dr != null) activeRows.push(['Damage reduction', dr])
  if (weightLb != null) activeRows.push(['Weight', `${weightLb} lb`])
  const overridden = new Set(activeRows.map(([label]) => label))
  const details = (profile?.details ?? []).filter(([label]) => !overridden.has(label) &&
    !(activeArmor.fitting?.stripped && /strength|environment|radiation|pathogen|special properties/i.test(label)))
  const type = activeArmor.type ?? activeArmor.category
  if (type && !details.some(([label]) => label === 'Type')) details.unshift(['Type', type])
  return <Disclosure id={`equipment-${legacyId ?? `inventory-${id}`}`} label={name}
    summary={equipmentBonus == null ? 'Equipped' : `${signedModifier(equipmentBonus)} equipment bonus`}>
    <Breakdown rows={[...activeRows, ...details]} source={sourceLabel(source)} />
  </Disclosure>
}

export function Combat({ onNavigate, recordRoll, situationalAbilities, character, roster, history, onRoll: sheetRoll, loadCatalog, equipment, onDamageChange,
  latestRoll, onSaveTiming, onDelayDamage, onResolveRoll, combatChoices, onCombatChange }) {
  const savedCharacter = character
  const block = combatActionBlock(character)
  const onRoll = block ? undefined : sheetRoll
  const [local, setLocal] = useState({})
  character = { ...character, combatChoices: onCombatChange ? combatChoices : local }
  onCombatChange ??= setLocal
  const species = startingSpecies.find(species => species.name === character.species)
  const fallbackCatalog = useCatalog(equipment ? undefined : loadCatalog)
  const { weapons, armor, activeArmor, catalog = fallbackCatalog } = equipment ?? equipmentLoadout(character, fallbackCatalog.items)
  const attacks = namedAttacks(character, species, weapons)
  const profiles = attacks.map(weapon => weaponProfile(character, species, activeArmor, weapon))
  const armorProfile = character.armor?.find(({ id }) => id === activeArmor?.legacyId)
    ?? armor.find(({ item }) => item.id === activeArmor?.id)?.profile
  return (
    <section className="panel combat-panel" aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>Combat</h2>
      {sheetRoll && <InitiativeOrder save={onSaveTiming} resolveRoll={onResolveRoll} character={savedCharacter} roster={roster} activeArmor={activeArmor} onRoll={sheetRoll} />}
      {situationalAbilities ?? (block && <p className="combat-restriction" role="status">{block}</p>)}
      {onRoll && <AttackOptions {...{ character, onCombatChange, attacks, species }} />}
      <h3 id="attacks" tabIndex={-1}>Attacks and weapons</h3>
      {profiles.length ? profiles.map(profile => (
        <Disclosure key={profile.weapon.inventoryId ?? profile.weapon.id} id={`equipment-${profile.weapon.id}`} label={profile.weapon.name}
          {...weaponRolls(profile, character, onRoll, onCombatChange)}>
          <ReloadTime character={character} weapon={profile.weapon} />
          <Breakdown rows={profile.weapon.details ?? []} source={profile.weapon.source} />
        </Disclosure>
      )) : <p>No attacks equipped. {onNavigate && catalog.status !== 'loading' &&
        <button type="button" className="text-button" onClick={() => onNavigate('gear')}>Equip in Gear</button>}</p>}
      {loadCatalog && catalog.status === 'loading' && <p role="status">Loading inventory equipment…</p>}
      {loadCatalog && catalog.status === 'error' && (
        <p>Inventory equipment unavailable. <button type="button" onClick={catalog.retry}>Retry catalog</button></p>
      )}
      <div className="stats">{character.combat.map(stat => {
        const [type, recorded] = stat
        const attack = attackCheck(character, species, activeArmor, type, recorded)
        const actions = onRoll && !pendingAttack(character) && <RollButton onRoll={onRoll} label={`${type} attack`} {...attack} />
        return <Total key={type} stat={liveCombatStat(stat, attack)} actions={actions} />
      })}</div>
      <Strike {...{ character, species, activeArmor, onRoll, onCombatChange, profiles }} />
      <h3 id="armor" tabIndex={-1}>Armor and protective items</h3>
      {activeArmor ? <ActiveArmor activeArmor={activeArmor} profile={armorProfile} /> : <p>No armor equipped.</p>}
      {onDamageChange && <Damage history={history} onDelayDamage={onDelayDamage} latestRoll={latestRoll} onResolveRoll={onResolveRoll} onRoll={sheetRoll} character={savedCharacter} activeArmor={activeArmor} onDamageChange={onDamageChange} />}
      {sheetRoll && <details className="special-attacks" key={character.id}>
        <summary>Special attacks</summary>
        <KnockoutBlow {...{ character, species, activeArmor, profiles, onRoll, onCombatChange, history }} />
        <AidAnother {...{ character, roster, species, activeArmor, onRoll, onCombatChange, history, latestRoll, onResolveRoll }} />
        <CoupDeGrace character={character} />
        <Grapple key={character.id} character={character} species={species} />
        <ObjectDamage />
        <Disarm character={character} species={species} />
        <Maneuvers {...{ character, species }} />
        <BurstEffect {...{ character, activeArmor, recordRoll }} />
        <ThrownExplosive {...{ character, species, activeArmor, onRoll, onCombatChange, history, latestRoll }} />
      </details>}
      <details className="combat-reference">
        <summary>Movement and reference</summary>
        <ActionReference />
        <SizeReview character={character} species={species} />
        <Senses character={character} />
        <Movement key={'movement-' + character.id} character={character} activeArmor={activeArmor} />
        {recordRoll && <Cover key={'cover-' + character.id} character={character} recordRoll={recordRoll} />}
      </details>
    </section>
  )
}
