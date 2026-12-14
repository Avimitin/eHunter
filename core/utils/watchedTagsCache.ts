const WATCHED_TAGS_CACHE_KEY = 'ehunter:browse:watchedTagsCache'
const WATCHED_TAGS_SYNC_TTL_MS = 15 * 60 * 1000

interface WatchedTagsCachePayload {
  updatedAt: number
  tags: string[]
}

let inFlightSync: Promise<Set<string>> | null = null

export function readCachedWatchedTags(): Set<string> {
  try {
    const raw = window.localStorage.getItem(WATCHED_TAGS_CACHE_KEY)
    if (!raw) {
      return new Set()
    }
    const parsed = JSON.parse(raw) as Partial<WatchedTagsCachePayload>
    if (!Array.isArray(parsed.tags)) {
      return new Set()
    }
    return new Set(parsed.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))
  } catch {
    return new Set()
  }
}

export function writeCachedWatchedTags(tags: string[]): void {
  try {
    const unique = Array.from(new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean)))
    const payload: WatchedTagsCachePayload = {
      updatedAt: Date.now(),
      tags: unique
    }
    window.localStorage.setItem(WATCHED_TAGS_CACHE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage errors in private mode
  }
}

export async function syncWatchedTagsFromMyTagsIfNeeded(): Promise<Set<string>> {
  if (typeof window === 'undefined') {
    return new Set()
  }
  const hostname = window.location.hostname.toLowerCase()
  if (!hostname.endsWith('e-hentai.org') && !hostname.endsWith('exhentai.org')) {
    return readCachedWatchedTags()
  }

  try {
    const raw = window.localStorage.getItem(WATCHED_TAGS_CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WatchedTagsCachePayload>
      if (typeof parsed.updatedAt === 'number' && Date.now() - parsed.updatedAt < WATCHED_TAGS_SYNC_TTL_MS) {
        return readCachedWatchedTags()
      }
    }
  } catch {
    // Continue to refresh
  }

  if (inFlightSync) {
    return inFlightSync
  }

  inFlightSync = (async () => {
    try {
      const res = await window.fetch('/mytags', { credentials: 'include' })
      if (!res.ok) {
        return readCachedWatchedTags()
      }
      const html = await res.text()
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const rows = doc.querySelectorAll('div[id^="usertag_"]')
      const watched: string[] = []
      rows.forEach((row) => {
        if (row.id === 'usertag_0') {
          return
        }
        const id = row.id.replace('usertag_', '')
        const watchInput = row.querySelector(`#tagwatch_${id}, input[id^="tagwatch_"], input[name^="tagwatch_"]`) as HTMLInputElement | null
        if (!watchInput?.checked) {
          return
        }
        const tagNode = row.querySelector('.gt, .gtl, .gtw, a[href*="/tag/"]')
        const tagName = (tagNode?.getAttribute('title') || tagNode?.textContent || '').trim().toLowerCase()
        if (tagName) {
          watched.push(tagName)
        }
      })
      writeCachedWatchedTags(watched)
      return new Set(watched)
    } catch {
      return readCachedWatchedTags()
    } finally {
      inFlightSync = null
    }
  })()

  return inFlightSync
}
