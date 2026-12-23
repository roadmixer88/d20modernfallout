import { DiceText } from '../components/inline-roll.jsx'
import React, { useRef, useState } from 'react'
import { previewLevel, attackSequence } from '../../../../packages/rules/advancement.js'
import { signedModifier as signed } from '../../../../packages/rules/skill-check.js'
import { Breakdown } from '../components/totals.jsx'
import { CharacterOptions } from '../components/character-options.jsx'
import { OptionDialog } from '../components/option-dialog.jsx'
import { previewFeats } from '../../../../packages/rules/feat-preview.js'
import { previewTalents } from '../../../../packages/rules/talent-preview.js'
import { LevelDraft } from './level-draft.jsx'
import { classEntry } from '../../../../packages/rules/class-entry.js'

const stats = [
  ['attack', 'Base attack'], ['fortitude', 'Fortitude'], ['reflex', 'Reflex'],
  ['will', 'Will'], ['defense', 'Defense'], ['reputation', 'Reputation'],
]
const attacks = value => attackSequence(value).map(signed).join(' / ')
const title = value => value?.replace(/^bonus-feat$/, 'Bonus feat').replace(/^jury-rig-/, 'Jury-rig ')
  .replace(/^(extreme|build)-/, '$1 ').replace(/^./, c => c.toUpperCase())

export function ClassDetails({ held }) {
  return <ul className="held-classes">{held.map(({ hero, name, levels, row }) =>
    <li key={name}>
      <details>
        <summary><span>{name}</span><strong>{levels} level{levels === 1 ? '' : 's'}</strong></summary>
        {row ? <div className="disclosure-body">
          <Breakdown rows={stats.map(([key, label]) => [label, signed(row.values[key])])} />
          <p>Level {levels} feature · {title(row.feature)}</p>
          <p className="source">{hero.source.file} · PDF {hero.source.pdfPages.join(', ')}</p>
        </div> : <p>Class table unavailable.</p>}
      </details>
    </li>)}</ul>
}

function Comparison({ current, projected }) {
  return <>
    <table className="level-comparison">
      <caption>Combined class bonuses</caption>
      <thead><tr><th scope="col">Statistic</th><th scope="col">Now</th>
        {projected && <><th scope="col">Next</th><th scope="col">Change</th></>}
      </tr></thead>
      <tbody>{stats.map(([key, label]) => {
        const delta = projected && projected[key] - current[key]
        return <tr key={key}>
          <th scope="row">{label}</th><td>{signed(current[key])}</td>
          {projected && <><td>{signed(projected[key])}</td><td className={delta ? 'level-change' : ''}>{delta ? signed(delta) : '—'}</td></>}
        </tr>
      })}</tbody>
    </table>
    <p>Full attack · {attacks(current.attack)}{projected && ' → ' + attacks(projected.attack)}</p>
    <p className="source">Class tables only. The sheet also reflects ability scores, equipment and other modifiers.</p>
  </>
}

const hpGain = hp => hp ? '+' + hp.min + ' to +' + hp.max : 'Unknown'
const skillGain = ({ skillRates, skillPoints }) => skillRates
  ? skillRates.human + ' Human / ' + skillRates.other + ' nonhuman' : skillPoints ?? 'Unknown'
const requirements = hero => hero.basic ? undefined
  : hero.advancement?.requirements || 'Check the class prerequisites and campaign restrictions before advancing.'

function entryStatus(entry) {
  if (entry.eligible) return 'Eligible'
  return entry.checks.some(check => !check.met && !check.key) ? 'Requirements not met' : 'Confirmation needed'
}

function EntryChecks({ entry, confirm }) {
  if (!entry.checks.length) return null
  return <div className="level-requirements">
    <strong>{entryStatus(entry)}</strong>
    <ul>{entry.checks.map(({ label, met, key }, index) => <li key={key ?? index}>
      {key && confirm ? <label className="level-verify">
        <input type="checkbox" checked={!!met} onChange={event => confirm(key, event.target.checked)} />
        {label}
      </label> : <><span data-met={!!met}>{met ? 'Met' : key ? 'Confirm' : 'Missing'}</span> {label}</>}
    </li>)}</ul>
  </div>
}

