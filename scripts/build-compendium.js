import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import { annotateGenderRules } from './manual-gender.js'
import { topicSections, orderGuide } from './manual-topics.js'
import { chapters, artSubjects } from './manual-inventory.js'
import { manualArt, badgeArt } from './manual-art.js'
import { campaignChapters, campaignLabels, campaignPage } from './manual-campaign.js'

const sources = fileURLToPath(new URL('../docs/converted/', import.meta.url))
const destination = fileURLToPath(new URL('../apps/web/public/compendium/', import.meta.url))
const bookmarks = JSON.parse(readFileSync(new URL('./manual-bookmarks.json', import.meta.url), 'utf8'))
const md = new MarkdownIt() // Raw HTML disabled, including in unreviewed source notes.
const escape = md.utils.escapeHtml
const number = i => String(i + 1).padStart(2, '0')
const slug = text => text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-')
const anchor = (href, label) => `<a href="${escape(href)}">${escape(label)}</a>`
const list = items => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`

md.renderer.rules.table_open = (tokens, i) =>
  `<div class="table-wrap" role="region" tabindex="0" aria-label="${escape(tokens[i].meta)}"><table>\n`
md.renderer.rules.table_close = () => '</table></div>\n'

// Some converted tables use field names (e.g. survivalDC, dc20) as labels.
function columnLabel(text) {
  if (!/^[a-z][A-Za-z0-9]*$/.test(text) || /^d\d+$/.test(text)) return text
  return text.replace(/(?<=[a-z\d])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[a-z])(?=\d)/g, ' ')
    .replace(/^(dc|el|fx|cr)\b/, match => match.toUpperCase())
    .replace(/^./, letter => letter.toUpperCase())
}

// Keep variants distinguishable in search and navigation, with the topic first.
function sourceName(file) {
  if (file === '../fallout-ruleset.md') return '2277 campaign'
  if (file === '../rules-pilot.md') return 'Core'
  if (file === 'drugs.md') return 'Wasteland'
  if (file.startsWith('future-tech-')) return 'Future Tech'
  const family = file.replace(/^d20-/, '').split('-')[0]
  return family[0].toUpperCase() + family.slice(1)
}

// Pass one builds the full set of destinations before resolving cross-book references.
function readPage(file, chapter, campaign) {
  const tokens = md.parse(campaign?.markdown ?? annotateGenderRules(file, readFileSync(resolve(sources, file), 'utf8')), {})
  const headings = []
  const communities = []
  const ids = new Set(['main'])
  const subjects = campaign?.subjects ?? artSubjects.filter(subject => subject.file === file)
  const used = new Set()
  const url = basename(file, '.md') + '.html'

  tokens.forEach((token, i) => {
    if (token.type === 'heading_open') {
      const inline = tokens[i + 1]
      const entry = campaign && /^entry-(\d+)$/.exec(inline.content)
      const record = entry && campaign.records[Number(entry[1])]
      if (record) {
        // Insert catalog names as text, never as Markdown or HTML.
        inline.content = inline.children[0].content = record.name
        const { access, citation } = campaignLabels(record)
        tokens[i + 2].meta = (access ? `<p class="access">${escape(access)}</p>` : '') +
          (citation ? `<p class="source">${escape(citation)}</p>` : '')
      }
      const text = inline.content
      const base = record?.id ?? slug(text)
      let id = base
      for (let n = 1; ids.has(id); n++) id = `${base}-${n}`
      ids.add(id)
      token.attrSet('id', id)
      token.attrSet('tabindex', '-1')
      const heading = { text, id, level: Number(token.tag[1]), kind: record?.kind, token }
      headings.push(heading)
      for (const subject of subjects) {
        if (subject.cell || used.has(subject)) continue
        if (subject.heading ? subject.heading === text : token.tag === 'h1') {
          const close = tokens[i + 2]
          close.meta = (close.meta || '') + figure(subject, chapter, token.tag === 'h1')
          used.add(subject)
        }
      }
    }
    if (token.type === 'table_open') token.meta = headings.at(-1).text
    if (token.type === 'th_open') {
      token.attrSet('scope', 'col')
      const [label] = tokens[i + 1].children
      if (label?.type === 'text') label.content = columnLabel(label.content)
    }
    if (token.type === 'td_open' && tokens[i - 1].type === 'tr_open') {
      const icons = subjects.filter(s => s.cell && s.cell === tokens[i + 1].content && !used.has(s))
      if (icons.length) {
        // Faction names appear in table cells rather than section headings.
        // Give the entire row a stable destination for the heading lookup.
        const id = slug(icons[0].cell)
        if (ids.has(id)) throw new Error(`Duplicate faction anchor: ${id}`)
        ids.add(id)
        tokens[i - 1].attrSet('id', id)
        tokens[i - 1].attrSet('tabindex', '-1')
        communities.push([icons[0].cell, id])
        token.meta = `<span class="cell-art">${icons.map(icon => {
          used.add(icon)
          return `<img src="art/${icon.id}.svg" width="48" height="32" alt="" loading="lazy" title="${escape(icon.title)}">`
        }).join('')}</span>`
      }
    }
    // Only dedicated citation paragraphs can be toggled. Never hide rules
    // merely because they mention a page, table, or conflicting source.
    if (token.type === 'paragraph_open' && token.level === 0 &&
        tokens[i + 1].content.startsWith('Source: ')) {
      token.attrSet('class', 'source')
    }
  })
  for (const subject of subjects) {
    if (!used.has(subject)) throw new Error(`Missing art destination in ${file}: ${subject.heading || subject.cell}`)
  }
  const guide = file.startsWith('guide-')
  const origin = campaign || guide ? '' : sourceName(file)
  const title = headings[0].text + (origin ? ' · ' + origin : '')
  return { file, chapter, tokens, headings, communities, url, title, origin, ids, guide }
}

// Move each complete block into one topic. Keep the original page and
// fragment as the lookup key, even when another source uses the same title.
function combineTopics(book, inputs) {
  const guides = inputs.filter(page => page.guide)
  const topics = new Map(guides.map(page => [page.url.slice(6, -5), page]))
  const sources = inputs.filter(page => !page.guide)
  for (const source of sources) {
    source.targets = new Map()
    source.includedIn = new Set()
  }
  for (const { source, topic, start, end, headings } of topicSections(sources)) {
    const page = topics.get(topic)
    if (!page) throw new Error('Missing topic guide: ' + topic)
    const tokens = []
    const era = source.file.startsWith('future-player-gear-pl') && headings[0].level === 3
      ? source.headings.slice(0, source.headings.indexOf(headings[0])).findLast(h => h.level === 2)?.text
      : null
    const offset = (era ? 3 : 2) - Math.min(...headings.map(h => h.level))
    for (const [index, heading] of headings.entries()) {
      const { token, text } = heading
      const next = headings[index + 1]
      const block = source.tokens.slice(source.tokens.indexOf(token), next ? source.tokens.indexOf(next.token) : end)
      // A category whose children all moved to other topics (for example
      // equipment availability) now opens the guide's overview.
      if (headings.length === 1 && block.length === 3 && !block[2].meta && heading.level > 1) {
        source.targets.set(heading.id, page.url + '#' + page.headings[0].id)
        continue
      }
      // A heading whose entire body is a single guide link is a bookmark
      // for a merged rule. Keep its destination without another search hit.
      const link = block.length === 6 && !block[2].meta && block[3].type === 'paragraph_open'
        && block[4].content.match(/^\[[^\]]+\]\((guide-[\w-]+)\.md#([\w-]+)\)$/)
      if (link) {
        const target = topics.get(link[1].slice(6))
        if (!target?.ids.has(link[2])) throw new Error('Missing consolidated rule: ' + block[4].content)
        const href = target.url + '#' + link[2]
        source.targets.set(heading.id, href)
        if (heading.level === 1) source.targets.set('', href)
        continue
      }
      tokens.push(...block)
      for (const part of block) {
        if (part.type === 'inline') part.originalPage = source
      }
      const level = index === 0 ? 2 : Math.min(6, heading.level + offset)
      let id = heading.id
      // The original #vehicles bookmark belongs to the merged Fallout section.
      if (page.ids.has(id) || Object.hasOwn(bookmarks[page.url] ?? {}, id)) id = source.url.slice(0, -5) + '-' + id
      if (page.ids.has(id)) throw new Error('Duplicate topic anchor: ' + id)
      page.ids.add(id)
      source.targets.set(heading.id, page.url + '#' + id)
      if (heading.level === 1) source.targets.set('', page.url + '#' + id)
      token.attrSet('id', id)
      token.tag = block[2].tag = 'h' + level
      const origin = era ? source.origin + ' · ' + era : source.origin
      if (level === 2) token.attrSet('data-book', origin)
      page.headings.push({ text, id, token, level, origin })
    }
    for (const [name, id] of source.communities) {
      if (!tokens.some(token => token.type === 'tr_open' && token.attrGet('id') === id)) continue
      page.ids.add(id)
      page.communities.push([name, id])
      source.targets.set(id, page.url + '#' + id)
    }
    // Carry an article-wide citation into each guide that receives part of
    // the article. Leave section-specific citations alongside their rules.
    if (tokens.length && start && source.tokens[3]?.attrGet('class') === 'source'
        && !source.includedIn.has(topic)) {
      tokens.splice(3, 0, ...source.tokens.slice(3, 6))
    }
    if (tokens.length) source.includedIn.add(topic)
    page.tokens.push(...tokens)
  }
  for (const guide of guides) {
    orderGuide(guide)
    for (const [id, url] of Object.entries(bookmarks[guide.url] ?? {})) {
      const [file, target] = url.split('#')
      if (guide.ids.has(id) || !guides.find(g => g.url === file)?.ids.has(target)) {
        throw new Error('Invalid previous guide bookmark: ' + guide.url + '#' + id + ' → ' + url)
      }
    }
  }
  return book.map(chapter => ({
    ...chapter, pages: chapter.pages.filter(page => page.guide),
  })).filter(chapter => chapter.pages.length)
}

// Static hosts cannot see a URL fragment. Resolve old bookmarks in the
// browser, with a normal link for readers who disable JavaScript.
function writeRedirect(output, source) {
  const targets = JSON.stringify(Object.fromEntries(source.targets)).replaceAll('<', '\\u003c')
  writeFileSync(join(output, source.url), `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>${escape(source.title)}</title>
