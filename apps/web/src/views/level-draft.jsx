import { DiceText } from '../components/inline-roll.jsx'
import { GenderOptions } from '../components/gender-options.jsx'
import React, { useRef, useState } from 'react'
import { levelUp } from '../../../../packages/rules/level-up.js'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import { Breakdown } from '../components/totals.jsx'
import { LevelTraining } from './level-training.jsx'
import { languageTraining } from '../../../../packages/rules/languages.js'
import { LanguagePicker } from '../pages/language-picker.jsx'

function Award({ slot, pick = {}, update }) {
  const { title, selected, options, specialization, choices, count = 1 } = slot
  const values = pick.option?.split(', ') ?? []
  function specialize(index, value) {
    const next = Array.from({ length: count }, (_, i) => i === index ? value : values[i] ?? '')
    update({ id: pick.id, option: next.join(', ') })
  }
  const followUp = (specialization || selected?.status === 'conditional') && <>
    {selected && specialization && <div className="level-fields">
      {Array.from({ length: count }, (_, i) => <label key={i}>{specialization}{count > 1 && ' ' + (i + 1)}
        {specialization === 'Gender' && <GenderOptions id="award-genders" benefit />}
        {choices ? <select value={values[i] ?? ''} onChange={e => specialize(i, e.target.value)}>
          <option value="">Choose…</option>
          {choices.map(value => <option key={value}>{value}</option>)}
        </select> : <input list={specialization === 'Gender' ? 'award-genders' : undefined} value={pick.option ?? ''} onChange={e => update({ id: pick.id, option: e.target.value })} />}
      </label>)}
    </div>}
    {selected?.status === 'conditional' && <label className="level-verify">
      <input type="checkbox" checked={!!pick.confirmed} onChange={e => update({ ...pick, confirmed: e.target.checked })} />
      <span>GM confirmed eligibility for {selected.name}. {selected.reason}</span>
    </label>}
  </>
  return <div>
    <details className="level-award">
      <summary><span>{title}</span><strong>{selected?.name ?? 'Choose one'}</strong></summary>
      <CharacterOptions embedded title={title} options={options} selectedId={pick.id}
        renderFollowUp={() => followUp} onSelect={({ id }) => update({ id })} />
    </details>
  </div>
}

const inputNumber = event => event.target.value === '' ? null : Number(event.target.value)

function FeatureChoices({ grants, values = {}, set, onRoll }) {
  return <>
    {grants.features.map(({ id, name, option, details }) => <details key={id}>
      <summary><span>{name}</span><strong>{option || 'Class feature'}</strong></summary>
      <div className="disclosure-body"><Breakdown rows={details ?? []} /></div>
    </details>)}
    {grants.choices.map(({ key, label, options, count = 1 }) => {
      const multiple = count > 1
      const selected = multiple ? (values[key] ?? []) : [values[key]]
      function change(index, value) {
        const next = Array.from({ length: count }, (_, i) => i === index ? value : selected[i] ?? '')
        set({ ...values, [key]: multiple ? next : value })
      }
      return <div key={key} className="level-fields">
        {Array.from({ length: count }, (_, index) => <label key={index}>{label}{multiple && ' ' + (index + 1)}
          {options ? <select value={selected[index] ?? ''} onChange={e => change(index, e.target.value)}>
            <option value="">Choose…</option>
            {options.map(value => <option key={value} disabled={selected.includes(value) && selected[index] !== value}>{value}</option>)}
          </select> : <input type="text" value={selected[index] ?? ''} onChange={e => change(index, e.target.value)} />}
        </label>)}
        {onRoll && key === 'intelligenceRoll' && <button type="button"
          onClick={() => change(0, String(onRoll({ label: 'Intelligence Boost', dice: '1d4' })))}>Roll 1d4</button>}
      </div>
    })}
  </>
}

