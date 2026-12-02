import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { message } from 'antd'
import type { PersonalData, PersonalPatch } from '../types/personal'
import {
  applyPatch,
  combinedEntry,
  combineNotes,
  mergeLoadedNotes,
  mergeNotes,
  mergePersonal,
  parseNotesById,
  parsePendingNotes,
  parsePersonal,
  splitNotes,
  withEntry,
  withNote,
  type NotesById,
  type StoredNote,
} from '../utils/personal'
import { lookup } from '../utils/lookup'
import {
  readNotesPendingRaw,
  readPersonalRaw,
  removeNotesPending,
  removePersonal,
  subscribePersonal,
  writeNotesPendingRaw,
  writePersonalRaw,
} from '../utils/settings'
import { clearNotes, readAllNotes, writeNote, writeNotes } from '../utils/notesStore'
import { PersonalContext, type PersonalValue } from './usePersonal'

// Notes are saved this long after typing stops (the latest value is in state, flushed on unmount /
// pagehide)
export const NOTES_SAVE_DELAY_MS = 500

const NOTES_CHANNEL = 'tvdash-notes'

// Where notes are stored this visit: IndexedDB once loaded + migrated; localStorage (inside
// tvdash-personal, the pre-0.4.74 format) when IndexedDB is unavailable or the move failed —
// then notes keep working exactly as before and the move is retried next visit; 'loading' until
// the IndexedDB read finished.
type NotesBackend = 'loading' | 'idb' | 'local'

