import { campaignGenderRule } from './gender.js'

export const identity = 'Recording gender is optional. Choose Agender, Genderfluid, Man, Nonbinary, Woman or describe your identity in your own words. An empty field does not imply Agender. Choose any height and weight row for your species independently of gender (Core p. 37).'
export const prerequisites = 'Any Charm choice satisfies the Charm requirement for Favor, Captivate and Ambassador. For Swindler, multiple Charm choices count as one distinct talent. Keep every other prerequisite.'
export const example = 'A Charismatic 3 / Strong 2 hero with Charm (Genderfluid) and Charm (All genders) gets +3 with an eligible Genderfluid NPC and +1 with other eligible NPCs. The GM can confirm a match privately. Use only identities the NPC claims.'
export const gmExamples = [
  'Keep the vampire’s +3 specialized Charm (Core p. 264) and the specialist targeting men (Past p. 54). Apply normal Disguise rules without a sex modifier to Willy Spinner (Past p. 75).',
  'For an audiovisual spell trigger, use an observable cue such as an insignia that a disguise or illusion could imitate (Core p. 352). For a psychoreactive trigger, use a thought such as intent to attack. Keep two conditions and one exclusion (Future Tech p. 27).',
  'A marchocias has one fixed human appearance of any gender. Keep the move action and all form restrictions, including the prohibition on copying another person (Apocalypse p. 72). Creature lore about appearance or reproduction does not determine identity or change statistics.',
]

export const genderGuidance = {
  'campaign.guide.character-creation-at-a-glance': [identity, campaignGenderRule],
  'campaign.guide.talents-and-action-point-features': [campaignGenderRule, example, ...gmExamples],
  'core.talent.charm': [example, prerequisites],
  'core.talent.favor': [prerequisites],
  'core.talent.captivate': [prerequisites],
  'future.class.ambassador': [prerequisites],
  'future.class.swindler': [prerequisites],
}