export function LevelDraft({ character, catalog, state, option, increase, facts, result, save, onRoll }) {
  const [fields, setFields] = useState({})
  const [review, setReview] = useState(false)
  const trigger = useRef(null)
  const draft = { ...fields, increase, facts, classId: option.hero.id }
  const update = changes => setFields(previous => ({ ...previous, ...changes }))
  const { errors, character: updated, hpGain, budget, student, training, slots, wealth, wealthGain, grants, exchange }
    = levelUp(character, catalog, draft)
  const level = state.next.level
  const hitDie = result.hp?.hitDie
  const purchases = training.rows.filter(row => row.points > 0)
  const languageRows = training.rows.filter(row => row.language)
  const award = slot => <Award key={slot.key} slot={slot} pick={fields[slot.key]}
    update={pick => update({ [slot.key]: pick })} />
  return <section className="level-draft" aria-label="Level choices">
    <h3 id="level-choices" tabIndex={-1}>Level {level} choices · {option.hero.name} {option.levels}</h3>
    <FeatureChoices grants={grants} values={fields.features} set={features => update({ features })} onRoll={onRoll} />
    {slots.filter(slot => !['general', 'traitFeat'].includes(slot.key)).map(award)}
    <div className="level-fields">
      <label>Hit Die result
        <input type="number" min="1" max={hitDie?.split('d')[1]} value={fields.hpRoll ?? ''}
          onChange={e => update({ hpRoll: inputNumber(e) })} />
      </label>
      {onRoll && hitDie && <button type="button" onClick={() => update({
        hpRoll: onRoll({ label: 'Level ' + level + ' Hit Die', dice: hitDie }),
      })}>Roll {hitDie}</button>}
      {result.hp?.dieMultiplier && <small>Brutish Hulk doubles the die result before adding Constitution.</small>}
      {hpGain != null && <strong>+{hpGain} HP</strong>}
    </div>
    <h4>Skill training</h4>
    {result.skillRates && <label>Skill point rate for this level
      <select value={fields.skillRate ?? ''} onChange={e => update({ skillRate: e.target.value })}>
        <option value="">Choose a rate for the missing species</option>
        <option value="human">Human</option><option value="other">Nonhuman</option>
      </select>
    </label>}
    {budget != null ? <LevelTraining character={student} state={state} option={option}
      budget={budget} purchases={draft.purchases ?? {}} onChange={purchases => update({ purchases })} />
      : <p>Skill point budget unavailable. Check species and class information.</p>}
    {budget != null && languageRows.length > 0 && <LanguagePicker known={training.knownLanguages}
      rows={languageRows} selections={fields.languages ?? []} remaining={training.remaining}
      onApply={languages => {
        const { purchases } = languageTraining(languageRows, languages, training.knownLanguages)
        update({ languages, purchases: { ...fields.purchases, ...Object.fromEntries(purchases.map(row => [row.id, row.points])) } })
      }} />}
    {slots.filter(slot => slot.key === 'general').map(award)}
    {exchange && <fieldset>
      <legend>Mutate</legend>
      <FeatureChoices grants={{ features: [], choices: exchange.choices }} values={fields.exchange}
        set={values => update({ exchange: { ...values, confirmed: false, complication: false }, traitFeat: undefined })} />
      {exchange.benefit && <p><DiceText>{exchange.benefit}</DiceText></p>}
      {slots.filter(slot => slot.key === 'traitFeat').map(award)}
      {exchange.complication && <label className="level-verify">
        <input type="checkbox" checked={!!fields.exchange?.complication}
          onChange={e => update({ exchange: { ...fields.exchange, complication: e.target.checked } })} />
        The GM and I agreed on a future complication.
      </label>}
      {exchange.verify && <label className="level-verify">
        <input type="checkbox" checked={!!fields.exchange?.confirmed}
          onChange={e => update({ exchange: { ...fields.exchange, confirmed: e.target.checked } })} />
        The GM confirmed that I still meet all remaining prerequisites.
      </label>}
    </fieldset>}
    {wealth != null && <>
      <div className="level-fields">
        <label>Profession check total
          <input type="number" value={fields.profession ?? ''} onChange={e => update({ profession: inputNumber(e) })} />
        </label>
        <span>DC {wealth}{wealthGain != null && ' · +' + wealthGain + ' Wealth'}</span>
      </div>
      <p className="source">Enter the roll with modifiers. New Profession ranks count toward the Wealth increase. Core PDF p. 71.</p>
    </>}
    <label>Allegiances after advancement
      <textarea rows={3} value={fields.allegiance ?? character.allegiances?.join('\n') ?? ''}
        onChange={event => update({ allegiance: event.target.value })} />
      <small>List up to three, one per line in priority order. You can make one new pledge per level with INT and WIS of at least 3.</small>
    </label>
    <div className="level-actions">
      <div aria-live="polite">{errors.length ? <>
        <strong>Before review</strong>
        <ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>
      </> : <strong>Ready to review</strong>}</div>
      <button ref={trigger} type="button" aria-haspopup="dialog" className="creation-primary"
        disabled={!updated} onClick={() => setReview(true)}>Review level {level}</button>
    </div>
    {review && updated && <OptionDialog title={'Review level ' + level} onFinish={apply => {
      setReview(false)
      if (apply) save(updated, character.name + ' reached level ' + level + '.')
      else trigger.current.focus()
    }}>
      {apply => <div className="level-review">
        <h4>{character.name} · {option.hero.name} {option.levels}</h4>
        <Breakdown rows={[
          ['Character level', character.level + ' → ' + level],
          ['Experience', updated.xp.toLocaleString('en-US') + ' XP'],
          ...(increase ? [['Ability', increase + ' +1']] : []),
          ['Hit points', character.hp + ' → ' + updated.hp],
          ['Action points', character.actionPoints + ' → ' + updated.actionPoints],
          ...(fields.allegiance !== undefined ? [['Allegiances', updated.allegiances.join(' → ') || 'None']] : []),
          ...slots.map(slot => [slot.title, [slot.selected?.name, fields[slot.key]?.option].filter(Boolean).join(' · ')]),
          ...(exchange ? [['Trait', exchange.from + ' → ' + exchange.to],
            ...(exchange.to === 'Tech Wizard' ? [['Skill', exchange.replacement.option]] : []),
            ...[exchange.lost, exchange.traded].filter(Boolean).map(f => ['Remove feat', f.name]),
            ...exchange.grants.map(f => ['Granted feat', f.name])] : []),
          ...grants.features.map(f => ['Class feature', [f.name, f.option].filter(Boolean).join(' · ')]),
          ...grants.feats.map(f => ['Granted feat', [f.name, f.option].filter(Boolean).join(' · ')]),
          ...grants.talents.map(t => ['Granted talent', t.name]),
          ...(updated.mutationPoints != null ? [['Mutation points remaining', updated.mutationPoints]] : []),
          ...grants.languages.map(f => ['Language', f.name]),
          ...grants.languagePurchases,
          ...(grants.nativeLiteracy ? [['Native literacy', 'Deathclaw']] : []),
          ...(grants.intelligenceGain ? [['Intelligence Boost', '+' + grants.intelligenceGain]] : []),
          ...purchases.map(row => [row.name, row.before + ' → ' + row.ranks + ' ranks']),
          ...(wealth != null ? [['Wealth', updated.saves.find(([key]) => key === 'Wealth')[1]]] : []),
        ]} />
        <p>Check any situational effects with the GM. Applying this level updates the sheet in this browser. Cancel to revise your choices.</p>
        <button type="button" className="creation-primary" onClick={apply}>Apply level {level}</button>
      </div>}
    </OptionDialog>}
  </section>
}
