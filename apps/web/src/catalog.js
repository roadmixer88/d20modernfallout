import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

function validReference(item) {
  const strings = values => Array.isArray(values) && values.every(value => typeof value === 'string')
  return (item?.entries == null || Array.isArray(item.entries) && item.entries.every(row => strings(row) && row.length === 2))
    && (item?.notes == null || strings(item.notes))
    && (item?.source?.citations == null || strings(item.source.citations))
}

export async function fetchCatalog(path, signal, validate, cache = 'default') {
  const response = await fetch(path, { signal, cache })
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

// One validated result per sheet. Recheck freshness on entry, never midway
// through a level-up draft. The last reader releases an unfinished request.
export function createSharedCatalog() {
  const listeners = new Set()
  let snapshot = loading
  let expires = 0
  let pending

  function publish(value) {
    snapshot = value
    for (const listener of listeners) listener()
  }

  async function refresh(load) {
    pending?.abort()
    const controller = new AbortController()
    pending = controller
    publish(loading)
    try {
      const items = await load(controller.signal)
      if (controller.signal.aborted) return
      expires = Date.now() + 5 * 60_000
      publish({ status: 'ready', items })
    } catch {
      if (!controller.signal.aborted) publish({ status: 'error', items: [] })
    } finally {
      if (pending === controller) pending = undefined
    }
  }

  function subscribe(listener, load) {
    listeners.add(listener)
    if (listeners.size === 1 && (snapshot.status !== 'ready' || Date.now() >= expires)) refresh(load)
    return () => {
      listeners.delete(listener)
      if (listeners.size) return
      pending?.abort()
      pending = undefined
      if (snapshot.status !== 'ready') snapshot = loading
    }
  }

  return {
    subscribe, refresh,
    read: () => !listeners.size && Date.now() >= expires ? loading : snapshot,
  }
}

export function useSharedCatalog(shared, load, enabled = true) {
  const source = useMemo(() => shared ?? createSharedCatalog(), [shared, load])
  const subscribe = useCallback(listener => enabled ? source.subscribe(listener, load) : () => {},
    [enabled, source, load])
  const state = useSyncExternalStore(subscribe, enabled ? source.read : () => idle, () => idle)
  return { ...state, retry: () => source.refresh(load) }
}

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
