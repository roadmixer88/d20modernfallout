// Browsing still works with native details and anchors if scripts are disabled.
const narrow = matchMedia('(max-width: 52rem)')
const contents = document.querySelector('.contents')
const outline = contents.querySelector('.outline')
const scope = document.querySelector('.campaign-switch')
const approved = scope.getAttribute('aria-checked') === 'true'
const alternate = scope.getAttribute('href')
const preference = 'field-manual-2277.fallout-only'

// Respect explicit links to either edition. Only the directory entry uses
// the reader's preference, so shared links and Back stay predictable.
try {
  if (location.pathname.endsWith('/') && localStorage.getItem(preference) === 'true') {
    location.replace('approved.html' + location.search + location.hash)
  }
} catch { /* The edition's own links also work without browser storage. */ }

function updateScope() {
  // The browser may apply :target only after deferred scripts run.
  const section = document.getElementById(location.hash.slice(1)) ?? document.querySelector('main :target')
  const target = new URL(section?.dataset.alternate || alternate, location.href)
  const query = document.querySelector('#query')?.value
  if (query) target.searchParams.set('q', query)
  scope.href = target.href
}
scope.addEventListener('keydown', event => {
  if (event.key === ' ') {
    event.preventDefault()
    if (!event.repeat) scope.click()
  }
})
scope.addEventListener('click', () => {
  try { localStorage.setItem(preference, String(!approved)) } catch { /* Optional preference. */ }
})

function positionContents() {
  outline.open = !narrow.matches
  highlightSection()
}

function highlightSection() {
  updateScope()
  contents.querySelector('[aria-current="location"]')?.removeAttribute('aria-current')
  const current = [...contents.querySelectorAll('ul ul a')].find(a => a.hash === location.hash)
    || contents.querySelector('[aria-current="page"]')
  if (current && !current.hasAttribute('aria-current')) current.setAttribute('aria-current', 'location')
  if (current && outline.open) {
    const offset = current.getBoundingClientRect().top - contents.getBoundingClientRect().top
    contents.scrollTop += offset - contents.clientHeight / 4
  }
}

positionContents()
window.addEventListener('hashchange', highlightSection)
narrow.addEventListener('change', positionContents)
contents.addEventListener('click', event => {
  if (narrow.matches && event.target.closest('a[href^="#"]')) outline.open = false
})

// Only the landing page carries the heading index. The full, static contents
// remain available below the results and without JavaScript.
const lookup = document.querySelector('.lookup')
if (lookup) {
  const input = lookup.querySelector('input')
  const status = lookup.querySelector('[role="status"]')
  const results = document.querySelector('#matches')
  const normalize = text => text.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\d]+/gu, ' ').trim()
  const index = JSON.parse(document.querySelector('#rule-index').textContent)
  const entries = index.flatMap(([chapter, url, headings]) =>
    headings.map(([name, id], i) => ({
      name, key: normalize(name), href: i ? url + '#' + id : url,
      context: i ? headings[0][0] : chapter,
    })))

  function showResults() {
    updateScope()
    results.replaceChildren()
    status.textContent = ''
    const query = normalize(input.value)
    if (!query) return
    const rank = key => key === query ? 0 : key.startsWith(query) ? 1 : 2
    const found = entries.filter(entry => entry.key.includes(query))
    found.sort((a, b) => rank(a.key) - rank(b.key))
    const limit = 30
    status.textContent = found.length > limit ? `First ${limit} of ${found.length} matches`
      : found.length === 1 ? '1 match' : `${found.length} matches`
    for (const { name, href, context } of found.slice(0, limit)) {
      const item = document.createElement('li')
      const link = document.createElement('a')
      link.href = href
      link.textContent = name
      const source = document.createElement('small')
      source.textContent = context
      link.append(source)
      item.append(link)
      results.append(item)
    }
  }
  input.value = new URLSearchParams(location.search).get('q') ?? ''
  lookup.hidden = false
  input.addEventListener('input', showResults)
  window.addEventListener('pageshow', showResults)
}
