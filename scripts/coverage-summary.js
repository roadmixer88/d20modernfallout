// Keep the reviewable index in source control. The CSV carries the full text
// and current run status without putting thousands of passages into this file.
export function coverageSummary(inventory, guides, scenarios, decisions, statuses, reviewedRows) {
  const lines = [
    '# Rules coverage matrix', '',
    'This index maps the 2277 compendium to the sheet. Counts describe passages, not individual rules or a percentage of correctness. A single passage can contain several exceptions. Only a passing named scenario earns **tested** status in the [local report](../reports/rules-coverage.csv) after `npm run verify`.', '',
    '**Partial** identifies a related implementation and test suite. **Manual** means a player tracks the result. **GM** requires adjudication. **Reference only** covers material outside the sheet workflow. **Unimplemented** indicates a known missing behavior. **Unverified** needs further review. Section classifications inherit from the nearest mapped heading. They are triage notes and do not establish campaign rulings.', '',
    'See the [review backlog](rules-backlog.md), [campaign decisions](rules-adjudication-questions.md) and [verification workflow](../README.md#rules-regression-workflow). Regenerate this index with `npm run coverage:update`.', '',
    '## Rendered guides', '',
    '| Guide | Passages | ' + statuses.join(' | ') + ' | Scenarios |',
    '|---|' + '---:|'.repeat(statuses.length + 2),
  ]
  for (const [guide, label] of Object.entries(guides)) {
    const item = inventory[guide]
    lines.push('| [' + guide + '](/compendium/guide-' + guide + '.html) · ' + label + ' | ' + item.passages + ' | ' +
      statuses.map(state => item[state]).join(' | ') + ' | ' + scenarios.filter(s => s[1] === guide).length + ' |')
  }
  lines.push('', '## Individual passage reviews', '',
    'The review started with 566 unclassified passages at `0e5875b`. Four outdated notes were incorporated into existing class descriptions. Three fragments of a Tri-staff table became one row. The [review report](../reports/reviewed-passages.csv) combines those 560 current passages with [later reviews](../scripts/review-inherited.js). The [remaining queue](../reports/inherited-passages.csv) contains only passages that still inherit a heading classification. These decisions take priority over inherited headings.', '',
    '| Guide | Reviewed | ' + statuses.join(' | ') + ' |',
    '|---|' + '---:|'.repeat(statuses.length + 1))
  for (const guide of [...new Set(reviewedRows.map(row => row[1])), 'Total']) {
    const entries = reviewedRows.filter(row => guide === 'Total' || row[1] === guide)
    lines.push('| ' + guide + ' | ' + entries.length + ' | ' +
      statuses.map(state => entries.filter(row => row[4] === state).length).join(' | ') + ' |')
  }
  const linked = reviewedRows.filter(row => row[4] === 'partial')
  lines.push('', '## Evidence for partially automated passages', '',
    'Each of these ' + linked.length + ' passages names the scenarios that must pass in a fresh verification run. Match the IDs below to the [scenario table](#named-regression-scenarios). The CSV reports their result in **Scenario evidence** and keeps **Status** partial so manual steps and external decisions stay visible.', '',
    '| Passage | Supported workflow and limits | Required scenarios |', '|---|---|---|')
  for (const row of linked) {
    lines.push('| [' + row[0] + '](/compendium/' + row[8] + ') | ' + row[5].replaceAll('|','\\|') + ' | ' + row[9] + ' |')
  }
  lines.push('', '## Named regression scenarios', '',
    'The 490a cases address the audit of commit `490a0a5`. Each row identifies the path exercised and its source. The [scenario definitions](../scripts/rules-scenarios.js) specify which test titles must pass. The [test inventory](regression-cases.json) also protects each individual test and parameter case across the suite.', '',
    '| Case | Subject and path | Source | Implementation | Regression |', '|---|---|---|---|---|')
  const link = path => '[' + path.split('/').at(-1) + '](../' + path + ')'
  for (const [id,,subject,path,source,module,file,,decision] of scenarios) {
    lines.push('| ' + id + ' | ' + subject + ' · ' + path + ' | ' + [source,decision].filter(Boolean).join(' · ') + ' | ' +
      link(module) + ' | ' + link('apps/web/src/' + file) + ' |')
  }
  lines.push('', '## Adjudications', '', 'Each entry corresponds to the same ID in the campaign decisions. The local report includes the full ruling.', '',
    '| Decision | Status | Scope | Implementation | Related suite |', '|---|---|---|---|---|')
  for (const [id,[status,reason,code,test]] of Object.entries(decisions)) {
    lines.push('| ' + id + ' | ' + status + ' | ' + reason.replaceAll('|','\\|') + ' | ' + (code ? link(code) : '') + ' | ' + (test ? link(test) : '') + ' |')
  }
  return lines.join('\n') + '\n'
}
