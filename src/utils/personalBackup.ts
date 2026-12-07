import type { BackupRecord, PersonalData } from '../types/personal'
import { exportPersonal, parseBackupRecord } from './personal'
import { downloadBlob } from './download'
import { exportFileName } from './exportData'
import { readPersonalBackupRaw, writePersonalBackupRaw } from './settings'

// The backup record's storage side (pure parsing / status math: utils/personal.ts)
export const readBackupRecord = (): BackupRecord => parseBackupRecord(readPersonalBackupRaw())

// Read-merge-write: another tab's fields survive (unset fields are stored as null / false, which
// parseBackupRecord reads back the same)
export function patchBackupRecord(patch: Partial<BackupRecord>): void {
  writePersonalBackupRaw({ ...readBackupRecord(), ...patch })
}

// The one export path (Data panel, backup reminder): the JSON file, then the export time
export function downloadPersonalExport(entries: PersonalData, now: Date): void {
  downloadBlob(
    exportFileName('personal', now),
    'application/json',
    JSON.stringify(exportPersonal(entries, now), null, 2)
  )
  patchBackupRecord({ lastExportAt: now.getTime() })
}