<script type="application/json" id="destinations">${targets}</script>
<script defer src="manual.js"></script>
<p>${anchor(source.targets.get(''), 'Open ' + source.title)}</p></html>`)
}

function figure(subject, chapter, opener) {
  return `<figure class="illustration">
    <img src="art/${subject.id}.svg" alt="" width="240" height="160"${opener ? '' : ' loading="lazy"'} decoding="async">
    <figcaption>Fig. ${chapter.number} / ${escape(subject.title)}</figcaption>
  </figure>\n`
}

for (const rule of ['heading_close', 'td_open']) {
  md.renderer.rules[rule] = (tokens, i, options, env, renderer) =>
    renderer.renderToken(tokens, i, options) + (tokens[i].meta || '')
}

// Use defined game terms only. Single-word skills such as Search are often
// ordinary verbs, so match capitalisation and link only once per section.
function glossary(pages) {
  const terms = new Map()
  for (const page of pages) {
    for (const { text, level, id, kind } of page.headings) {
      if (level === 1 || page.guide) continue
      const destination = page.targets?.get(id) ?? page.url + '#' + id
      if (['class', 'feat', 'skill', 'perk', 'species', 'trait'].includes(kind)) {
        terms.set(text, destination)
      }
      if (page.file === 'fallout-player-perks-classes.md' && text === 'Barter') {
        terms.set(text, destination)
      }
      if (page.file.startsWith('core-skills-part-') && level === 2 && /^[A-Z][A-Za-z /]+(?: \(|$)/.test(text)) {
        const name = text.split(' (')[0]
        if (!/[a-z] [a-z]/.test(name)) terms.set(name, destination)
      }
      if ((page.file === 'core-feats-part-1.md' && level === 3) ||
          (page.file === 'core-feats-part-2.md' && level === 2 && text !== 'Source differences')) {
        terms.set(text, destination)
      }
    }
    for (const subject of artSubjects) {
      if (subject.file !== page.file || !subject.heading) continue
      const target = page.headings.find(h => h.text === subject.heading)
      if (target && !subject.title.startsWith('Past ')) {
        terms.set(subject.title, page.targets?.get(target.id) ?? page.url + '#' + target.id)
      }
    }
  }
  const names = [...terms.keys()].sort((a, b) => b.length - a.length).map(name => RegExp.escape(name))
  return { terms, pattern: new RegExp(`(?<![\\w-])(?:${names.join('|')})(?![\\w-])`, 'g') }
}

// Resolve relative Markdown paths against the originating document. Repository
// notes and JSON files outside the book keep their text without a dead URL.
function resolveLink(href, page, byPath) {
  if (/^https?:\/\//.test(href)) return href
  const [path, fragment] = href.split('#')
  const target = path ? byPath.get(resolve(sources, page.file, '..', path)) : page
  if (!target) return null
  if (target.targets?.has(fragment ?? '')) return target.targets.get(fragment ?? '')
  if (!fragment) return target.url
  if (!target.ids.has(fragment)) throw new Error(`Unknown reference in ${page.file}: ${href}`)
  return (target === page ? '' : target.url) + '#' + fragment
}

function renderArticle(page, byPath, { terms, pattern }) {
  const related = new Map()
  const linked = new Set()
  let section
  for (const [i, token] of page.tokens.entries()) {
    if (token.type === 'heading_open') {
      section = page.url + '#' + token.attrGet('id')
      linked.clear()
    }
    if (token.type !== 'inline') continue
    const parent = page.tokens[i - 1]
    const prose = ['paragraph_open', 'td_open'].includes(parent.type) && !parent.attrGet('class')
    let insideLink = null
    for (const child of token.children) {
      if (child.type === 'link_open') {
        insideLink = child
        const href = resolveLink(child.attrGet('href'), token.originalPage ?? page, byPath)
        if (href) child.attrSet('href', href)
        else child.hidden = true
      }
      if (child.type === 'link_close') {
        child.hidden = insideLink.hidden
        insideLink = null
      }
      if (!prose || insideLink || child.type !== 'text') continue
      let html = ''
      let start = 0
      for (const match of child.content.matchAll(pattern)) {
        const text = match[0]
        const href = terms.get(text)
        if (href === section || linked.has(href)) continue
        // Avoid sending ordinary verbs and item labels like "Survival gear"
        // to single-word skills and feats.
        const next = child.content.slice(match.index + text.length)
        if (!text.includes(' ') && /^ [a-z]/.test(next) &&
            !/^ (checks?|ranks?|skill|feat|class|talent|or|and)\b/.test(next)) continue
        linked.add(href)
        html += escape(child.content.slice(start, match.index)) + anchor(href, text)
        start = match.index + text.length
        if (!href.startsWith(page.url + '#') && related.size < 5) related.set(href, text)
      }
      if (html) {
        child.type = 'html_inline'
        child.content = html + escape(child.content.slice(start))
      }
    }
  }
  const content = md.renderer.render(page.tokens, md.options, {})
  return content + (related.size ? `<aside class="related"><h2>See also</h2>${list([...related].map(([href, text]) => anchor(href, text)))}</aside>` : '')
}

function navigation(book, page) {
  const groups = book.map(chapter => {
    const links = chapter.pages.map(entry => {
      if (entry !== page) return anchor(entry.url, entry.title)
      const sections = entry.headings.filter(h => h.level === 2 || (!entry.guide && h.level === 3))
      const outline = sections.length ? list(sections.map(h =>
        anchor('#' + h.id, h.origin ? h.text + ' · ' + h.origin : h.text))) : ''
      return `<a aria-current="page" href="#main">${escape(entry.title)}</a>${outline}`
    })
    return `<details class="chapter"${chapter.id === page?.chapter.id ? ' open' : ''}>
      <summary><span class="number">${chapter.number}</span><span>${escape(chapter.title)}</span></summary>
      ${list(links)}
    </details>`
  })
  return `<nav class="contents" aria-label="Contents">
    <details class="outline" open><summary>Contents</summary>${groups.join('')}</details>
  </nav>`
}

function layout(book, page, content, home, alternate) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(page?.title ?? 'Contents')} · Field Manual 2277</title>
<link rel="icon" href="art/badge.svg">
<script src="../appearance.js"></script>
<link rel="stylesheet" href="../appearance.css">
<link rel="stylesheet" href="manual.css">
<script defer src="manual.js"></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to reading</a>
<header class="masthead">
  <a class="brand" href="${home}"><img src="art/badge.svg" alt="" width="80" height="80">Field Manual 2277</a>
  <span class="imprint">d20 Modern / Fallout</span>
  <a class="sheet-link" href="../">Character sheet</a>
  <a class="campaign-switch" role="switch" aria-checked="${home === 'approved.html'}" href="${page?.alternate ?? alternate}">Fallout only</a>
  <appearance-picker></appearance-picker>
</header>
<div class="layout">
  ${navigation(book, page)}
  <main id="main" tabindex="-1">${content}</main>
</div>
</body>
</html>
`
}

