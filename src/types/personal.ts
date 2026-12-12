// The user's own view of a show — kept in the browser next to the CSV, never written into it.
// A field is present only when set; an entry with nothing set doesn't exist.
export interface PersonalEntry {
  favorite?: true
  // 1–10 integers (½ to 5 stars)
  myRating?: number
  dropped?: true
  // ≤ PERSONAL_NOTES_MAX characters
  notes?: string
  // When the entry was last edited (ms) — the newer edit wins on import
  updatedAt: number
}

// Keyed by TV ID (canonical positive-integer string); a null-prototype object — read with lookup()
export type PersonalData = Readonly<Record<string, PersonalEntry>>

// What an edit changes: a field set to null / false / '' is cleared
export interface PersonalPatch {
  favorite?: boolean
  myRating?: number | null
  dropped?: boolean
  notes?: string
}

export const PERSONAL_NOTES_MAX = 2000

// The backup record (tvdash-personal-backup): last export, last reminder (ms; null = never) and
// whether the browser was already asked to keep storage
export interface BackupRecord {
  lastExportAt: number | null
  remindedAt: number | null
  persistAsked: boolean
}

export type MineFilter = 'favorites' | 'rated' | 'dropped' | 'notDropped'
