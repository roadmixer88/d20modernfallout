import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'

const pageSize = 24
const compare = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare

function normalize(value) {
  return value.toLowerCase().replace(/[-–—](?!\d)/g, ' ').replace(/[’']/g, '').replace(/\s+/g, ' ').trim()
}

export function ReferenceText({ item }) {
  return <>
    {item.entries?.length > 0 && <dl className="breakdown">
      {item.entries.map(([label, text], index) => (
        <div key={index}><dt>{label}</dt><dd>{text}</dd></div>
      ))}
    </dl>}
    {item.notes?.map((note, index) => <p key={index}>{note}</p>)}
    {item.source?.citations?.map(citation => <p className="source" key={citation}>{citation}</p>)}
  </>
}

export function CatalogBrowser({ catalog, title, noun, filters, name, subtitle, searchText, detail }) {
  const [query, setQuery] = useState('')
  const [choices, setChoices] = useState({})
  const [selectedId, setSelectedId] = useState(null)
  const [page, setPage] = useState(0)
  const search = useRef(null)
  const sectionHeading = useRef(null)
  const heading = useRef(null)
  const opener = useRef(null)
  const selected = catalog.items.find(item => item.id === selectedId)
  const index = useMemo(() => catalog.items.map(item => ({
    item, title: normalize(name(item)),
    text: normalize([name(item), subtitle(item), searchText(item), item.entries?.flat().join(' '),
      item.notes, item.source?.citations, ...filters.map(filter => filter.value(item))].join(' ')),
  })).sort((a, b) => compare(a.title, b.title)), [catalog.items, filters, name, subtitle, searchText])
  const phrase = normalize(query)
  const terms = phrase.split(' ')
  const results = index.filter(({ item, text }) =>
    filters.every(({ label, value }) => !choices[label] || choices[label] === value(item))
    && terms.every(term => text.includes(term)))
  if (phrase) {
    const rank = title => title === phrase ? 0 : title.startsWith(phrase) ? 1 : title.includes(phrase) ? 2 : 3
    results.sort((a, b) => rank(a.title) - rank(b.title))
  }
  const start = page * pageSize
  const visible = results.slice(start, start + pageSize)

  useLayoutEffect(() => {
    if (selected) heading.current.focus()
    else if (opener.current) {
      opener.current.focus()
      opener.current = null
    }
  }, [selected])

  function clear() {
    setPage(0)
    setQuery('')
    setChoices({})
    search.current.focus()
  }

  return (
    <section className="panel catalog" aria-labelledby="section-heading">
      <h2 id="section-heading" ref={sectionHeading} tabIndex={-1}>{title}</h2>
      {catalog.status === 'loading' && <p role="status">Loading {title.toLowerCase()}…</p>}
      {catalog.status === 'error' && <>
        <p role="alert">{title} unavailable.</p>
        <button type="button" onClick={() => {
          sectionHeading.current.focus()
          catalog.retry()
        }}>Retry</button>
      </>}
      {catalog.status === 'ready' && (!catalog.items.length
        ? <p role="status">No {noun} published.</p>
        : <>
          <div hidden={Boolean(selected)}>
            <div className="catalog-controls">
              <label>Search {noun}
                <input type="search" ref={search} value={query} onChange={event => {
                  setQuery(event.target.value)
                  setPage(0)
                }} />
              </label>
              {filters.map(({ label, value }) => (
                <label key={label}>{label}
                  <select value={choices[label] ?? ''} onChange={event => {
                    setChoices({ ...choices, [label]: event.target.value })
                    setPage(0)
                  }}>
                    <option value="">All</option>
                    {[...new Set(catalog.items.map(value).filter(Boolean))].sort().map(option =>
                      <option key={option}>{option}</option>)}
                  </select>
                </label>
              ))}
              <button type="button" onClick={clear}>Clear filters</button>
            </div>
            <div className="catalog-pages">
              <p className="status" role="status">{results.length
                ? `${start + 1}–${start + visible.length} of ${results.length} entries`
                : 'No matches. Try a different search or clear filters.'}</p>
              {results.length > pageSize && <>
                <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
                <button type="button" disabled={start + pageSize >= results.length} onClick={() => setPage(page + 1)}>Next</button>
              </>}
            </div>
            <ul className="catalog-results">
              {visible.map(({ item }) => (
                <li key={item.id}>
                  <button type="button" onClick={event => {
                    opener.current = event.currentTarget
                    setSelectedId(item.id)
                  }}>
                    <strong>{name(item)}</strong>
                    <span>{subtitle(item)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {selected && <article>
            <button type="button" className="text-button" onClick={() => setSelectedId(null)}>← Back to results</button>
            <h3 ref={heading} tabIndex={-1}>{name(selected)}</h3>
            {detail(selected)}
          </article>}
        </>)}
    </section>
  )
}