function Gains({ character, state, option, result, entry, confirm }) {
  const { hp, actionPoints, skillRates, feature } = result
  const { hero, levels } = option
  const { next } = state
  const balance = Number.isInteger(character.actionPoints) && actionPoints != null
    ? ' (' + (character.actionPoints + actionPoints) + ' available)' : ''
  const rankCaps = next.classSkillMaxRanks + ' / ' + next.crossClassSkillMaxRanks
  return <div className="level-gains">
    <h4>{hero.name} · Level {levels}</h4>
    {entry && <EntryChecks entry={entry} confirm={confirm} />}
    <Breakdown rows={[
      ['Class feature', title(feature)],
      ...(next.featNumbers.length ? [['General feat', 'Choose one']] : []),
      ['Hit points', hpGain(hp)],
      ['Action points', actionPoints == null ? 'Unknown' : signed(actionPoints) + balance],
      ['Skill points', skillGain(result)],
      ['Rank caps', rankCaps + ' (class / cross-class)'],
    ]} />
    {hp && <p className="source">HP · <DiceText>{hp.hitDie}</DiceText>{hp.dieMultiplier && ' × 2 (Brutish Hulk)'} {signed(hp.con)} CON, minimum 1 per level.
      {hp.robust > 0 && ' Robust adds 1 HP.'}
      {hp.retroactive > 0 && ' Includes +' + hp.retroactive + ' HP for prior levels.'}</p>}
    {skillRates && <p className="source">Species is unrecorded, so both skill point rates are shown.</p>}
    <p className="source">Any held class can set the higher rank cap. The class advanced sets the purchase cost, subject to campaign restrictions.</p>
    <p className="source">{hero.source.file} · PDF {hero.source.pdfPages.join(', ')}. Estimates exclude effects of choices still to be made.</p>
  </div>
}

const classGroups = {
  continuing: 'Continue a class',
  basic: 'New basic class',
  advanced: 'Advanced and prestige classes',
}

function ClassBrowser({ character, catalog, state, increase, initial, advanced, onFinish }) {
  const [selected, setSelected] = useState(initial)
  const options = state.options.map(option => {
    const { hero, levels, continuing } = option
    const gains = previewLevel(character, catalog, state, option, increase)
    const feature = title(gains.feature) || 'No feature listed'
    const group = continuing ? 'continuing' : hero.basic ? 'basic' : 'advanced'
    const entry = !hero.basic && classEntry(character, state, option)
    return {
      id: hero.id, name: hero.name, levels, group, gains, entry,
      status: hero.basic || entry.eligible ? 'available' : 'conditional',
      summary: 'Level ' + levels + ' · ' + feature + ' · HP ' + hpGain(gains.hp),
      reason: hero.basic ? undefined : entryStatus(entry),
      requirements: requirements(hero),
      searchTerms: [feature, requirements(hero), classGroups[group], hero.basic && hero.name + ' Hero'].filter(Boolean),
      source: hero.source.file + ' · PDF ' + hero.source.pdfPages.join(', '),
    }
  })
  const staged = options.find(item => item.id === selected)
  function focusPreview(event) {
    if (event.key === 'Enter' && event.target.type === 'radio') {
      event.preventDefault()
      event.currentTarget.querySelector('.creation-primary').focus()
    }
  }
  return <OptionDialog title="Class to advance" onKeyDown={focusPreview}
    onFinish={apply => onFinish(apply ? staged?.id : undefined)}>
    {apply => <>
      <CharacterOptions embedded title="Class to advance" options={options} groupLabels={classGroups}
        searchPrompt="Search class, feature or prerequisite" showAvailabilityFilter={options.some(o => o.entry)}
        selectedId={selected} onSelect={item => setSelected(item.id)}
        renderDetails={({ gains, entry }) => <>
          {entry && <EntryChecks entry={entry} />}
          {gains.hp && <p>Hit Die · <DiceText>{gains.hp.hitDie}</DiceText>{gains.hp.dieMultiplier && ' × 2 (Brutish Hulk)'} {signed(gains.hp.con)} CON</p>}
          <p>Skill points · {skillGain(gains)}<br />Action points · {gains.actionPoints == null ? 'Unknown' : signed(gains.actionPoints)}</p>
          <p><strong>Changes to combined class bonuses</strong></p>
          <p>{stats.map(([key, label]) => label + ' ' + signed(gains.projected[key] - state.current[key])).join(' · ')}</p>
        </>} />
      <div className="level-class-footer">
        {advanced}
        <div>
          <span aria-live="polite">{staged ? staged.name + ' · Level ' + staged.levels : 'Choose a class'}</span>
          <button className="creation-primary" type="button" disabled={!staged} onClick={apply}>Preview class</button>
        </div>
      </div>
    </>}
  </OptionDialog>
}

