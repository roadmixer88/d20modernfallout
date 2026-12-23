import { DiceText } from '../components/inline-roll.jsx'
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import './catalog-browser.css'

const pageSize = 24
const compare = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare

function normalize(value) {
  return value.toLowerCase().replace(/[-–—](?!\d)/g, ' ').replace(/[’']/g, '').replace(/\s+/g, ' ').trim()
}

export function ReferenceText({ item }) {
  return <>
    {item.entries?.length > 0 && <dl className="breakdown">
      {item.entries.map(([label, text], index) => (
        <div key={index}><dt>{label}</dt><dd><DiceText>{text}</DiceText></dd></div>
      ))}
    </dl>}
    {item.notes?.map((note, index) => <p key={index}><DiceText>{note}</DiceText></p>)}
    {item.source?.citations?.map(citation => <p className="source" key={citation}>{citation}</p>)}
  </>
}

export function CatalogBrowser({ catalog, title, noun, filters, name, subtitle, searchText, detail, related, refreshLabel }) {
  const [query, setQuery] = useState('')
  const [choices, setChoices] = useState({})
  const [selectedId, setSelectedId] = useState(null)
  const [trail, setTrail] = useState([])
  const [expanded, setExpanded] = useState(false)
  const neighbors = related?.get(selectedId) ?? []
  const [page, setPage] = useState(0)
  const search = useRef(null)
  const sectionHeading = useRef(null)
  const heading = useRef(null)
  const opener = useRef(null)
  const selected = catalog.items.find(item => item.id === selectedId)
  const facets = useMemo(() => filters.map(({ label, value }) => ({
    label, options: [...new Set(catalog.items.map(value).filter(Boolean))].sort(),
  })), [catalog.items, filters])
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

  function reload() {
    sectionHeading.current.focus()
    setPage(0)
    catalog.retry()
  }

  const refresh = refreshLabel && <button type="button" className="text-button" onClick={reload}>{refreshLabel}</button>

  return (
    <section className="panel catalog" aria-labelledby="section-heading">
      <h2 id="section-heading" ref={sectionHeading} tabIndex={-1}>{title}</h2>
      {catalog.status === 'loading' && <p role="status">Loading {title.toLowerCase()}…</p>}
      {catalog.status === 'error' && <>
        <p role="alert">{title} unavailable.</p>
        <button type="button" onClick={reload}>Retry</button>
      </>}
      {catalog.status === 'ready' && (!catalog.items.length
        ? <><p role="status">No {noun} published.</p>{refresh}</>
        : <>
          <div hidden={Boolean(selected)}>
            <div className="catalog-controls">
              <label>Search {noun}
                <input type="search" ref={search} value={query} onChange={event => {
                  setQuery(event.target.value)
                  setPage(0)
                }} />
              </label>
              {facets.map(({ label, options }) => (
                <label key={label}>{label}
                  <select value={choices[label] ?? ''} onChange={event => {
                    setChoices({ ...choices, [label]: event.target.value })
                    setPage(0)
                  }}>
                    <option value="">All</option>
                    {choices[label] && !options.includes(choices[label]) &&
                      <option disabled value={choices[label]}>{choices[label]} (unavailable)</option>}
                    {options.map(option =>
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
              {refresh}
            </div>
            <ul className="catalog-results">
              {visible.map(({ item }) => (
                <li key={item.id}>
                  <button type="button" onClick={event => {
                    opener.current = event.currentTarget
                    setSelectedId(item.id)
                  }}>
                    <strong>{name(item)}</strong>
                  </button>
                  <span><DiceText>{subtitle(item)}</DiceText></span>
                </li>
              ))}
            </ul>
          </div>
          {selected && <article>
            <div className="catalog-pages">
              <button type="button" className="text-button" onClick={() => {
                setTrail([])
                setExpanded(false)
                setSelectedId(null)
              }}>← Back to results</button>
              {trail.length > 0 && <button type="button" className="text-button" onClick={() => {
                setSelectedId(trail.at(-1))
                setExpanded(false)
                setTrail(trail.slice(0, -1))
              }}>← Back to previous rule</button>}
            </div>
            <h3 ref={heading} tabIndex={-1}>{name(selected)}</h3>
            {detail(selected)}
            {neighbors.length > 0 && <section aria-label="Related rules">
              <h4>Related rules</h4>
              <ul className="catalog-results">
                {neighbors.slice(0, expanded ? neighbors.length : 6).map(item => (
                  <li key={item.id}>
                    <button type="button" onClick={() => {
                      setTrail([...trail, selectedId])
                      setExpanded(false)
                      setSelectedId(item.id)
                    }}>
                      <strong>{name(item)}</strong>
                    </button>
                    <span><DiceText>{subtitle(item)}</DiceText></span>
                  </li>
                ))}
              </ul>
              {neighbors.length > 6 && <button type="button" className="text-button"
                aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? 'Show fewer rules' : 'Show all ' + neighbors.length + ' related rules'}
              </button>}
            </section>}
          </article>}
        </>)}
    </section>
  )
}
