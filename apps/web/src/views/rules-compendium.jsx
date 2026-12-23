import { DiceText } from '../components/inline-roll.jsx'
import React from 'react'
import { useSharedCatalog } from '../catalog.js'
import { Breakdown } from '../components/totals.jsx'
import { fetchRulesCatalog } from '../rules-catalog.js'
import { CatalogBrowser, ReferenceText } from './catalog-browser.jsx'
import { relatedRules } from '../../../../packages/compendium/related-rules.js'

function label(value) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('-', ' ').replace(/^./, char => char.toUpperCase())
}

const type = item => label(item.kind)
const applicability = item => item.eligibility === 'npc-only' ? 'NPC only' : label(item.eligibility)
const sourceName = item => item.source?.file?.replace(/\.pdf$/i, '').replaceAll('_', ' ')
const subtitle = item => [type(item), applicability(item), sourceName(item)].filter(Boolean).join(' · ')
const filters = [{ label: 'Type', value: type }, { label: 'Applicability', value: applicability },
  { label: 'Source', value: sourceName }]

function ruleName(item) {
  if (!item.classRef) return item.name
  const owner = label(item.classRef.split('.').at(-1)).replace(/\b\w/g, char => char.toUpperCase())
  return `${item.name} · ${owner} level ${item.classLevel}`
}

function summary(item) {
  if (item.rulesText || item.description) return item.rulesText || item.description
  if (item.kind === 'feat' && item.unlock === 'wild-talent') {
    const { maximum, windowHours } = item.uses
    return `A progression feature or GM-approved milestone must unlock this feat before you can select it. Choose one level ${item.choices[0].powerLevel} power. Track its ${maximum} free uses per ${windowHours} hours separately from class powers.`
  }
  if (item.kind === 'class') return `Advanced class with a ${item.hitDie} Hit Die. Use your current class level for the progression below.`
  if (item.id === 'core.table.two-weapon-fighting-penalties') {
    return 'Apply one row once. Improved Two-Weapon Fighting with a light off-hand weapon sets both penalties to 0. The separate −5 on the second off-hand attack still applies.'
  }
  if (item.id === 'fallout.table.defense-modifiers') {
    return 'Find the defender’s circumstance and apply the listed modifier to Defense against the incoming melee or ranged attack.'
  }
  if (item.kind === 'table') return item.columns.includes('level')
    ? 'Find your current class level to read your bonuses and features.'
    : 'Find the circumstance, then use the modifier for a melee or ranged attack.'
  return item.notes?.[0]
}

// Display the published requirements, without testing the active character against them.
function prerequisites(condition) {
  if (!Array.isArray(condition?.args)) return null
  const { op, args } = condition
  if (op === 'all' || op === 'any') {
    const parts = args.map(prerequisites)
    return parts.every(Boolean) ? parts.join(op === 'all' ? ', ' : ' or ') : null
  }
  // Ruins Explorer encodes its alternative Knowledge ranks as "not all below".
  if (op === 'not' && args[0]?.op === 'all' && Array.isArray(args[0].args)
    && args[0].args.every(term => term?.op === 'lt')) {
    return prerequisites({ op: 'any', args: args[0].args.map(term => ({ ...term, op: 'gte' })) })
  }
  const [target, value] = args
  if (op === 'has' && typeof value === 'string') {
    return value === 'core.feat.two-weapon-fighting' ? 'Two-Weapon Fighting' : label(value.split('.').at(-1))
  }
  if (op !== 'gte' || typeof target?.ref !== 'string' || !Number.isInteger(value)) return null
  if (target.ref === 'attack.base') return `Base attack bonus +${value}`
  if (target.ref === 'class.fast.level') return `Fast Hero level ${value}`
  if (target.ref === 'ability.dexterity.score') return `Dexterity ${value}`
  if (target.ref === 'skill.speak-language.purchasedRanks') return '1 purchased Speak Language rank'
  if (target.ref === 'skill.read-write-language.purchasedRanks') return '3 purchased Read/Write Language ranks'
  if (target.ref === 'language.distinct.with-speak-or-read-write-rank') {
    return `A rank in Speak Language or Read/Write Language for each of ${value} different languages`
  }
  if (target.ref.startsWith('skill.')) {
    const skill = target.ref.split('.').slice(1, -1).map(label)
    return `${skill[0]}${skill[1] ? ` (${skill[1]})` : ''} ${value} ranks`
  }
}

