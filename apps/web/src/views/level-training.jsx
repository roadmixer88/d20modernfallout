import React, { useRef, useState } from 'react'
import { levelTraining } from '../../../../packages/rules/level-training.js'
import { ABILITY_KEYS, abilityNames } from '../../../../packages/rules/character-creation.js'
import { Budget, RankEditor } from '../pages/skill-picker.jsx'

// The shared editor stages ranks. Keep the level draft in whole points so
// changing the class never turns a half-rank into a fractional payment.
function pointsFor(rows, ranks) {
  return Object.fromEntries(rows.filter(row => ranks[row.id])
    .map(row => [row.id, ranks[row.id] * row.cost]))
}

export function LevelTraining({ character, state, option, budget, purchases, onChange }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  if (budget == null) return <p>Confirm your skill point award before allocating ranks.</p>
  const calculate = points => levelTraining(character, state, option, budget, points)
  const { rows, spent } = calculate(purchases)
  const assigned = rows.filter(row => row.points)
  const context = skillSpent => ({ stats: { skillPoints: budget }, skillSpent, unavailableRanks: [] })
  const draft = { ranks: Object.fromEntries(assigned.map(row => [row.id, row.points / row.cost])) }
  function evaluate({ ranks }) {
    const result = calculate(pointsFor(rows, ranks))
    const options = result.rows.filter(row => !row.language).map(row => ({
      ...row, status: 'available', assigned: Boolean(row.points),
      ranks: row.points / row.cost, grantedRanks: row.before,
      limit: Math.max(0, Math.floor((row.cap - row.before) * row.cost) / row.cost),
      searchTerms: [row.ability, abilityNames[ABILITY_KEYS.indexOf(row.ability)]].filter(Boolean),
      summary: [row.ability, 1 / row.cost + ' rank per point', row.before + ' current', 'Cap ' + row.cap].join(' · '),
      details: [
        ['Rank cap', row.classContext + ' · ' + row.cap],
        ['Purchase rate', option.hero.name + ' · ' + (row.cost === 1 ? 'Class' : 'Cross-class')],
        ['Training', row.trainedOnly ? 'Trained only' : 'Can be used untrained'],
      ],
    }))
    return { options, context: context(result.spent), featWarnings: [] }
  }
  return <div className="rank-summary">
    <div className="rank-footer">
      <Budget context={context(spent)} />
      <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {assigned.some(row => !row.language) ? 'Edit ranks' : 'Allocate skills'}
      </button>
    </div>
    {['Tribal', 'Beastlord'].includes(character.background) &&
      <p>Review technology skills with the GM. Their cross-class restriction requires manual review.</p>}
    {assigned.length > 0 && <table aria-label="Level skill purchases">
      <thead><tr><th>Skill</th><th>Points</th><th>Before</th><th>After</th></tr></thead>
      <tbody>{assigned.map(row => <tr key={row.id}>
        <th scope="row">{row.name}{row.invalid && <small>Adjust ranks</small>}</th>
        <td>{row.points}</td><td>{row.before}</td><td>{row.ranks}</td>
      </tr>)}</tbody>
    </table>}
    {open && <RankEditor draft={draft} evaluate={evaluate} onFinish={ranks => {
      if (ranks) onChange(pointsFor(rows, ranks))
      setOpen(false)
      trigger.current.focus()
    }} />}
  </div>
}