function lookup(label) {
  return `<search class="lookup" hidden>
      <label for="query">${label}</label>
      <input type="search" id="query" placeholder="Search section titles" aria-controls="matches">
      <span role="status"></span>
      <ul id="matches"></ul>
    </search>`
}

// Retain source anchors and titles while indexing the other edition's names.
const searchTerms = new Map([
  ['den-mother', 'Den Leader'], ['fallout.class.den-mother', 'Den Mother'],
  ['alpha-male', 'Pack Alpha'], ['fallout.class.alpha-male', 'Alpha Male'],
  ...['character-creation-at-a-glance', 'campaign.guide.character-creation-at-a-glance',
    'charm-talent-tree', 'core.talent.charm'].map(id => [id, 'Gender · Agender · Genderfluid · All genders']),
])

function indexContent(book, approved) {
  const guides = book.flatMap(chapter => chapter.pages.filter(page => page.guide))
  const index = book.flatMap(chapter => chapter.pages.map(page => [
    chapter.title, page.url, page.headings.map((h, i) => {
      const entry = [i ? h.text : page.title, h.id, h.origin]
      const terms = searchTerms.get(h.id)
      if (terms) {
        entry.push(terms)
        if (page.guide) h.token.attrSet('data-search', terms)
      }
      return entry
    }).concat(page.communities),
  ]))
  return `<p class="eyebrow">${approved ? '2277 campaign reference' : 'All sources'}</p>
    <h1>Rules compendium</h1>
    ${approved ? '<p class="scope-note">Character prerequisites, faction access and campaign unlocks still apply.</p>' :
      '<p>Playing in 2277? Use <a href="guide-campaign.html">the campaign rules</a> when sources disagree. Turn on <strong>Fallout only</strong> to browse approved options.</p>'}
    ${lookup('Find a rule')}
    ${approved ? `<nav class="quick-links" aria-label="Common tasks">
      ${anchor('approved-creation.html', 'Create a character')}
      ${anchor('approved-skills.html', 'Check a skill')}
      ${anchor('approved-starting.html', 'Choose equipment')}
      ${anchor('approved-encounters.html', 'Resolve combat')}
    </nav>` : `<nav class="topic guides" id="guides" aria-label="Common tasks">
      <h2>Rules by topic</h2>
      <p>Each guide brings the rules together across books and explains which version applies in 2277.</p>
      ${list(guides.map(page => anchor(page.url, page.title)))}
    </nav>`}
    <script type="application/json" id="rule-index">${JSON.stringify(index).replaceAll('<', '\\u003c')}</script>
    ${!approved ? '' : book.map(chapter => `<section class="topic">
      <h2 id="${chapter.id}">${chapter.number} / ${escape(chapter.title)}</h2>
      ${list(chapter.pages.filter(page => !page.guide).map(page => anchor(page.url, page.title)))}
    </section>`).join('')}`
}

