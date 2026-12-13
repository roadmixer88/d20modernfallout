import skills from './skill-bonuses.json' with { type: 'json' }

// Keep decisions separate from the source evidence, even for unpublished entries.
const recovery = { mechanic: 'hit-points', target: 'hit-points.current', cap: 'hit-points.maximum' }
const vision = { mechanic: 'darkvision', target: 'senses.darkvision.feet' }

export const annotations = {
  ...skills,
  'core.rule.level-up-hit-points': [{
    mechanic: 'hit-points', target: 'hit-points.maximum', trigger: 'level-gained',
    path: 'effects.0', condition: 'Maximize the initial Hit Die only', minimum: 1,
  }],
  'core.feat.toughness': [{
    mechanic: 'hit-points', target: 'hit-points.maximum', trigger: 'selection',
    path: 'effects.0', bonus: 3, stacking: 'sum',
  }],
  'core.talent.second-wind': [{
    ...recovery, trigger: 'activation', path: 'effects.0', cost: '1 action point',
    rulings: ['CORE-04'], campaignNote: 'Partial healing allowed up to normal maximum HP',
    links: { 'class-feature-of': ['core.class.tough-hero'], 'similar-to': ['future.trait.mutation-second-wind'] },
  }],
  'future.trait.mutation-second-wind': [{
    ...recovery, trigger: 'activation', path: 'effects.0', frequency: 'once daily', minimum: 1,
  }],
  'core.rule.natural-healing': [{
    ...recovery, trigger: 'rest', path: 'healing', rulings: ['CORE-22'],
    campaignNote: 'Complete 24-hour bed rest restores twice character level up to maximum HP',
  }],
  'fallout.feat.faster-healing': [{
    ...recovery, trigger: 'rest', path: 'effects.0', bonus: 2, maximumSelections: 3,
    links: { modifies: ['core.rule.natural-healing'] },
  }],
  'drugs.drug.healing-powder': [{
    ...recovery, trigger: 'on-use', path: 'effects.0', rulings: ['FALLOUT-01'],
  }],
  'fallout.rule.shaman-level-5': [{
    ...recovery, trigger: 'successful-treatment', path: 'description', rulings: ['FALLOUT-32'],
    campaignNote: 'Herbal Master recovery is a campaign addition', scope: 'campaign',
    links: { requires: ['core.skill.treat-injury', 'drugs.drug.healing-powder'], 'class-feature-of': ['fallout.class.shaman'] },
  }],
  'core.power.darkvision': [{ ...vision, path: 'description', feet: 60, duration: '1 hour/level' }],
  'core.spell.darkvision': [{
    ...vision, path: 'description', feet: 60, duration: '1 hour/level', rulings: ['CORE-46'],
    campaignNote: 'Will negates (harmless), spell resistance applies (harmless)',
  }],
  'future.rule.helix-warrior-darkvision': [{
    ...vision, path: 'effects.0', feetByClassLevel: { 2: 60, 5: 90, 8: 120 },
    links: { 'class-feature-of': ['future.class.helix-warrior'] },
  }],
  'future.trait.mutation-darkvision': [{ ...vision, path: 'effects.0', feet: 60, mutationPointCost: 3 }],
}
