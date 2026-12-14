// These four tables have printed awards without the per-row links used in
// the other conversions. Index by class level so comma-separated names such
// as "Contact, low-level" stay a single award. PAST-01 resolves Sweep.
const links = {
  'past.class.explorer': [
    ['track', 'sweep'], ['trailblazing'], ['endurance', 'bonus-language'], [], ['uncanny-dodge'],
    ['bonus-language'], ['skill-mastery'], [], ['bonus-language'], ['sidekick'],
  ],
  'core.class.techie': [
    ['jury-rig'], ['extreme-machine'], [], ['build-robot'], ['mastercraft'],
    [], ['jury-rig'], ['mastercraft'], [], ['mastercraft'],
  ],
  'apocalypse.class.road-warrior': [
    ['improved-vehicle-modification'], ['improved-retain-control'], [], ['shot-on-the-move'],
    ['skillful-boarding'], [], ['off-roader'], ['collision-control'], [], ['free-driving'],
  ],
  'apocalypse.class.salvager': [
    ['bargainer', 'jury-rig'], ['scavenger', 'mishap-sense'], [], ['jury-rig'], ['mishap-sense'],
    [], ['jury-rig', 'treasure-from-trash'], ['mishap-sense'], [], ['jury-rig', 'master-scavenger'],
  ],
}

export function featureIds({ hero, levels }) {
  const row = hero.progression.rows.find(item => item.level === levels)
  const suffixes = links[hero.id]?.[levels - 1]
  if (suffixes) return suffixes.map(key => hero.id.replace('.class.', '.rule.') + '-' + key)
  const ids = row.grantsFeature ? [row.grantsFeature] : row.featureRefs ?? row.featureIds ?? []
  return ids.filter(id => !id.endsWith('-bonus-feat'))
}

export const classFeats = {
  'past.rule.explorer-track': [['core.feat.track', 'Track']],
  'past.rule.explorer-endurance': [['core.feat.endurance', 'Endurance']],
  'past.rule.explorer-sidekick': [['past.feat.sidekick', 'Sidekick']],
  'future.rule.explorer-survivalist': [['core.feat.guide', 'Guide'], ['core.feat.track', 'Track']],
  'future.rule.technosavant-salvage': [['future.feat.salvage', 'Salvage']],
  'future.rule.tracer-urban-tracking': [['future.feat.urban-tracking', 'Urban Tracking']],
}

export const upgrades = {
  'core.rule.martial-artist-living-weapon-1d8': 'core.rule.martial-artist-living-weapon-1d6',
  'core.rule.martial-artist-living-weapon-1d10': 'core.rule.martial-artist-living-weapon-1d8',
  'core.rule.martial-artist-iron-fist-all-attacks': 'core.rule.martial-artist-iron-fist-one-attack',
}
