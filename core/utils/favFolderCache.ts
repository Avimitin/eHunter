const FAV_FOLDER_NAMES_KEY = 'ehunter:browse:favFolderNames'

export function readCachedFavFolderNames(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(FAV_FOLDER_NAMES_KEY)
    if (!raw) {
      return {}
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object') {
      return {}
    }
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      const val = typeof v === 'string' ? v.trim() : ''
      if (/^[0-9]$/.test(k) && val) {
        out[k] = val
      }
    }
    return out
  } catch {
    return {}
  }
}

export function writeCachedFavFolderNames(names: Record<string, string>): void {
  try {
    const existing = readCachedFavFolderNames()
    const merged: Record<string, string> = { ...existing }
    let changed = false
    for (const [k, v] of Object.entries(names)) {
      const cleaned = typeof v === 'string' ? v.trim() : ''
      if (/^[0-9]$/.test(k) && cleaned && merged[k] !== cleaned) {
        merged[k] = cleaned
        changed = true
      }
    }
    if (changed || Object.keys(existing).length === 0) {
      window.localStorage.setItem(FAV_FOLDER_NAMES_KEY, JSON.stringify(merged))
    }
  } catch {
    // Ignore storage quota errors
  }
}
