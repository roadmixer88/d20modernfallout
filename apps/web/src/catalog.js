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

export function useCatalog(loadCatalog) {
  const [state, setState] = useState({ status: 'loading', items: [] })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!loadCatalog) return
    const controller = new AbortController()

    async function load() {
      try {
        const items = await loadCatalog(controller.signal)
        if (!controller.signal.aborted) setState({ status: 'ready', items })
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error', items: [] })
      }
    }

    load()
    return () => controller.abort()
  }, [loadCatalog, attempt])

  function retry() {
    setState({ status: 'loading', items: [] })
    setAttempt(attempt + 1)
  }

  return { ...state, retry }
}
