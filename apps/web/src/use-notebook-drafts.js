import { useRef } from 'react'

// The editor owns its live input. Keep a copy for each character so switching
// sections does not lose a draft or rerender the entire sheet on every key.
export function useNotebookDrafts(character, persist) {
  const drafts = useRef(new Map())
  const { id } = character
  return {
    noteDrafts: {
      read: () => drafts.current.get(id),
      remember: note => drafts.current.set(id, note),
    },
    forgetDraft: () => drafts.current.delete(id),
    saveNotebook: notebook => persist({ ...character, notebook, notes: '' }),
  }
}
