import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import MarkdownIt from 'markdown-it'
import { chapters, artSubjects } from './manual-inventory.js'
import { manualArt, badgeArt } from './manual-art.js'
import { campaignChapters, campaignLabels, campaignPage } from './manual-campaign.js'

const sources = fileURLToPath(new URL('../docs/converted/', import.meta.url))
const destination = fileURLToPath(new URL('../apps/web/public/compendium/', import.meta.url))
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
  if (file === '../rules-pilot.md') return 'Core'
  if (file === 'drugs.md') return 'Wasteland'
  if (file.startsWith('future-tech-')) return 'Future Tech'
  const family = file.replace(/^d20-/, '').split('-')[0]
  return family[0].toUpperCase() + family.slice(1)
}

// Pass one builds the full set of destinations before resolving cross-book references.
function readPage(file, chapter, campaign) {
  const tokens = md.parse(campaign?.markdown ?? readFileSync(resolve(sources, file), 'utf8'), {})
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
  const origin = campaign || guide || file === '../fallout-ruleset.md' ? '' : sourceName(file)
  const title = headings[0].text + (origin ? ' · ' + origin : '')
  return { file, chapter, tokens, headings, communities, url, title, origin, ids, guide }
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
      if (level === 1) continue
      if (['class', 'feat', 'skill', 'perk', 'species', 'trait'].includes(kind)) {
        terms.set(text, page.url + '#' + id)
      }
      if (page.file === 'fallout-player-perks-classes.md' && text === 'Barter') {
        terms.set(text, page.url + '#' + id)
      }
      if (page.file.startsWith('core-skills-part-') && level === 2 && /^[A-Z][A-Za-z /]+(?: \(|$)/.test(text)) {
        const name = text.split(' (')[0]
        if (!/[a-z] [a-z]/.test(name)) terms.set(name, page.url + '#' + id)
      }
      if ((page.file === 'core-feats-part-1.md' && level === 3) ||
          (page.file === 'core-feats-part-2.md' && level === 2 && text !== 'Source differences')) {
        terms.set(text, page.url + '#' + id)
      }
    }
    for (const subject of artSubjects) {
      if (subject.file !== page.file || !subject.heading) continue
      const target = page.headings.find(h => h.text === subject.heading)
      if (target && !subject.title.startsWith('Past ')) {
        terms.set(subject.title, page.url + '#' + target.id)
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
        const href = resolveLink(child.attrGet('href'), page, byPath)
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
      const sections = entry.headings.filter(h => h.level === 2 || h.level === 3)
      const outline = sections.length ? list(sections.map(h => anchor('#' + h.id, h.text))) : ''
      return `<a aria-current="page" href="#main">${escape(entry.title)}</a>${outline}`
    })
    return `<details class="chapter"${chapter === page?.chapter ? ' open' : ''}>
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

function indexContent(book, approved) {
  const guides = book.flatMap(chapter => chapter.pages.filter(page => page.guide))
  const index = book.flatMap(chapter => chapter.pages.map(page => [
    chapter.title, page.url, page.headings.map((h, i) => [i ? h.text : page.title, h.id]).concat(page.communities),
  ]))
  return `<p class="eyebrow">${approved ? '2277 campaign reference' : 'All sources'}</p>
    <h1>Rules compendium</h1>
    ${approved ? '<p class="scope-note">Character prerequisites, faction access and campaign unlocks still apply.</p>' :
      '<p>Playing in 2277? Use <a href="fallout-ruleset.html">the campaign rules</a> when sources disagree. Turn on <strong>Fallout only</strong> to browse approved options.</p>'}
    <search class="lookup" hidden>
      <label for="query">Find a rule</label>
      <input type="search" id="query" placeholder="Try Survival, Knight or Barter" aria-controls="matches">
      <span role="status"></span>
      <ul id="matches"></ul>
    </search>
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
    ${book.map(chapter => `<section class="topic">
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

function publish(output, book, approved) {
  const home = approved ? 'approved.html' : 'index.html'
  const alternate = approved ? 'index.html' : 'approved.html'
  const pages = book.flatMap(chapter => chapter.pages)
  const byPath = new Map(pages.map(page => [resolve(sources, page.file), page]))
  const rules = glossary(pages)
  // Reverse the guides' explicit citations so a reader arriving at an
  // individual source can jump back to the comparison that uses it.
  const references = new Map()
  for (const guide of pages.filter(page => page.guide)) {
    for (const token of guide.tokens) {
      for (const link of token.children ?? []) {
        if (link.type !== 'link_open') continue
        const url = resolveLink(link.attrGet('href'), guide, byPath)?.split('#')[0]
        if (!url || url === guide.url) continue
        if (!references.has(url)) references.set(url, new Set())
        references.get(url).add(guide)
      }
    }
  }
  writeFileSync(join(output, home), layout(book, null, indexContent(book, approved), home, alternate))
  pages.forEach((page, i) => {
    const { number, title } = page.chapter
    const guides = page.origin && references.get(page.url)
    const content = `<div class="reading-tools">
      <a class="eyebrow" href="${home}#${page.chapter.id}">${number} / ${escape(title)}</a>
      ${page.guide ? anchor(home + '#guides', 'All guides') : ''}
      ${page.origin ? `<span>${escape(page.origin)}</span>` : ''}
      <a href="${home}#query">Find a rule</a>
      <button type="button" class="source-toggle" hidden>Show sources</button>
    </div>` +
      (guides ? `<nav class="guide-links" aria-label="Related guides">Compare rules · ${[...guides].map(g => anchor(g.url, g.title)).join(' · ')}</nav>` : '') +
      renderArticle(page, byPath, rules) + pager(pages[i - 1], pages[i + 1], home)
    writeFileSync(join(output, page.url), layout(book, page, content, home, alternate))
  })
}

// Pair by subject area before comparing names. A spell and a psionic power
// can share a name, as can a feat and a class (e.g. Negotiator).
const counterparts = {
  campaign: ['fallout-ruleset'],
  creation: ['guide-characters', 'guide-advancement', 'fallout-ruleset', 'core-character-generation', 'core-introduction-reviewed', 'core-character-resources', 'core-advancement-multiclass'],
  origins: ['fallout-character-creation'],
  occupations: ['core-occupations', 'future-starting-occupations-reviewed'],
  traits: ['fallout-player-traits'],
  core: ['core-class-rules-strong', 'core-basic-class-features', 'core-basic-class-tables', 'core-techie',
    'core-advanced-classes-part-1', 'core-advanced-classes-part-2', 'core-advanced-classes-part-3', 'core-advanced-classes-part-4'],
  prestige: ['fallout-player-perks-classes'],
  advanced: ['future-player-classes-part-1', 'future-player-classes-part-2', 'apocalypse-player-characters',
    'past-player-options', 'apocalypse-player-atomic-sunrise', 'apocalypse-player-plague-world'],
  talents: ['core-basic-class-features', 'fallout-player-perks-classes'],
  skills: ['guide-skills', 'core-skills-part-1', 'core-skills-part-2', 'core-skills-part-3', 'core-skill-table', 'fallout-player-perks-classes'],
  feats: ['core-feats-part-1', 'core-feats-part-2', 'apocalypse-player-characters'],
  perks: ['fallout-player-perks-classes'],
  starting: ['fallout-ruleset'],
  access: ['guide-trade', 'guide-machines', 'guide-space', 'fallout-ruleset'],
  gear: ['fallout-player-equipment', 'core-general-equipment'],
  protection: ['guide-armor', 'fallout-armor-vehicle-rules', 'past-armor', 'future-tech-armor'],
  chems: ['guide-health', 'drugs'],
  transport: ['guide-vehicles', 'core-equipment-capacity-vehicles', 'fallout-armor-vehicle-rules'],
  arms: ['fallout-player-equipment', 'core-equipment-part-2', 'core-equipment-part-3'],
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
      filtered.alternate ??= page.url
      page.alternate ??= filtered.url
      for (const h of page.headings) {
        const art = artSubjects.find(a => a.file === page.file && a.heading === h.text)
        const name = art?.title === 'Past Explorer' ? 'Expedition Explorer'
          : art?.title === 'Explorer' ? 'Ruins Explorer'
          : art?.title ?? (page.file.startsWith('core-skills-') ? h.text.split(' (')[0] : h.text)
        const match = records.get(name)
        if (!match || h.token.attrGet('data-alternate')) continue
        h.token.attrSet('data-alternate', filtered.url + '#' + match.id)
        if (!match.token.attrGet('data-alternate')) match.token.attrSet('data-alternate', page.url + '#' + h.id)
      }
    }
  }
}

export function buildCompendium(output = destination) {
  const full = chapters.map((entry, i) => {
    const chapter = { ...entry, number: number(i) }
    chapter.pages = entry.files.map(file => readPage(file, chapter))
    return chapter
  })
  const approved = campaignChapters().map((entry, i) => {
    const chapter = { ...entry, number: number(i) }
    chapter.pages = entry.pages.map((page, j) => readPage(page.file, chapter, campaignPage(page, chapter, j === 0)))
    return chapter
  })
  pairEditions(full, approved)
  mkdirSync(join(output, 'art'), { recursive: true })
  writeFileSync(join(output, 'art/badge.svg'), badgeArt)
  for (const subject of artSubjects) {
    writeFileSync(join(output, 'art', subject.id + '.svg'), manualArt(subject))
  }
  publish(output, full, false)
  publish(output, approved, true)
}

if (import.meta.main) buildCompendium()