// Owns the user's personal entries (favorite / own rating / dropped / notes per show). Marks live
// in localStorage (read synchronously — first paint has them), notes in IndexedDB (notesStore.ts).
// Consumers see the merged `entries`, or just `marks` (stable while only notes change — what lists,
// the Dashboard and Statistics read, so a note keystroke doesn't re-render them). Other tabs' changes apply live (storage event for marks, a
// BroadcastChannel for notes).
export function PersonalProvider({ children }: { children: ReactNode }) {
  // Initial split of what localStorage holds: marks + any notes still in the old format
  const [initial] = useState(() => splitNotes(parsePersonal(readPersonalRaw())))
  const [marks, setMarks] = useState<PersonalData>(initial.marks)
  // Old-format notes are shown at once (if IndexedDB never loads, that's still the user's data)
  const [notes, setNotes] = useState<NotesById>(initial.notes)
  const [notesLoaded, setNotesLoaded] = useState(false)
  const marksRef = useRef(marks)
  const notesRef = useRef(notes)
  const backendRef = useRef<NotesBackend>('loading')
  // Shows whose notes are waiting to be saved → their timers
  const pendingRef = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const channelRef = useRef<BroadcastChannel | null>(null)
  // Shows whose last note save failed (one message per show until a save succeeds)
  const failedRef = useRef(new Set<number>())
  const [messageApi, holder] = message.useMessage()

  const commitMarks = useCallback((next: PersonalData) => {
    marksRef.current = next
    setMarks(next)
  }, [])
  const commitNotes = useCallback((next: NotesById) => {
    notesRef.current = next
    setNotes(next)
  }, [])

  const cancelPending = useCallback((tvId: number) => {
    const timer = pendingRef.current.get(tvId)
    if (timer !== undefined) clearTimeout(timer)
    pendingRef.current.delete(tvId)
  }, [])

  // localStorage write of one show (read-merge-write: another tab's edit of a different show
  // survives). Notes go with it while they're stored there — 'local', and while 'loading' (old
  // format; the load moves them to IndexedDB afterwards).
  const saveLocal = useCallback((tvId: number) => {
    const stored = parsePersonal(readPersonalRaw())
    const key = String(tvId)
    const m = lookup(marksRef.current, key)
    const text = backendRef.current !== 'idb' ? lookup(notesRef.current, key)?.text : undefined
    const entry = m || text != null ? { ...m, ...(text != null ? { notes: text } : {}), updatedAt: m?.updatedAt ?? Date.now() } : null
    writePersonalRaw(withEntry(stored, tvId, entry))
  }, [])

  const saveNote = useCallback(async (tvId: number) => {
    cancelPending(tvId)
    if (backendRef.current !== 'idb') {
      saveLocal(tvId)
      return
    }
    const note = lookup(notesRef.current, String(tvId)) ?? null
    if (await writeNote(tvId, note)) {
      failedRef.current.delete(tvId)
      channelRef.current?.postMessage({ tvId, note })
    } else if (!failedRef.current.has(tvId)) {
      failedRef.current.add(tvId)
      messageApi.error("Couldn't save your note")
    }
  }, [cancelPending, saveLocal, messageApi])

  const update = useCallback((tvId: number, patch: PersonalPatch) => {
    const now = Date.now()
    const current = combinedEntry(marksRef.current, notesRef.current, tvId)
    const next = applyPatch(current, patch, now)
    const { notes: text, ...markPart } = next ?? { updatedAt: now }
    const marksChanged = Object.keys(patch).some(k => k !== 'notes')
    if (marksChanged) {
      const hasMarks = markPart.favorite || markPart.myRating != null || markPart.dropped
      commitMarks(withEntry(marksRef.current, tvId, hasMarks ? markPart : null))
      saveLocal(tvId)
    }
    if (patch.notes !== undefined) {
      commitNotes(withNote(notesRef.current, tvId, text != null ? { text, updatedAt: now } : null))
      cancelPending(tvId)
      pendingRef.current.set(tvId, setTimeout(() => void saveNote(tvId), NOTES_SAVE_DELAY_MS))
    }
  }, [commitMarks, commitNotes, cancelPending, saveLocal, saveNote])

  // Save every pending note now. On unload IndexedDB may not finish, so the pending notes are also
  // written synchronously to the small pending key (folded in on the next load).
  const flushAll = useCallback((unloading = false) => {
    const ids = [...pendingRef.current.keys()]
    if (unloading && ids.length && backendRef.current === 'idb') {
      const pending = parseNotesById(readNotesPendingRaw())
      for (const tvId of ids) {
        const note = lookup(notesRef.current, String(tvId))
        // A deleted note is recorded as an empty-text entry the loader treats as a deletion
        pending[String(tvId)] = note ?? { text: '', updatedAt: Date.now() }
      }
      writeNotesPendingRaw(pending)
    }
    for (const tvId of ids) void saveNote(tvId)
  }, [saveNote])

  // Load notes from IndexedDB and move old-format / pending notes there. Nothing is deleted from
  // localStorage until every write succeeded; any failure keeps notes in localStorage for this
  // visit ('local') and the move runs again next time.
  useEffect(() => {
    let active = true
    void (async () => {
      const stored = await readAllNotes()
      if (!active) return
      const pending = parsePendingNotes(readNotesPendingRaw())
      if (stored === null) {
        backendRef.current = 'local'
        commitNotes(mergeNotes(notesRef.current, pending.notes).notes)
        setNotesLoaded(true)
        return
      }
      const legacy = initial.notes
      // Notes typed since mount (field disabled while loading — normally none) win
      const { notes: merged, changed } = mergeLoadedNotes(stored, legacy, pending, notesRef.current)
      const written = await writeNotes(changed.map(key => [Number(key), lookup(merged, key) ?? null] as const))
      if (!active) return
      if (written) {
        backendRef.current = 'idb'
        if (Object.keys(legacy).length) {
          // Strip notes from localStorage (read-merge-write: another tab's mark edits survive)
          writePersonalRaw(splitNotes(parsePersonal(readPersonalRaw())).marks)
        }
        if (Object.keys(pending.notes).length || Object.keys(pending.deletions).length) removeNotesPending()
      } else {
        backendRef.current = 'local'
      }
      commitNotes(merged)
      setNotesLoaded(true)
    })()
    return () => {
      active = false
    }
  }, [initial, commitNotes])

  const importData = useCallback(async (incoming: PersonalData) => {
    flushAll()
    const current = combineNotes(splitNotes(parsePersonal(readPersonalRaw())).marks, notesRef.current)
    const { data, added, updated } = mergePersonal(current, incoming)
    const split = splitNotes(data)
    commitMarks(split.marks)
    if (backendRef.current === 'idb') {
      writePersonalRaw(split.marks)
      const { changed } = mergeNotes(notesRef.current, split.notes)
      commitNotes(split.notes)
      await writeNotes(changed.map(key => [Number(key), lookup(split.notes, key) ?? null] as const))
    } else {
      commitNotes(split.notes)
      writePersonalRaw(data)
    }
    return { added, updated }
  }, [commitMarks, commitNotes, flushAll])

  const clearAll = useCallback(async () => {
    for (const timer of pendingRef.current.values()) clearTimeout(timer)
    pendingRef.current.clear()
    removePersonal()
    removeNotesPending()
    commitMarks(parsePersonal({}))
    commitNotes(Object.create(null) as NotesById)
    await clearNotes()
  }, [commitMarks, commitNotes])

  // Other tabs, marks (and old-format notes while they're stored in localStorage): their saved
  // state wins, except a note still being typed here
  useEffect(() => subscribePersonal(raw => {
    const split = splitNotes(parsePersonal(raw))
    commitMarks(split.marks)
    if (backendRef.current !== 'idb') {
      const next = split.notes
      for (const tvId of pendingRef.current.keys()) {
        const mine = lookup(notesRef.current, String(tvId))
        if (mine) next[String(tvId)] = mine
        else delete next[String(tvId)]
      }
      commitNotes(next)
    }
  }), [commitMarks, commitNotes])

  // Other tabs, notes in IndexedDB
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const channel = new BroadcastChannel(NOTES_CHANNEL)
    channelRef.current = channel
    channel.onmessage = (e: MessageEvent<{ tvId: number; note: StoredNote | null }>) => {
      const { tvId, note } = e.data ?? {}
      if (typeof tvId !== 'number' || pendingRef.current.has(tvId)) return
      commitNotes(withNote(notesRef.current, tvId, note && typeof note.text === 'string' ? note : null))
    }
    return () => {
      channel.close()
      channelRef.current = null
    }
  }, [commitNotes])

  // Leaving the app must not drop the last notes: unmount (tests, StrictMode) doesn't run on a page
  // unload, so closing / reloading the tab within the save delay is covered by pagehide
  useEffect(() => {
    const onPageHide = () => flushAll(true)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      flushAll()
    }
  }, [flushAll])

  const entries = useMemo(() => combineNotes(marks, notes), [marks, notes])
  const value = useMemo(
    (): PersonalValue => ({ entries, marks, notesLoaded, update, importData, clearAll }),
    [entries, marks, notesLoaded, update, importData, clearAll],
  )
  return (
    <PersonalContext.Provider value={value}>
      {holder}
      {children}
    </PersonalContext.Provider>
  )
}

