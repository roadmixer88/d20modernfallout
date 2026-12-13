import { startingBackgrounds, startingFeats, startingOccupations } from '../../../packages/compendium/character-creation.js'
import { STARTING_GEAR_PACKAGES } from '../../../packages/compendium/starting-equipment.js'

const names = new Map([...startingOccupations, ...startingFeats].map(item => [item.id.split('.').at(-1), item.name]))

function label(id) {
  if (names.has(id)) return names.get(id)
  const [skill, specialty] = id.split('.')
  const title = skill.replaceAll('-', ' ').replace(/\b\w/g, letter => letter.toUpperCase())
  if (!specialty) return title
  return title + ' (' + (specialty === '*' ? 'all' : specialty.replaceAll('-', ' ')) + ')'
}

// Fallout d20 Rules PDF pp. 11–13. Tribal inherits restrictions but uses its
// own Survival grant (FALLOUT-12), companion override and equipment package.
function grant(record) {
  if (record.creation?.bonusFeats) return record.creation.bonusFeats.map(label).join(', ')
  if (record.choices) return record.choices[0].perChoice[0].value + ' ranks in one Intelligence skill'
  const ranks = record.effects.find(effect => effect.target.endsWith('.ranks'))
  return ranks.value + ' ' + label(ranks.target.split('.')[1]) + ' ranks'
}

function restrictions(rules) {
  const details = []
  if (rules.requiredOccupations) details.push(['Eligible occupations', rules.requiredOccupations.map(label).join(' or ')])
  if (rules.barredOccupations.length) details.push(['Barred occupations', rules.barredOccupations.map(label).join(', ')])
  for (const kind of ['Skills', 'Feats']) {
    const permanent = rules['permanentlyBarred' + kind] ?? []
    const starting = rules['firstLevelBarred' + kind].filter(id => !permanent.includes(id))
    if (starting.length) details.push([kind + ' barred at first level only', starting.map(label).join(', ')])
    if (permanent.length) details.push([kind + ' barred permanently', permanent.map(label).join(', ')])
  }
  if (rules.alwaysCrossClass) {
    const skills = rules.alwaysCrossClass
    details.push(['Always cross-class', Array.isArray(skills) ? skills.map(label).join(', ') : skills])
  }
  return details
}

function equipment(name) {
  const { stockLabel, supplies } = STARTING_GEAR_PACKAGES[name]
  const items = supplies.map(item => item.name + (item.quantity > 1 ? ' × ' + item.quantity : ''))
  if (name === 'Beastlord' || name === 'Tribal') items.push('Water or milk')
  if (name === 'Wastelander') items.push('Water flask or canteen')
  return stockLabel + ' · ' + items.join(', ') + '. Complete the package in Starting Gear.'
}

export function backgroundOptions() {
  return startingBackgrounds.map(record => {
    const { id, name, source, sourcePdf } = record
    const parent = startingBackgrounds.find(item => item.id === record.inherits)
    const rules = record.creation ?? parent.creation
    const benefit = grant(record)
    const details = [['Starting benefit', benefit]]
    let summary = benefit
    if (rules.requiredOccupations) summary += ' · ' + rules.requiredOccupations.map(label).join(' or ')
    if (name === 'Wastelander') summary += ' · Scavengers and settlers'
    if (name === 'Reaver') summary += ' · Choose in Starting choices'
    if (record.companion) {
      details.push(['Animal companion', 'Track companions with your GM. Their combined Hit Dice cannot exceed twice your level. Teach '
        + record.companion.tricksPerIntelligencePoint + ' tricks per point of companion Intelligence.'])
    }
    if (record.alwaysFindsWayAroundHomeTerritory) {
      details.push(['Home territory', 'You cannot get lost near home. No animal companion. Survival replaces the Beastlord Handle Animal grant.'])
    }
    if (rules.animalAffinityBonusMultiplier) {
      details.push(['Animal Affinity', rules.animalAffinityBonusMultiplier === 2 ? 'Double the usual bonus.' : 'Halve the usual bonus.'])
    }
    details.push(...restrictions(rules), ['Starting equipment', equipment(name)])
    const pages = new Set([...(parent?.source.pdfPages ?? []), ...source.pdfPages])
    return {
      id, name, status: 'available', summary, details,
      source: sourcePdf + ' · PDF ' + [...pages].join(', ') + (name === 'Tribal' ? ' · FALLOUT-12' : ''),
    }
  })
}
