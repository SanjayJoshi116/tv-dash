import { createContext, useContext } from 'react'
import type { TvId } from '../types/series'
import type { PersonalData, PersonalPatch } from '../types/personal'

// Component-free (Fast Refresh keeps the context object), like useTvDataContext.ts

export interface PersonalValue {
  // Marks + notes per show (Show Detail, exports)
  entries: PersonalData
  // Favorite / my rating / dropped only — same object while only notes change, so lists, the
  // Dashboard and Statistics (which never show notes) don't re-render on a note keystroke
  marks: PersonalData
  // Notes come from IndexedDB a moment after the first render (marks are there at once)
  notesLoaded: boolean
  // Applies at once; marks saved at once, notes debounced per show (flushed on unmount / pagehide)
  update: (tvId: TvId, patch: PersonalPatch) => void
  // Merge an export: per show the newer edit wins. `exportedAt` (the file's export time) becomes
  // the last backup when the file covers what is stored (importedBackupTime)
  importData: (
    incoming: PersonalData,
    exportedAt?: number | null
  ) => Promise<{ added: number; updated: number }>
  // Delete every entry (the Data panel's "Delete my notes…")
  clearAll: () => Promise<void>
}

export const PersonalContext = createContext<PersonalValue | null>(null)

export function usePersonal(): PersonalValue {
  const ctx = useContext(PersonalContext)
  if (!ctx) throw new Error('usePersonal must be used within PersonalProvider')
  return ctx
}