function pager(previous, next, home) {
  return `<nav class="pager" aria-label="Reading order">
    <a class="prev" href="${previous?.url ?? home}">← ${escape(previous?.title ?? 'Contents')}</a>
    <a class="next" href="${next?.url ?? home}">${escape(next?.title ?? 'Contents')} →</a>
  </nav>`
}

function publish(output, book, approved, inputs = book.flatMap(chapter => chapter.pages)) {
  const home = approved ? 'approved.html' : 'index.html'
  const alternate = approved ? 'index.html' : 'approved.html'
  const pages = book.flatMap(chapter => chapter.pages)
  const byPath = new Map(inputs.map(page => [resolve(sources, page.file), page]))
  const rules = glossary(inputs)
  writeFileSync(join(output, home), layout(book, null, indexContent(book, approved), home, alternate))
  pages.forEach((page, i) => {
    const { number, title } = page.chapter
    const content = `<div class="reading-tools">
      <a class="eyebrow" href="${home}#${page.guide ? 'guides' : page.chapter.id}">${number} / ${escape(title)}</a>

      ${page.origin ? `<span>${escape(page.origin)}</span>` : ''}
      <a href="${home}#query">Find a rule</a>
      <button type="button" class="source-toggle" hidden>Show sources</button>
    </div>` +
      (bookmarks[page.url] ? `<script type="application/json" id="bookmarks">${JSON.stringify(bookmarks[page.url]).replaceAll('<', '\\u003c')}</script>` : '') +
      (page.guide ? lookup('Find a section in this guide') : '') +
      renderArticle(page, byPath, rules) + pager(pages[i - 1], pages[i + 1], home)
    writeFileSync(join(output, page.url), layout(book, page, content, home, alternate))
  })
}

