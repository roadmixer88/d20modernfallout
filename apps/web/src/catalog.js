import { useEffect, useState } from 'react'

function validReference(item) {
  const strings = values => Array.isArray(values) && values.every(value => typeof value === 'string')
  return (item?.entries == null || Array.isArray(item.entries) && item.entries.every(row => strings(row) && row.length === 2))
    && (item?.notes == null || strings(item.notes))
    && (item?.source?.citations == null || strings(item.source.citations))
}

export async function fetchCatalog(path, signal, validate) {
  const response = await fetch(path, { signal })
  if (!response.ok) throw new Error('Catalog request failed.')
  const { items } = await response.json()
  if (!Array.isArray(items) || !items.every(item => validReference(item) && validate(item))
    || new Set(items.map(item => item.id)).size !== items.length) {
    throw new Error('Catalog returned invalid data.')
  }
  return items
}

const idle = { status: 'idle', items: [] }
const loading = { status: 'loading', items: [] }

export function useCatalog(loadCatalog) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!loadCatalog) {
      setResult(null)
      return
    }
    const controller = new AbortController()

    async function load() {
      try {
        const items = await loadCatalog(controller.signal)
        if (!controller.signal.aborted) setResult({ status: 'ready', items })
      } catch {
        if (!controller.signal.aborted) setResult({ status: 'error', items: [] })
      }
    }

    load()
    return () => controller.abort()
  }, [loadCatalog, attempt])

  function retry() {
    setResult(null)
    setAttempt(attempt + 1)
  }

  const state = loadCatalog ? result ?? loading : idle
  return { ...state, retry }
}