function progression(rows) {
  return {
    columns: ['level', 'attack', 'fortitude', 'reflex', 'will', 'defense', 'reputation', 'feature'],
    rows: rows.map(({ level, printedAttack, effects, featureChoice }) => {
      const bonus = prefix => effects.find(effect => effect.target.startsWith(prefix))?.value
      return {
        level, attack: printedAttack, feature: featureChoice,
        fortitude: bonus('save.fortitude'), reflex: bonus('save.reflex'), will: bonus('save.will'),
        defense: bonus('defense.'), reputation: bonus('reputation.'),
      }
    }),
  }
}

function cell(value, column) {
  if (value == null) return '—'
  if (Array.isArray(value)) return value.map(part => cell(part, column)).join(column === 'attack' ? '/' : ', ') || '—'
  if (typeof value === 'number' && value > 0 && !['level', 'note', 'meleeNotes', 'rangedNotes'].includes(column)) return `+${value}`
  return String(value)
}

function RuleTable({ item }) {
  const { columns, rows } = item.progression ? progression(item.progression.rows) : item
  return (
    <div className="rule-table" role="region" aria-label={item.name} tabIndex={0}>
      <table aria-label={item.name}>
        <thead><tr>{columns.map(column => <th scope="col" key={column}>{label(column)}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => (
          <tr key={index}>
            <th scope="row"><DiceText>{cell(row[columns[0]], columns[0])}</DiceText></th>
            {columns.slice(1).map(column => <td key={column}><DiceText>{cell(row[column], column)}</DiceText></td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export function RuleDetails({ item }) {
  const pages = item.source?.pdfPages
  const overview = summary(item)
  const requires = prerequisites(item.prerequisites)
  const bonus = item.featureChoiceLists?.bonusFeat
  return (
    <>
      <Breakdown rows={[['Type', type(item)], ['Applicability', applicability(item)]]} />
      {item.trigger && <p><strong>Trigger</strong> · <DiceText>{item.trigger}</DiceText></p>}
      {requires && !overview.startsWith('Requires ') && <p><strong>Prerequisites</strong> · <DiceText>{requires}</DiceText></p>}
      <p><DiceText>{overview}</DiceText></p>
      {item.entries && <ReferenceText item={item} />}
      {!item.entries && item.source?.citations?.map(text => <p key={text} className="source">{text}</p>)}
      {item.source?.file && (
        <p className="source">Source · {item.source.file}
          {!!pages?.length && ` · PDF ${pages.length === 1 ? 'p.' : 'pp.'} ${pages.join(', ')}`}
        </p>
      )}
      {!!item.rulings?.length && <p className="source">Campaign rulings · {item.rulings.join(', ')}</p>}
      {(item.kind === 'table' || item.progression) && <RuleTable item={item} />}
      {!item.entries && [...(item.notes ?? []), ...(item.footnotes ?? [])].filter(note => note !== overview).map(note => <p key={note}><DiceText>{note}</DiceText></p>)}
      {bonus && <p><strong>Bonus feats at levels {bonus.levels.join(', ')}</strong> · Meet the prerequisites and choose from {bonus.options.map(label).join(', ')}.</p>}
    </>
  )
}

function searchText(item) {
  const rows = item.rows ?? item.progression?.rows ?? []
  const values = rows.map(row => item.columns ? item.columns.map(column => row[column]).join(' ') : row.featureChoice)
  return [summary(item), prerequisites(item.prerequisites), item.trigger, item.notes, item.footnotes, item.rulings,
    item.source?.file, item.source?.section, item.source?.pdfPages, item.featureChoiceLists?.bonusFeat?.options.map(label), ...values].join(' ')
}

export function RulesCompendium({ rulesCatalog }) {
  const catalog = useSharedCatalog(rulesCatalog, fetchRulesCatalog)
  const related = React.useMemo(() => relatedRules(catalog.items), [catalog.items])
  return (
    <CatalogBrowser catalog={catalog} title="Rules compendium" noun="rules" refreshLabel="Refresh rules"
      filters={filters} related={related}
      name={ruleName} subtitle={subtitle} searchText={searchText} detail={item => <RuleDetails item={item} />} />
  )
}