// Pair by subject area before comparing names. A spell and a psionic power
// can share a name, as can a feat and a class (e.g. Negotiator).
const counterparts = {
  campaign: ['guide-campaign', 'fallout-ruleset'],
  creation: ['guide-characters', 'guide-advancement', 'fallout-ruleset', 'core-character-generation', 'core-introduction-reviewed', 'core-character-resources', 'core-advancement-multiclass'],
  origins: ['fallout-character-creation'],
  occupations: ['core-occupations', 'future-starting-occupations-reviewed'],
  traits: ['fallout-player-traits'],
  core: ['guide-classes', 'core-class-rules-strong', 'core-basic-class-features', 'core-basic-class-tables', 'core-techie',
    'core-advanced-classes-part-1', 'core-advanced-classes-part-2', 'core-advanced-classes-part-3', 'core-advanced-classes-part-4'],
  prestige: ['fallout-player-perks-classes'],
  advanced: ['future-player-classes-part-1', 'future-player-classes-part-2', 'apocalypse-player-characters',
    'past-player-options', 'apocalypse-player-atomic-sunrise', 'apocalypse-player-plague-world'],
  talents: ['core-basic-class-features', 'fallout-player-perks-classes'],
  skills: ['guide-skills', 'core-skills-part-1', 'core-skills-part-2', 'core-skills-part-3', 'core-skill-table', 'fallout-player-perks-classes'],
  feats: ['guide-feats', 'core-feats-part-1', 'core-feats-part-2', 'apocalypse-player-characters'],
  perks: ['fallout-player-perks-classes'],
  starting: ['fallout-ruleset'],
  access: ['guide-trade', 'guide-machines', 'guide-space', 'fallout-ruleset'],
  gear: ['guide-equipment', 'fallout-player-equipment', 'core-general-equipment'],
  protection: ['guide-armor', 'fallout-armor-vehicle-rules', 'past-armor', 'future-tech-armor'],
  chems: ['guide-health', 'drugs'],
  transport: ['guide-vehicles', 'core-equipment-capacity-vehicles', 'fallout-armor-vehicle-rules'],
  arms: ['guide-weapons', 'fallout-player-equipment', 'core-equipment-part-2', 'core-equipment-part-3'],
  encounters: ['guide-combat', 'fallout-ruleset', 'core-combat-basics', 'core-combat-actions', 'core-combat-part-3',
    'core-special-attacks-objects', 'core-player-hazards', 'core-vehicle-combat', 'apocalypse-player-ruins-trade'],
  tables: ['fallout-player-combat', 'core-basic-class-tables'],
  mutations: ['guide-mutations', 'apocalypse-player-hazards-mutations', 'future-player-mutations'],
  powers: ['core-player-fx-powers'],
}

