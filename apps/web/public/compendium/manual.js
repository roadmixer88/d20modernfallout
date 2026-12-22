const redirects = document.getElementById('destinations') || document.getElementById('bookmarks')
const targets = redirects && JSON.parse(redirects.textContent)
function followBookmark() {
  if (!targets) return
  let fragment = location.hash.slice(1)
  try { fragment = decodeURIComponent(fragment) } catch { /* Use the raw fragment. */ }
  const href = Object.hasOwn(targets, fragment) ? targets[fragment] : targets['']
  if (!href) return
  const target = new URL(href, location.href)
  target.search = location.search
  location.replace(target.href)
}
if (document.getElementById('destinations')) followBookmark()
else startManual()

function startManual() {
  // Browsing still works with native details and anchors if scripts are disabled.
  const narrow = matchMedia('(max-width: 52rem)')
  const contents = document.querySelector('.contents')
  const outline = contents.querySelector('.outline')
  const scope = document.querySelector('.campaign-switch')
  const approved = scope.getAttribute('aria-checked') === 'true'
  const alternate = scope.getAttribute('href')
  const preference = 'field-manual-2277.fallout-only'

  // Keep citations visible in print and when JavaScript is unavailable.
  const sourceToggle = document.querySelector('.source-toggle')
  if (sourceToggle && document.querySelector('main .source')) {
    const key = 'field-manual-2277.sources'
    function showSources(show) {
      document.body.classList.toggle('hide-sources', !show)
      sourceToggle.textContent = show ? 'Hide sources' : 'Show sources'
    }
    let visible = false
    try { visible = localStorage.getItem(key) === 'true' } catch { /* Optional preference. */ }
    showSources(visible)
    sourceToggle.hidden = false
    sourceToggle.addEventListener('click', () => {
      visible = !visible
      showSources(visible)
      try { localStorage.setItem(key, String(visible)) } catch { /* Session only. */ }
    })
  }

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
    const query = document.querySelector('#rule-index') && document.querySelector('#query').value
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
    followBookmark()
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
    const directory = document.querySelector('#rule-index')
    let origin
    const index = directory ? JSON.parse(directory.textContent) : [
      ['This guide', '', [...document.querySelectorAll('main :is(h1,h2,h3,h4,h5,h6)[id]')].map(node => {
        if (node.tagName === 'H2') origin = node.dataset.book
        return [node.textContent, node.id, origin, node.dataset.search]
      })],
    ]
    const entries = index.flatMap(([chapter, url, headings]) =>
      headings.map(([name, id, origin, terms], i) => ({
        name, key: normalize(name), terms: normalize(terms || ''), href: i || !url ? url + '#' + id : url,
        guide: !origin && (!url || url.startsWith('guide-')),
        context: [i ? headings[0][0] : chapter, origin, terms].filter(Boolean).join(' · '),
      })))

    function showResults() {
      updateScope()
      results.replaceChildren()
      status.textContent = ''
      const query = normalize(input.value)
      if (!query) return
      // Put a combined procedure before equally relevant source variants.
      const rank = ({ key, guide }) =>
        (key === query ? 0 : key.startsWith(query) ? 2 : 4) + (guide ? 0 : 1)
      const found = entries.filter(entry => entry.key.includes(query) || entry.terms.includes(query))
      found.sort((a, b) => rank(a) - rank(b))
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
    if (directory) input.value = new URLSearchParams(location.search).get('q') ?? ''
    lookup.hidden = false
    if (location.hash === '#query') input.focus()
    input.addEventListener('input', showResults)
    window.addEventListener('pageshow', showResults)
  }
}
