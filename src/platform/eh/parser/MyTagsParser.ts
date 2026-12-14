import type { EhMyTagItem, EhMyTagsPageData, EhMyTagSetOption } from '../../../../core/model/ehBrowse'
import { writeCachedWatchedTags } from '../../../../core/utils/watchedTagsCache'
import { parseNavLinks } from './ListPageParser'

function extractInlineCredentials(doc: Document): { apiUid?: string; apiKey?: string } {
  let apiUid: string | undefined
  let apiKey: string | undefined
  doc.querySelectorAll('script').forEach((s) => {
    const txt = s.textContent || ''
    const uidM = txt.match(/apiuid\s*=\s*(\d+)/)
    if (uidM) {
      apiUid = uidM[1]
    }
    const keyM = txt.match(/apikey\s*=\s*["']([^"']+)["']/)
    if (keyM) {
      apiKey = keyM[1]
    }
  })
  return { apiUid, apiKey }
}

export function parseMyTagsPage(doc: Document, locationHref: string): EhMyTagsPageData {
  let origin = 'https://e-hentai.org'
  let currentUrl: URL
  try {
    currentUrl = new URL(locationHref || doc.location?.href || origin)
    origin = currentUrl.origin
  } catch {
    currentUrl = new URL(`${origin}/mytags`)
  }
  const siteName: 'E-Hentai' | 'ExHentai' = currentUrl.hostname.includes('exhentai') ? 'ExHentai' : 'E-Hentai'
  const navLinks = parseNavLinks(doc, origin, currentUrl.pathname)

  const tagsetSelect = doc.querySelector(
    '#tagset_outer select, select[name="tagset"], select[onchange*="tagset"]'
  ) as HTMLSelectElement | null
  const tagsets: EhMyTagSetOption[] = []
  let currentTagset = currentUrl.searchParams.get('tagset') || '1'
  if (tagsetSelect) {
    Array.from(tagsetSelect.options).forEach((opt) => {
      if (opt.selected) {
        currentTagset = opt.value
      }
      tagsets.push({
        value: opt.value,
        label: (opt.textContent || `Tagset ${opt.value}`).trim(),
        active: opt.selected
      })
    })
  }

  const tagsetNameEl = doc.querySelector('#tagset_name, input[name="tagset_name"]') as HTMLInputElement | null
  const tagsetEnableEl = doc.querySelector('#tagset_enable, input[name="tagset_enable"]') as HTMLInputElement | null
  const tagsetColorEl = doc.querySelector('#tagset_color, input[name="tagset_color"]') as HTMLInputElement | null

  const tags: EhMyTagItem[] = []
  const watchedNames: string[] = []
  doc.querySelectorAll('#usertags_outer div[id^="usertag_"], div[id^="usertag_"]').forEach((row) => {
    if (!row.id || row.id === 'usertag_0') {
      return
    }
    const idMatch = row.id.match(/^usertag_(\d+)$/)
    if (!idMatch) {
      return
    }
    const id = idMatch[1]
    if (tags.some((t) => t.id === id)) {
      return
    }

    const tagNode = row.querySelector('.gt, .gtl, .gtw, a[href*="/tag/"]')
    const rawName = (tagNode?.getAttribute('title') || tagNode?.textContent || '').replace(/\s+/g, ' ').trim()
    if (!rawName) {
      return
    }
    const colonIdx = rawName.indexOf(':')
    const namespace = colonIdx > 0 ? rawName.slice(0, colonIdx).trim() : undefined
    const shortName = colonIdx > 0 ? rawName.slice(colonIdx + 1).trim() : rawName

    const watchEl = row.querySelector(`#tagwatch_${id}, input[id^="tagwatch_"], input[name^="tagwatch_"]`) as HTMLInputElement | null
    const hideEl = row.querySelector(`#taghide_${id}, input[id^="taghide_"], input[name^="taghide_"]`) as HTMLInputElement | null
    const colorEl = row.querySelector(`#tagcolor_${id}, input[id^="tagcolor_"], input[name^="tagcolor_"]`) as HTMLInputElement | null
    const weightEl = row.querySelector(`#tagweight_${id}, input[id^="tagweight_"], input[name^="tagweight_"]`) as HTMLInputElement | null

    const watched = Boolean(watchEl?.checked)
    const hidden = Boolean(hideEl?.checked)
    if (watched) {
      watchedNames.push(rawName.toLowerCase())
    }

    const encoded = encodeURIComponent(rawName).replace(/%20/g, '+').replace(/%3A/gi, ':')
    tags.push({
      id,
      name: rawName,
      namespace,
      shortName,
      url: `${origin}/tag/${encoded}`,
      watched,
      hidden,
      color: (colorEl?.value || '').trim(),
      weight: (weightEl?.value || '10').trim()
    })
  })

  writeCachedWatchedTags(watchedNames)
  const { apiUid, apiKey } = extractInlineCredentials(doc)

  return {
    siteName,
    pageTitle: doc.title || 'My Tags',
    tagsets,
    currentTagset,
    tagsetName: tagsetNameEl?.value || '',
    tagsetEnabled: tagsetEnableEl ? Boolean(tagsetEnableEl.checked) : true,
    tagsetColor: (tagsetColorEl?.value || '').trim(),
    tags,
    navLinks,
    hasForm: Boolean(doc.querySelector('#usertag_0, #usertags_outer, #tagname_new')),
    apiUid,
    apiKey
  }
}
