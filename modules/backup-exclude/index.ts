import { requireOptionalNativeModule } from 'expo';

const native = requireOptionalNativeModule<{ exclude(uri: string): boolean; lowData(): boolean }>('BackupExclude');

/** Keeps a file or folder out of iCloud and computer backups. Does nothing where there is no such flag. */
export function excludeFromBackup(uri: string): boolean {
  try {
    return native?.exclude(uri) ?? false;
  } catch {
    return false;
  }
}

/** True when the phone is in Low Data Mode. Unknown counts as false. */
export function lowDataMode(): boolean {
  try {
    return native?.lowData() ?? false;
  } catch {
    return false;
  }
}