function pairEditions(full, approved) {
  const sources = new Map(full.flatMap(c => c.pages).map(page => [page.url, page]))
  for (const filtered of approved.flatMap(c => c.pages)) {
    const records = new Map(filtered.headings.filter(h => h.kind).map(h => [h.text, h]))
    for (const key of counterparts[filtered.file.slice('approved-'.length, -3)]) {
      const page = sources.get(key + '.html')
      filtered.alternate ??= page.targets?.get('') ?? page.url
      page.alternate ??= filtered.url
      for (const h of page.headings) {
        if (h.origin) continue
        const art = artSubjects.find(a => a.file === page.file && a.heading === h.text)
        const name = art?.title === 'Past Explorer' ? 'Expedition Explorer'
          : art?.title === 'Explorer' ? 'Ruins Explorer'
          : art?.title ?? (page.file.startsWith('core-skills-') ? h.text.split(' (')[0] : h.text)
        const match = records.get(name)
        if (!match || h.token.attrGet('data-alternate')) continue
        h.token.attrSet('data-alternate', filtered.url + '#' + match.id)
        if (!match.token.attrGet('data-alternate')) match.token.attrSet('data-alternate', page.targets?.get(h.id) ?? page.url + '#' + h.id)
      }
    }
  }
}

export function buildCompendium(output = destination) {
  const original = chapters.map((entry, i) => {
    const chapter = { ...entry, number: number(i) }
    chapter.pages = entry.files.map(file => readPage(file, chapter))
    return chapter
  })
  const approved = campaignChapters().map((entry, i) => {
    const chapter = { ...entry, number: number(i) }
    chapter.pages = entry.pages.map((page, j) => readPage(page.file, chapter, campaignPage(page, chapter, j === 0)))
    return chapter
  })
  const inputs = original.flatMap(chapter => chapter.pages)
  const full = combineTopics(original, inputs)
  pairEditions(original, approved)
  mkdirSync(join(output, 'art'), { recursive: true })
  writeFileSync(join(output, 'art/badge.svg'), badgeArt)
  for (const subject of artSubjects) {
    writeFileSync(join(output, 'art', subject.id + '.svg'), manualArt(subject))
  }
  for (const source of inputs.filter(page => !page.guide)) writeRedirect(output, source)
  publish(output, full, false, inputs)
  publish(output, approved, true)
}

if (import.meta.main) buildCompendium()
