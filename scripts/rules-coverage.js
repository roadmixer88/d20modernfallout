// Inventory the same rendered material players read, including merged articles.
// A paragraph, list item or table row can contain several mechanics. Never infer
// that testing one workflow verifies a whole paragraph, heading or book.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { JSDOM } from 'jsdom'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scenarios, guides } from './rules-scenarios.js'
import { adjudications } from './rules-adjudications.js'
import { workflows } from './rules-workflows.js'
import { coverageSummary } from './coverage-summary.js'
import core from './review-core.js'
import classes from './review-classes.js'
import feats from './review-feats.js'
import gear from './review-gear.js'
import { evidence } from './review-evidence.js'
import additional, { additionalEvidence } from './review-inherited.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(resolve(root, path), 'utf8').replaceAll('\r','')
const digest = value => createHash('sha256').update(value).digest('hex').slice(0, 20)
const output = resolve(root, 'reports')
mkdirSync(output, {recursive: true})
const snapshot = 'docs/rules-inventory.json'
const inventory = {}
const rows = []
const anchors = new Set()
const ids = new Set()
const errors = []
const statuses = ['partial','manual','GM','reference only','unimplemented','unverified']
const run = process.argv.includes('--results') ? JSON.parse(read('reports/vitest.json')).testResults : null
const results = new Map(run?.map(suite=>[suite.name.replaceAll('\\','/'),suite.assertionResults]))
function tests(file) {
  return results.get(resolve(root,file).replaceAll('\\','/')) ?? []
}
function checkMapping(key, [state, reason, code, suite]) {
  if (!statuses.includes(state) || !reason || (state === 'partial' && !(code && suite))) errors.push('Invalid coverage mapping ' + key)
  for (const path of [code, suite]) if (path && !existsSync(resolve(root,path))) errors.push('Missing ' + path)
  if (run && suite && !tests(suite).some(t => t.status === 'passed')) errors.push('Suite not run ' + suite)
}
for (const [guide, pattern, ...mapping] of workflows) {
  if (!guides[guide] || !(pattern instanceof RegExp) || pattern.global) errors.push('Invalid workflow ' + guide)
  checkMapping(guide + pattern, mapping)
}
// Check specific reviews before falling back to a heading. An ordinal cannot
// silently disappear, change its meaning or acquire two competing decisions.
const reviews = new Map()
for (const [keys, ...mapping] of [...core, ...classes, ...feats, ...gear, ...additional]) {
  if (!keys.length) throw Error('Empty passage review')
  checkMapping(keys[0], mapping)
  for (const key of keys) {
    if (reviews.has(key)) throw Error('Duplicate passage review ' + key)
    reviews.set(key, mapping)
  }
}
const reviewed = {}
const reviewedRows = []
const inheritedRows = []
const folder = 'apps/web/public/compendium/'
const actual = readdirSync(resolve(root, folder)).filter(f => /^guide-.*\.html$/.test(f)).sort()
if (actual.length !== 17 || actual.some(f => !guides[f.slice(6,-5)])) throw Error('Check guide inventory and build the compendium first.')
const clean = text => text.replace(/\s+/g, ' ').trim()
for (const file of actual) {
  const name = file.slice(6,-5)
  const html = read(folder + file)
  const body = html.slice(html.indexOf('<h1 ')).split(/<aside class="related"|<nav class="pagination"|<\/main>/)[0]
  const section = JSDOM.fragment(body)
  let anchor, title, ordinal, mapping
  const stack = []
  const routes = workflows.filter(([guide]) => name === guide)
  const headings = []
  const start = rows.length
  for (const el of section.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,tbody tr,dt,dd')) {
    if (el.closest('nav,aside,figure')) continue
    if (/^H[1-6]$/.test(el.tagName)) {
      anchor = name + '#' + el.id
      anchors.add(anchor)
      title = clean(el.textContent)
      headings.push(title)
      stack.length = Number(el.tagName[1]) - 1
      stack.push(title)
      mapping = undefined
      for (const heading of [...stack].reverse()) {
        const route = heading && routes.find(([,pattern]) => pattern.test(heading))
        if (route) { mapping = route.slice(2); break }
      }
      ordinal = 0
      continue
    }
    if (!anchor || el.matches('p.source') || el.closest('td') || el.parentElement?.closest('li')) continue
    const text = clean(el.tagName === 'TR' ? [...el.cells].map(c=>c.textContent).join(' | ') : el.textContent)
    if (!text) continue
    const id = anchor + '/' + ++ordinal
    const review = reviews.get(id)
    if (review) reviewed[id] = digest(text)
    const classification = review ?? mapping
    if (!classification || classification[0] === 'unverified') errors.push('Review unclassified passage ' + id)
    rows.push([id, name, title, text,
      ...(classification ?? ['unverified', guides[name], '', '']), file + '#' + anchor.split('#')[1]])
    if (review) reviewedRows.push(rows.at(-1))
    else inheritedRows.push(rows.at(-1))
  }
  if (rows.length === start) throw Error('Empty source ' + file)
  for (const [,pattern] of routes) {
    if (!headings.some(heading => pattern.test(heading))) errors.push('Unmatched guide heading ' + name + ' ' + pattern)
  }
  const items = rows.slice(start)
  inventory[name] = { passages: items.length, hash: digest(clean(section.textContent)),
    ...Object.fromEntries(statuses.map(state => [state,items.filter(row=>row[4] === state).length])) }
}
for (const id of reviews.keys()) if (!reviewed[id]) errors.push('Missing reviewed passage ' + id)
inventory.reviewed = reviewed
const rulings = new Map()
for (const line of read('docs/rules-adjudication-questions.md').split('\n')) {
  const match = /^\| ([A-Z]+-\d+\w*) \| (.*?) \| (.*) \|$/.exec(line)
  if (!match) continue
  const [,id,title,body] = match
  if (rulings.has(id)) throw Error('Duplicate ruling ' + id)
  rulings.set(id, [title,body])
}
if (!rulings.size) throw Error('No rulings found')
inventory.adjudications = Object.fromEntries([...rulings].map(([id,row])=>[id,digest(row.join('|'))]))
const byRuling = new Map()
const checkedCases = new Map()
for (const [id, guide, subject, path, source, module, file, pattern = id, decision = ''] of scenarios) {
  if (ids.has(id)) errors.push('Duplicate case ' + id)
  ids.add(id)
  if (!guides[guide] || !path || !source || !subject) errors.push('Incomplete case ' + id)
  const test = 'apps/web/src/' + file
  for (const f of [module, test]) if (!existsSync(resolve(root,f))) errors.push('Missing ' + f)
  if (!existsSync(resolve(root,test)) || !read(test).includes(pattern)) errors.push('Test missing ' + pattern)
  const matches = tests(test).filter(t=>t.fullName.includes(pattern))
  if (run && (!matches.length || matches.some(t=>t.status !== 'passed'))) errors.push('Missing or unsuccessful regression ' + id)
  for (const key of decision.split(' ').filter(Boolean)) {
    if (!rulings.has(key)) errors.push('Unknown ruling ' + key)
    if (!byRuling.has(key)) byRuling.set(key, [])
    byRuling.get(key).push(id)
  }
  rows.push([id,guide,subject,source + ' ' + decision,run && matches.length && matches.every(t=>t.status==='passed') ? 'tested' : 'unverified',path,module,test + ' / ' + pattern,''])
  checkedCases.set(id, rows.at(-1))
}
// Keep applicability separate from evidence. A passing scenario exercises
// the described workflow, while the rest of the passage may need a GM.
for (const id of Object.keys({ ...evidence, ...additionalEvidence })) {
  if (reviews.get(id)?.[0] !== 'partial') errors.push('Stale partial passage link ' + id)
}
for (const row of reviewedRows) {
  if (row[4] !== 'partial') continue
  const id = row[0]
  const cases = (additionalEvidence[id] ?? evidence[id])?.split(' ').filter(Boolean) ?? []
  if (!cases.length || new Set(cases).size !== cases.length) errors.push('Missing or duplicate passage evidence ' + id)
  for (const key of cases) if (!checkedCases.has(key)) errors.push('Unknown scenario ' + key + ' for ' + id)
  const checked = cases.map(key => checkedCases.get(key)).filter(Boolean)
  const passed = checked.length && checked.every(entry => entry[4] === 'tested')
  if (run && !passed) errors.push('Unverified workflow for ' + id)
  row[6] = [...new Set(checked.map(entry => entry[6]))].join(' | ')
  row[7] = checked.map(entry => entry[7]).join(' | ')
  row.push(cases.join(' '), passed ? 'tested' : 'unverified')
}
for (const id of Object.keys(adjudications)) if (!rulings.has(id)) errors.push('Obsolete ruling ' + id)
for (const [id,[title,body]] of rulings) {
  if (!adjudications[id]) { errors.push('Unclassified ruling ' + id); continue }
  checkMapping(id,adjudications[id])
  const [status,reason,code,test] = adjudications[id]
  const cases = byRuling.get(id) ?? []
  rows.push([id,'adjudication',title,body,status,[reason,...cases].join(' · '),code,test,'docs/rules-adjudication-questions.md'])
}
const encoded = JSON.stringify(inventory,null,2)+'\n'
const index = 'docs/rules-coverage.md'
const summary = coverageSummary(inventory,guides,scenarios,adjudications,statuses,reviewedRows)
if (process.argv.includes('--update') && !errors.length) writeFileSync(resolve(root,index),summary)
if (!existsSync(resolve(root,index)) || read(index) !== summary) errors.push('Review the matrix and run npm run coverage:update.')
if (process.argv.includes('--update') && !errors.length) writeFileSync(resolve(root,snapshot),encoded)
if (!existsSync(resolve(root,snapshot)) || read(snapshot) !== encoded) errors.push('Guides or adjudications changed. Review related cases then run npm run coverage:update and inspect the diff.')
const header = ['ID','Guide','Subject','Source or rule text','Status','Workflow or case IDs','Implementation','Test / name includes','Guide link','Regression cases','Scenario evidence']
const quote = s => '"' + (/^[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"','""') + '"'
for (const [filename, entries] of [['rules-coverage.csv', rows], ['reviewed-passages.csv', reviewedRows], ['inherited-passages.csv', inheritedRows]]) {
  writeFileSync(resolve(output, filename),'\ufeff'+[header,...entries].map(row=>header.map((_,i)=>quote(row[i] ?? '')).join(',')).join('\r\n'))
}
console.log(actual.length + ' guides, ' + anchors.size + ' headings, ' + (rows.length-ids.size-rulings.size) + ' passages, ' +
  rulings.size + ' rulings, ' + ids.size + ' cases. See reports/rules-coverage.csv')
if (errors.length) throw Error(errors.join('\n'))
