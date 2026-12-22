import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { buildCompendium } from '../../../scripts/build-compendium.js'
import { chapters, artSubjects } from '../../../scripts/manual-inventory.js'

const source = fileURLToPath(new URL('../../../docs/converted/', import.meta.url))
const output = mkdtempSync(join(tmpdir(), 'field-manual-'))
const read = name => readFileSync(join(output, name), 'utf8')
const redirects = new Map()
const pages = new Map()
const searchIndex = html => JSON.parse(html.match(/id="rule-index">(.+?)<\/script>/)[1])

beforeAll(() => {
  buildCompendium(output)
  for (const name of readdirSync(output).filter(name => name.endsWith('.html'))) {
    const html = read(name)
    const redirect = html.match(/id="destinations">(.+?)<\/script>/)
    if (redirect) redirects.set(name, JSON.parse(redirect[1]))
    else pages.set(name, html)
  }
}, 30000)
afterAll(() => rmSync(output, { recursive: true, force: true }))

test('all converted rule extracts have a single entry in the book', () => {
  const files = chapters.flatMap(chapter => chapter.files)
  const extracts = readdirSync(source).filter(file => file.endsWith('.md') && file !== 'README.md')
  expect(files.filter(file => !file.startsWith('../')).sort()).toEqual(extracts.sort())
  const urls = files.map(file => basename(file, '.md') + '.html')
  const guides = urls.filter(url => url.startsWith('guide-'))
  expect([...redirects.keys()].sort()).toEqual(urls.filter(url => !guides.includes(url)).sort())
  expect(searchIndex(pages.get('index.html')).map(([, url]) => url)).toEqual(guides)
  for (const url of redirects.keys()) expect(read(url)).not.toContain('<main')
})

test('readers can find topics without navigating the original page layout', () => {
  for (const name of ['index.html', 'approved.html']) {
    const index = pages.get(name)
    expect(index).toContain('aria-label="Common tasks"')
    for (const [, , headings] of searchIndex(index)) {
      for (const [title] of headings) {
        expect(title).not.toMatch(/^(PDF (?:page|\d)|Reading order|Sidebar [—·])/i)
      }
    }
  }
  for (const [name, html] of pages) {
    const body = html.split('<main')[1].split('</main>')[0]
    const layout = body.match(/\b(?:left|right)[ -]column|column break|across the gutter|illustration caption|Docling/i)
    expect(layout?.[0], name).toBeUndefined()
  }
  const combat = pages.get('guide-combat.html')
  expect(combat).toContain('class="source-toggle"')
  expect(combat).toContain('<p class="source">Source: <em>d20 Modern Core Rulebook</em>, PDF pages 129–130.</p>')
  expect(combat).toContain('<p>Combatants start flat-footed.')
})

test('topic guides connect the original variants without publishing them in Fallout only', () => {
  const full = pages.get('index.html')
  const directory = full.split('id="guides"')[1].split('</nav>')[0]
  const guides = [...pages.keys()].filter(file => file.startsWith('guide-'))
  expect(guides).toContain('guide-health.html')
  for (const file of guides) {
    const article = pages.get(file).split('<main')[1].split('</main>')[0]
    expect(directory).toContain(`href="${file}"`)
    expect(searchIndex(full).some(([, url]) => url === file)).toBe(true)
    expect(article).toContain('class="source"')
    expect(article).toContain('2277')
    expect(pages.get('approved.html')).not.toContain(file)
  }
  for (const [file, id] of [
    ['core-player-web-enhancement-radiation', 'radiation-exposure'],
    ['fallout-player-combat', 'radiation'],
    ['future-player-environments', 'radiation-sickness'],
  ]) {
    expect(redirects.get(file + '.html')[id]).toMatch(/^guide-health\.html#/)
  }
  expect(redirects.get('fallout-player-combat.html')['']).toMatch(/^guide-combat\.html#/)
  expect(redirects.get('fallout-player-combat.html').radiation).toBe('guide-health.html#radiation-exposure')
  expect(redirects.get('fallout-player-perks-classes.html').barter).toBe('guide-trade.html#barter-and-trade-units')
  const radiation = pages.get('guide-health.html').split('<main')[1]
  expect(radiation.match(/>Radiation exposure<\/h\d>/gi)).toHaveLength(1)
  expect(radiation.match(/>Radiation sickness<\/h\d>/gi)).toHaveLength(1)
  expect(radiation).toContain('Where the radiation tables differ')
  expect(radiation).toContain('Light area, 1 day</td>\n<td>Mild</td>\n<td>Low</td>')
})

test('merged rules appear once, retain source differences and preserve guide bookmarks', () => {
  const combat = pages.get('guide-combat.html')
  expect(combat).toContain('Pinned and helpless defenders')
  expect(combat).toContain('Randomize the grappler struck')
  expect(combat).toContain('Treat Dexterity as 0 (−5)')
  expect(combat).not.toContain('>Suppressing or covering fire</h')
  const health = pages.get('guide-health.html')
  expect(health.match(/>Lassa Fever[^<]*<\/h\d>/g)).toHaveLength(1)
  const previous = JSON.parse(combat.match(/id="bookmarks">(.+?)<\/script>/)[1])
  expect(previous['suppressing-or-covering-fire']).toBe('guide-combat.html#burst-fire-autofire-and-suppression')
  expect(redirects.get('future-player-mecha.html')['mecha-jockey-advanced-class']).toMatch(/^guide-classes\.html#/)
})

test('section links and inter-book references resolve to unique targets', () => {
  const ids = new Map()
  for (const [name, html] of pages) {
    const targets = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1])
    ids.set(name, new Set(targets))
    expect(ids.get(name).size, name).toBe(targets.length)
  }
  const broken = []
  for (const [name, html] of pages) {
    for (const [, href] of html.matchAll(/(?:<a [^>]*href|data-alternate)="([^"]+)"/g)) {
      if (href === '../' || /^https?:/.test(href)) continue
      const [file, fragment] = href.split('#')
      const targets = ids.get(file || name)
      if (!targets || (fragment && !targets.has(fragment))) broken.push([name, href])
    }
  }
  for (const name of ['index.html', 'approved.html']) {
    for (const [, file, entries] of searchIndex(pages.get(name))) {
      const targets = ids.get(file)
      if (!targets) broken.push([name, file])
      // The first result links to the page itself, subsequent ones to headings.
      for (const [, fragment] of entries.slice(1)) {
        if (!targets?.has(fragment)) broken.push([name, file + '#' + fragment])
      }
    }
  }
  for (const [name, targets] of redirects) {
    expect(targets[''], name).toBeTruthy()
    for (const href of Object.values(targets)) {
      const [file, fragment] = href.split('#')
      if (!ids.get(file)?.has(fragment)) broken.push([name, href])
    }
  }
  expect(broken).toEqual([])
  const ruins = pages.get('guide-skills.html')
  expect(ruins).toContain('href="guide-skills.html#survival">Survival</a> check')
  expect(ruins).toContain('<th scope="col">')
})

