import { campaignGenderRule, charmBenefit, disguiseBenefit, objectReadingBenefit } from '../packages/compendium/gender.js'
import { example, gmExamples, identity, prerequisites } from '../packages/compendium/gender-guidance.js'

// Keep the printed text and its bookmarks in All sources. Annotate the
// affected passages so readers arriving from search see the 2277 ruling.
const guidance = {
  '../fallout-ruleset.md': [
    ['## Character creation at a glance', identity, campaignGenderRule],
    ['### Talents and action-point features', example, ...gmExamples],
  ],
  'core-character-resources.md': [['## Personal details', identity]],
  'core-vital-statistics.md': [['## Table 1-11: Height and Weight', identity]],
  'core-basic-class-features.md': [['### Charm Talent Tree', campaignGenderRule, charmBenefit, example, prerequisites]],
  'core-skills-part-2.md': [['## Disguise (Charisma)', disguiseBenefit + ' Ignore the Different sex row below.']],
  'core-player-fx-powers.md': [['## Object Reading', objectReadingBenefit]],
  'future-player-classes-part-1.md': [['## Ambassador', prerequisites]],
  'future-player-classes-part-2.md': [['## Swindler', prerequisites]],
  'fallout-player-perks-classes.md': [
    ['### Den Mother', 'Den Leader is open to all Deathclaws who meet the attack and skill requirements. Taking a level excludes Pack Alpha.'],
    ['### Alpha Male', 'Pack Alpha is open to all Deathclaws who meet the attack and skill requirements. Taking a level excludes Den Leader.'],
  ],
}

export function annotateGenderRules(file, markdown) {
  for (const [heading, ...notes] of guidance[file] ?? []) {
    if (!markdown.includes(heading)) throw new Error('Missing rule heading in ' + file + ' · ' + heading)
    markdown = markdown.replace(heading, heading + '\n\n**2277 campaign.** ' + notes.join('\n\n'))
  }
  return markdown
}