export function LevelPreview({ character, catalog, state, advanced, save, onRoll }) {
  const [choice, setChoice] = useState('')
  const [increase, setIncrease] = useState('')
  const [facts, setFacts] = useState({})
  const [browsing, setBrowsing] = useState(false)
  const opener = useRef(null)
  const { current, next, held, options, issue } = state
  const option = options.find(o => o.hero.id === choice)
  const entry = option && !option.hero.basic && classEntry(character, state, option, facts)
  const result = option && previewLevel(character, catalog, state, option, increase)
  const ready = save && state.remaining === 0
  const feats = !ready && option && previewFeats(character, state, option, increase)
  const talents = !ready && option && previewTalents(character, state, option)
  return <div className="level-grid">
    <div>
      <h3>Classes</h3>
      <ClassDetails held={held} />
      {current && <Comparison current={current} projected={result?.projected} />}
    </div>
    <section className="level-planner" aria-label="Next level preview" tabIndex={-1}>
      <h3>{issue ? 'Next level' : (ready ? 'Advance to level ' : 'Preview level ') + next.level}</h3>
      {!issue && <p className="status">{ready
        ? 'Choose a class, complete your level choices, then review and apply.'
        : save ? 'Compare classes now. Record XP to unlock level choices at the threshold.'
          : 'Preview only · No changes are saved.'}</p>}
      {issue ? <p role="status">{issue}</p> : <>
        <div className="level-class-field">
          <strong>Class to advance{option && ' · ' + option.hero.name + ' ' + option.levels}</strong>
          <button className={'level-class-open' + (!option ? ' creation-primary' : '')} ref={opener} type="button" aria-haspopup="dialog"
            onClick={() => setBrowsing(true)}>{option ? 'Change class' : 'Choose class'}</button>
        </div>
        {browsing && <ClassBrowser character={character} catalog={catalog} state={state} increase={increase}
          initial={choice} advanced={advanced} onFinish={id => {
            if (id && id !== choice) {
              setChoice(id)
              setFacts({})
            }
            setBrowsing(false)
            opener.current.focus()
          }} />}
        {next.abilityIncreaseNumber != null && <label>Ability increase (+1)
          <select value={increase} onChange={event => setIncrease(event.target.value)}>
            <option value="">Undecided · Use current scores</option>
            {(character.abilities ?? []).filter(a => Number.isInteger(a.score)).map(a =>
              <option key={a.key} value={a.key}>{a.name} · {a.score} → {a.score + 1}</option>)}
          </select>
        </label>}
      </>}
      {!browsing && advanced}
      <div aria-live="polite" aria-atomic="true">
        {result && <Gains character={character} state={state} option={option} result={result} entry={entry}
          confirm={(key, value) => setFacts({ ...facts, [key]: value })} />}
      </div>
      {talents && <CharacterOptions key={choice + '-talent'}
        title={option.hero.name + ' Hero talent'}
        description={'One choice from the Core and Fallout talent trees at class level ' + option.levels + '.'}
        options={talents} />}
      {feats?.bonus && <CharacterOptions key={choice + '-bonus'}
        title={option.hero.name + (option.hero.basic ? ' Hero' : '') + ' bonus feat'}
        description={'One choice from the class list at class level ' + option.levels + '.'}
        options={feats.bonus} />}
      {feats?.general && <CharacterOptions key={choice + '-general'}
        title="General feat" description={'One choice at character level ' + next.level + '.'}
        options={feats.general} />}
      {ready && option && (!entry || entry.eligible) && <button type="button" className="creation-primary"
        onClick={() => document.getElementById('level-choices').focus()}>Go to level choices</button>}
      {(choice || increase) && <button type="button" className="text-button" onClick={() => {
        setChoice('')
        setFacts({})
        setIncrease('')
        opener.current.focus()
      }}>{ready ? 'Reset draft' : 'Reset preview'}</button>}
    </section>
    {ready && option && (!entry || entry.eligible) && <LevelDraft key={choice}
      {...{ character, catalog, state, option, increase, facts, result, save, onRoll }} />}
  </div>
}