test('Fallout only isolates approved entries, search, navigation and conditional access', () => {
  const full = pages.get('index.html')
  const filtered = pages.get('approved.html')
  expect(full).toContain('aria-checked="false" href="approved.html"')
  expect(filtered).toContain('aria-checked="true" href="index.html"')
  const headings = html => searchIndex(html)
    .flatMap(([, , entries]) => entries.map(([name]) => name))
  const all = headings(full)
  const allowed = headings(filtered)
  for (const name of ['Dogfighter', 'Weren', 'Mage', 'Space Monkey', 'Xenophile']) {
    expect(all).toContain(name)
    expect(allowed).not.toContain(name)
  }
  for (const name of ['Survival', 'Ruins Explorer', 'Expedition Explorer', 'Knight', 'Lawbringer']) {
    expect(allowed).toContain(name)
  }
  expect(pages.get('approved-advanced.html')).toContain('Faction membership required')
  expect(pages.get('approved-powers.html')).toContain('Progression unlock required')
  expect(pages.get('guide-skills.html')).toContain('data-alternate="approved-skills.html#core.skill.survival"')
  for (const [name, html] of pages) {
    if (!name.startsWith('approved')) continue
    const links = html.split('<div class="layout">')[1].matchAll(/<a [^>]*href="([^"]+)"/g)
    const leaks = [...links].filter(([, href]) => !/^(#|approved)/.test(href))
    expect(leaks, name).toEqual([])
  }
})

test('each subject has one distinct drawing placed on its assigned page', () => {
  const drawings = new Set()
  const html = [...pages].filter(([name]) => name.startsWith('guide-')).map(([, body]) => body).join('')
  for (const { id } of artSubjects) {
    const path = 'art/' + id + '.svg'
    expect(html.split('src="' + path + '"').length, path).toBe(2)
    const svg = read(path)
    expect(svg).toContain('<svg ')
    expect(svg).not.toMatch(/undefined|NaN|<script/)
    expect(drawings.has(svg), path).toBe(false)
    drawings.add(svg)
  }
})

test('gender rulings appear at the point of use in both manual modes', () => {
  for (const file of ['guide-characters.html', 'approved-creation.html']) {
    expect(pages.get(file)).toContain('Agender, Genderfluid')
    expect(pages.get(file)).toContain('All genders for half')
  }
  for (const file of ['guide-classes.html', 'approved-talents.html']) {
    expect(pages.get(file)).toContain('Charm (Genderfluid)')
    expect(pages.get(file).replace(/<[^>]+>/g, '')).toContain('Favor, Captivate and Ambassador')
  }
  for (const file of ['guide-skills.html', 'approved-skills.html']) {
    expect(pages.get(file)).toContain('No penalty for sex or gender')
  }
  for (const file of ['guide-mutations.html', 'approved-powers.html']) {
    expect(pages.get(file)).toContain('equally useful public clue')
  }
  const prestige = pages.get('approved-prestige.html')
  expect(prestige).toContain('Den Leader')
  expect(prestige).toContain('Pack Alpha')
  expect(prestige).not.toMatch(/(?:Female|Male) Deathclaw/)
})

test('both manual indexes resolve campaign terminology and printed class names to stable anchors', () => {
  for (const home of ['index.html', 'approved.html']) {
    const entries = searchIndex(pages.get(home)).flatMap(([, file, headings]) =>
      headings.map(([name, id, , terms]) => ({ file, id, name, terms })))
    const approved = home === 'approved.html'
    for (const [target, queries] of [
      [approved ? 'core.talent.charm' : 'charm-talent-tree', ['Gender', 'Agender', 'Genderfluid', 'All genders']],
      [approved ? 'campaign.guide.character-creation-at-a-glance' : 'character-creation-at-a-glance', ['Agender', 'Genderfluid']],
      [approved ? 'fallout.class.den-mother' : 'den-mother', ['Den Leader', 'Den Mother']],
      [approved ? 'fallout.class.alpha-male' : 'alpha-male', ['Pack Alpha', 'Alpha Male']],
    ]) {
      const entry = entries.find(item => item.id === target)
      for (const query of queries) expect(entry.name + ' ' + entry.terms).toContain(query)
      if (!approved) expect(pages.get(entry.file)).toContain('data-search="' + entry.terms + '"')
    }
  }
})
