const isGrant = record => record?.kind === 'rule' && /\bbonus feats?$/i.test(record.name)

// Some books encode ownership only in a namespaced rule ID. Never match by
// display name (e.g. Past and Future both have an Explorer).
function ownerId(rule) {
  return rule.classRef ?? rule.classId ?? rule.id.replace('.rule.', '.class.').replace(/-bonus-feats?$/, '')
}

function classGrants(owner, byId) {
  const grants = []
  for (const { featureChoice } of owner.progression?.rows ?? []) {
    const feature = byId.get(featureChoice)
    if (isGrant(feature)) grants.push(feature)
  }
  const prefix = owner.id.replace('.class.', '.rule.')
  for (const suffix of ['-bonus-feat', '-bonus-feats']) {
    const feature = byId.get(prefix + suffix)
    if (isGrant(feature) && ownerId(feature) === owner.id) grants.push(feature)
  }
  return grants
}

export function bonusFeats(record, byId) {
  const isClass = record.kind === 'class'
  if (!isClass && !isGrant(record)) return []
  const owner = isClass ? record : byId.get(ownerId(record))
  const grants = isClass ? classGrants(owner, byId) : [record]
  const grant = grants[0]
  const rows = owner?.progression?.rows ?? []
  const awards = rows.filter(row =>
    /\bbonus[ -]feats?\b/i.test(row.featureChoice) || isGrant(byId.get(row.featureChoice)))
  const lists = owner?.featureChoiceLists
  const list = lists?.['bonus-feat'] ?? lists?.bonusFeat ?? owner?.bonusFeats
  if (!grant && !list && !awards.length) return []

  const levels = record.levels ?? record.classLevels ?? record.selectionLevels ??
    record.parameters?.levels ?? (record.classLevel ? [record.classLevel] : list?.levels) ??
    awards.map(row => row.level)
  // Keep printed choices intact. Commas may separate variants of one feat.
  const note = owner?.notes?.find(text => /\bbonus feat\b/i.test(text))
  // Past stores five class lists in unlabelled notes paired with feature IDs.
  const pastChoices = owner?.id.startsWith('past.class.') && owner.featureIds?.includes(grant?.id)
    ? owner.notes?.[1] : null
  const options = grant?.options ?? grant?.allowedFeats ?? grant?.eligibleFeats ??
    grant?.parameters?.featOptions ?? list?.options ?? list?.choices ?? owner?.bonusFeatOptions ??
    note ?? pastChoices ?? grant?.notes?.[0] ?? null
  const restriction = grant?.description ?? grant?.notes?.[0] ?? note ?? ''
  const requiresPrerequisites = list?.requiresPrerequisites ?? list?.requiresFeatPrerequisites ??
    list?.ordinaryPrerequisitesRequired ?? grant?.parameters?.requiresPrerequisites ??
    (/prerequisites (are met|you meet)|meet (all |its |the )?prerequisites/i.test(restriction) ? true : null)

  const related = isClass ? grants.map(rule => rule.id) : []
  if (!isClass && owner?.kind === 'class') related.push(owner.id)
  if (isClass && owner.extends && byId.get(owner.extends)?.kind === 'class') related.push(owner.extends)
  if (Array.isArray(options)) {
    for (const option of options) {
      if (byId.get(option)?.kind === 'feat') related.push(option)
      else if (owner?.id.startsWith('core.class.') && byId.get('core.feat.' + option)?.kind === 'feat') {
        related.push('core.feat.' + option)
      }
    }
  }
  return [{
    mechanic: 'bonus-feats',
    trigger: 'level-gained',
    target: 'feats',
    path: isClass ? 'progression.rows' : (record.description ? 'description' : 'notes.0'),
    owner: owner?.id ?? null,
    levels,
    requiresPrerequisites,
    ...(requiresPrerequisites === null ? { uncertainty: 'Prerequisite requirement is not explicit in the list.' } : {}),
    restriction: restriction || null,
    options,
    related: [...new Set(related)],
  }]
}
