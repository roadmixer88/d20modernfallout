import { charmBenefit } from './gender.js'

// Share campaign text between published entries and the offline class preview.
const corrections = {
  'Second Wind': ['CORE-04', 'Spend 1 action point to restore up to your Constitution modifier in HP, capped at normal maximum HP. Partial healing is allowed.'],
  Linguist: ['CORE-05', 'Add Smart Hero class level to the normal Intelligence check for speech or Decipher Script check for writing. The DC is 15 for a related language group, 20 for an unrelated group, or 25 for an ancient or unique language. Success conveys the basic meaning without granting fluency.'],
}

export function talentText(record) {
  const [ruling, correction] = corrections[record.name] ?? []
  const tier = record.name.startsWith('Advanced') ? 3 : record.name.startsWith('Improved') ? 2 : 1
  let benefit = record.id === 'core.talent.charm' ? charmBenefit : correction ?? record.description
  if (record.name.endsWith('Extreme Effort')) benefit = 'Declare a full-round action before a Strength or Strength-based skill check for +' + (2 * tier) + ' total.'
  if (record.name.endsWith('Ignore Hardness')) benefit = 'Ignore ' + tier + ' hardness when making a melee attack to break an object.'
  if (record.name.endsWith('Melee Smash')) benefit = 'Gain +' + tier + ' total melee damage.'
  return { benefit, ruling }
}

// Each group requires one of its members. Core encodes alternatives as
// "not all absent". Fallout tiers link directly to their predecessor.
function prerequisiteGroup(rule) {
  if (rule.op === 'has' && rule.args[0].ref === 'character.talents') return { any: [rule.args[1]] }
  if (rule.op === 'gte' && rule.args[0].ref === 'language.distinct.with-speak-or-read-write-rank') {
    return { languages: rule.args[1] }
  }
  const inner = rule.args[0]
  if (rule.op === 'not' && inner.op === 'all' && inner.args.every(term =>
    term.op === 'not' && term.args[0].op === 'has' && term.args[0].args[0].ref === 'character.talents')) {
    return { any: inner.args.map(term => term.args[0].args[1]) }
  }
  return { unsupported: true }
}

export function classTalents(hero, records) {
  const core = hero.featureChoiceLists.talent.options.map(id => records.get(id))
  const fallout = [...records.values()].filter(record => record.classRef === hero.id)
  return [...core, ...fallout].map(record => {
    const { id, name, source, sourcePdf, prerequisites } = record
    const tree = record.tier ? name.replace(/ \d+$/, '') + ' Talent Tree'
      : source.section.split(' / ').find(part => part.endsWith('Talent Tree'))
    const groups = !prerequisites ? [] : (prerequisites.op === 'all' ? prerequisites.args : [prerequisites]).map(prerequisiteGroup)
    if (record.requiresTalent) groups.push({ any: [record.requiresTalent] })
    if (id.startsWith('fallout.talent.hellfire-and-brimstone-')) groups.push({ membership: true })
    return {
      id, name, tree, groups, ...talentText(record),
      repeatable: Boolean(record.selection?.repeatable),
      source: { file: sourcePdf, pdfPages: source.pdfPages },
    }
  })
}
