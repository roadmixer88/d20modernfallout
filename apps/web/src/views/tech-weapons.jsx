import { DiceText } from '../components/inline-roll.jsx'
import React, { useState } from 'react'
import { hasProficiency } from '../../../../packages/rules/passives.js'
import { techWeapons, techPlan, techDamage } from '../../../../packages/rules/tech-weapons.js'

export function TechWeapons({ character, recordRoll }) {
  const [draft, set] = useState({ model: 'battery' })
  const [result, report] = useState(null)
  const { model, designation, approved } = draft
  const plan = techPlan(character, draft)
  function update({ target }) {
    const { name, value, checked, type } = target
    const next = name === 'model' ? {} : { ...draft }
    if (name === 'designation') next.approved = false
    if (name === 'hit' || name === 'critical') next.save = ''
    next[name] = type === 'checkbox' ? checked : value
    set(next)
  }
  function input(name, label, type = 'number') {
    return <label>{label}<input name={name} type={type} value={draft[name] ?? ''} onChange={update} /></label>
  }
  function check(name, label) {
    return <label><input name={name} type="checkbox" checked={!!draft[name]} onChange={update} /> {label}</label>
  }
  function roll() {
    const total = recordRoll({ label: techWeapons[model] + ' · ' + designation.trim(), dice: plan.dice })
    if (total != null) report(techDamage(model, total))
  }
  return <details className="tech-weapons">
    <summary><span>PL 7 weapon effects and battery</span></summary>
    <div className="gear-form">
      <p>Temporary calculations only. Record acquisition, actions, ammunition and target effects separately. Future Tech pp. 19–22.</p>
      <fieldset disabled={!!result}>
        <legend>Approved equipment</legend>
        <label>Weapon or gadget<select name="model" value={model} onChange={update}>
          {Object.entries(techWeapons).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        {input('designation', 'Prototype designation', 'text')}
        {check('approved', 'GM approved this named prototype')}
        {approved && designation?.trim() && <>
          {model === 'battery' ? <>
            {check('pack', 'PL 7 weapon uses power packs')}
            {input('capacity', 'Base clip capacity (×6)')}
            {input('purchase', 'Base weapon purchase DC (+4)')}
            {plan ? <p role="status">Capacity {plan.capacity} · Purchase DC {plan.purchase}</p>
              : <small>Confirm compatibility and enter whole numbers with a positive capacity.</small>}
          </> : check('hit', model === 'cestus' ? 'Confirmed unarmed hit with the gauntlet' : 'Confirmed hit')}
          {model === 'cestus' && <p>Requires Brawl or Combat Martial Arts. Apply lethal unarmed damage plus <DiceText>2d4</DiceText>.
            Track each gauntlet separately (3 lb, DC 14 each).</p>}
          {model === 'render' && <p>Resolve <DiceText>2d10</DiceText> slashing separately. Reflex negates only the extra <DiceText>1d4</DiceText> Constitution damage.</p>}
          {model === 'antitank' && <>
            <p>Exotic Firearms Proficiency (rocket launchers) · {hasProficiency(character, 'Exotic Firearms Proficiency (rocket launchers)') ||
              hasProficiency(character, 'Exotic Firearms Proficiency (rocket-launchers)') ? 'Recorded' : 'Check the −4 nonproficiency penalty (Core p. 83)'}.
              Discard after firing even on a miss.
              At least 20 ft required to arm. GM confirms the 10 ft burst.</p>
            {check('extended', 'Extended before firing (move action)')}
            {input('distance', 'Distance to impact (ft)')}
            {check('object', 'Directly struck a vehicle, building or object')}
            {draft.object && input('hardness', 'Original hardness')}
            {plan?.armed === false && <p role="status">Unarmed warhead · no explosion.</p>}
            {plan?.hardness != null && <p role="status">Effective hardness {plan.hardness} for the directly struck object only.</p>}
          </>}
          {model === 'grav' && <>
            <p>Track one attached glob. A critical hit also attaches it to a surface. Strength DC 17 removes it.</p>
            {input('rounds', 'Whole rounds since hit (0 on impact)')}
            {check('critical', 'Confirmed critical hit')}
          </>}
          {draft.hit && (model === 'render' || draft.critical) && <label>Target Reflex DC 15
            <select name="save" value={draft.save ?? ''} onChange={update}>
              <option value="">Choose result</option>
              <option value="passed">Succeeded</option>
              <option value="failed">Failed</option>
            </select>
          </label>}
          {plan?.weight && <p role="status">Attached weight {plan.weight} lb.
            {plan.immobilized === true && ' Immobilized · −2 attacks and −4 Dexterity.'}
            {plan.immobilized === false && ' Still attached · half movement.'}</p>}
          {plan?.constitution === 0 && <p role="status">No Constitution damage.</p>}
          {plan?.dice && <button type="button" disabled={!recordRoll} onClick={roll}>Roll {plan.dice}</button>}
        </>}
      </fieldset>
      {result && <p role="status">{model === 'cestus' ? '+' + result.total + ' lethal bludgeoning damage'
        : model === 'render' ? result.total + ' Constitution damage'
          : result.total + ' burst damage · Reflex DC 18 for half (' + result.half + ')'}</p>}
      <button type="button" onClick={() => { set({ model }); report(null) }}>Clear calculation</button>
    </div>
  </details>
}
