// Classify the reference as written. An option or part of a prerequisite
// expression does not imply that the character automatically gains the target.
function relation(path, parent) {
  if (path === 'classRef' || path === 'classId') return 'class-feature-of'
  if (path === 'inherits' || path === 'extends') return 'inherits'
  if (path.startsWith('prerequisites.')) return 'prerequisite-reference'
  if (path === 'requiresTalent' || path.endsWith('.requires')) return 'requires'
  if (path.startsWith('featureChoiceLists.') || path.startsWith('choices.')) return 'option'
  if (path.endsWith('.grantsFeature') ||
      (parent.op === 'grant' && path.endsWith('.value') && parent.target?.endsWith('.feats'))) return 'grants'
  return 'references'
}

// Walk every branch, including progression rows, choices and nested resolution
// procedures. Read only complete effect triples, including zero and false values.
export function extract(record, byId) {
  const effects = []
  const links = []
  function visit(node, path, parent) {
    if (typeof node === 'string') {
      if (node !== record.id && byId.has(node)) {
        links.push({ path, relation: relation(path, parent), id: node })
      }
      return
    }
    if (node === null || typeof node !== 'object') return
    if ('op' in node && 'target' in node && 'value' in node) {
      const effect = { path, operation: node.op, sourceTarget: node.target, formula: node.value }
      if ('when' in node) effect.rawWhen = node.when
      if ('stacking' in node) effect.rawStacking = node.stacking
      if ('bonusType' in node) effect.rawType = node.bonusType
      if ('scope' in node) effect.rawScope = node.scope
      if ('duration' in node) effect.rawDuration = node.duration
      if ('ignores' in node) effect.rawIgnores = node.ignores
      effects.push(effect)
    }
    for (const [key, child] of Object.entries(node)) {
      visit(child, path ? path + '.' + key : key, node)
    }
  }
  visit(record, '', null)
  return { effects, links }
}
