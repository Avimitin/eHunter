import type {
  EhFavFolderChip,
  EhGalleryCardItem,
  EhGalleryTag,
  EhListPageData,
  EhNavLink,
  EhPaginationLink,
  EhToplistBoard,
  EhToplistEntry
} from '../../../../core/model/ehBrowse'
import { readCachedFavFolderNames, writeCachedFavFolderNames } from '../../../../core/utils/favFolderCache'

export function isValidEhListDom(doc: Document): boolean {
  return Boolean(
    doc.querySelector('.itg, #searchbox, .searchnav, div.tdo, p.ip, p.iw, .nosel, #favform, form[action*="favorites.php"], div.ido')
  )
}

function detectSectionType(pathname: string): EhListPageData['sectionType'] {
  if (/^\/watched\/?$/i.test(pathname)) {
    return 'watched'
  }
  if (/^\/popular\/?$/i.test(pathname)) {
    return 'popular'
  }
  if (/^\/favorites\.php$/i.test(pathname)) {
    return 'favorites'
  }
  if (/^\/toplist\.php$/i.test(pathname)) {
    return 'toplist'
  }
  if (pathname === '/' || pathname === '') {
    return 'home'
  }
  return 'other'
}

function getSiteOrigin(doc: Document, locationHref: string): string {
  try {
    return new URL(locationHref || doc.location?.href || 'https://e-hentai.org/').origin
  } catch {
    return 'https://e-hentai.org'
  }
}

function normalizeUrl(raw: string | null | undefined, origin: string): string {
  if (!raw) {
    return ''
  }
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '#' || trimmed.startsWith('javascript:')) {
    return ''
  }
  try {
    return new URL(trimmed, origin).href
  } catch {
    return trimmed
  }
}

export function parseNavLinks(doc: Document, origin: string, currentPath: string): EhNavLink[] {
  const links: EhNavLink[] = []
  const anchors = doc.querySelectorAll('#nb a')
  anchors.forEach((a) => {
    const href = a.getAttribute('href') || ''
    const url = normalizeUrl(href, origin)
    const label = (a.textContent || '').replace(/\s+/g, ' ').trim()
    if (!url || !label) {
      return
    }
    let active = false
    let isExternal = false
    try {
      const parsed = new URL(url)
      isExternal = parsed.origin !== origin
      if (!isExternal) {
        if (parsed.pathname === '/' && currentPath === '/') {
          active = true
        } else if (parsed.pathname !== '/' && currentPath.startsWith(parsed.pathname)) {
          active = true
        }
      }
    } catch {
      // ignore URL parse issues
    }
    links.push({ label, url, active, isExternal })
  })
  return links
}

function parseCategoryClass(el: Element | null): string {
  if (!el) {
    return 'ct1'
  }
  const match = el.className.match(/\b(ct[0-9a])\b/i)
  return match ? match[1].toLowerCase() : 'ct1'
}

function parseRating(irEl: Element | null): { rating: number; estimated: boolean } {
  if (!irEl) {
    return { rating: 0, estimated: false }
  }
  const style = irEl.getAttribute('style') || ''
  const posMatch = style.match(/background-position:\s*(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/i)
  let rating = 0
  if (posMatch) {
    const x = parseFloat(posMatch[1])
    const y = parseFloat(posMatch[2])
    const base = 5 + x / 16
    const halfOffset = y <= -15 ? 0.5 : 0
    rating = Math.max(0, Math.min(5, Math.round((base - halfOffset) * 2) / 2))
  }
  const opacityMatch = style.match(/opacity:\s*([0-9.]+)/i)
  const opacity = opacityMatch ? parseFloat(opacityMatch[1]) : 1
  return {
    rating,
    estimated: Number.isFinite(opacity) && opacity < 0.9
  }
}

function parseImageSrc(img: Element | null, origin: string): { src: string; width?: number; height?: number } {
  if (!img) {
    return { src: '' }
  }
  const dataSrc = img.getAttribute('data-src')
  const rawSrc = img.getAttribute('src')
  const chosen =
    dataSrc && !dataSrc.startsWith('data:')
      ? dataSrc
      : rawSrc && !rawSrc.startsWith('data:')
        ? rawSrc
        : dataSrc || rawSrc || ''
  const src = normalizeUrl(chosen, origin)
  const style = img.getAttribute('style') || ''
  const wMatch = style.match(/width:\s*(\d+)px/i)
  const hMatch = style.match(/height:\s*(\d+)px/i)
  return {
    src,
    width: wMatch ? parseInt(wMatch[1], 10) : undefined,
    height: hMatch ? parseInt(hMatch[1], 10) : undefined
  }
}

function parsePageCountFromElements(container: Element): { count: number; text: string } {
  const candidates = container.querySelectorAll('.gl4c div, .gl5m div, .gl3e div, .gl5t div, .glthumb div, div')
  for (let i = 0; i < candidates.length; i++) {
    const text = (candidates[i].textContent || '').trim()
    const match = text.match(/^(\d+)\s+pages?$/i)
    if (match) {
      return {
        count: parseInt(match[1], 10) || 0,
        text
      }
    }
  }
  return { count: 0, text: '' }
}

function parseTagsFromCard(
  cardEl: Element,
  origin: string,
  isWatchedOnlyTagLayout: boolean
): {
  tags: EhGalleryTag[]
  watchedTags: EhGalleryTag[]
  language?: string
  isTranslated: boolean
} {
  const tags: EhGalleryTag[] = []
  const watchedTags: EhGalleryTag[] = []
  let language: string | undefined
  let isTranslated = false

  const tagNodes = cardEl.querySelectorAll('.gt, .gtl, .gtw')
  tagNodes.forEach((node) => {
    const titleAttr = (node.getAttribute('title') || '').trim()
    const labelText = (node.textContent || '').trim()
    const full = titleAttr || labelText
    if (!full) {
      return
    }
    const colonIdx = full.indexOf(':')
    const namespace = colonIdx > 0 ? full.slice(0, colonIdx).trim() : undefined
    const shortName = colonIdx > 0 ? full.slice(colonIdx + 1).trim() : full
    const weightClass: 'gt' | 'gtl' | 'gtw' = node.classList.contains('gtw')
      ? 'gtw'
      : node.classList.contains('gtl')
        ? 'gtl'
        : 'gt'
    const inlineStyle = (node.getAttribute('style') || '').trim()
    const isWatched =
      isWatchedOnlyTagLayout || Boolean(inlineStyle && /color|background|border/i.test(inlineStyle))

    if (namespace === 'language') {
      if (shortName.toLowerCase() === 'translated') {
        isTranslated = true
      } else if (!language && shortName.toLowerCase() !== 'rewrite') {
        language = shortName.charAt(0).toUpperCase() + shortName.slice(1)
      }
    }

    const encodedTag = encodeURIComponent(full).replace(/%20/g, '+').replace(/%3A/gi, ':')
    const parsedTag: EhGalleryTag = {
      full,
      label: labelText || shortName,
      namespace,
      url: `${origin}/tag/${encodedTag}`,
      weightClass,
      isWatched
    }
    tags.push(parsedTag)
    if (isWatched) {
      watchedTags.push(parsedTag)
    }
  })

  return { tags, watchedTags, language, isTranslated }
}

function parseGalleryItem(
  el: Element,
  origin: string,
  isWatchedOnlyTagLayout: boolean
): EhGalleryCardItem | null {
  const linkEl = el.querySelector('a[href*="/g/"]')
  if (!linkEl) {
    return null
  }
  const url = normalizeUrl(linkEl.getAttribute('href'), origin)
  const idMatch = url.match(/\/g\/(\d+)\/([0-9a-f]+)/i)
  if (!idMatch) {
    return null
  }
  const gid = idMatch[1]
  const token = idMatch[2]

  const titleEl = el.querySelector('.glink')
  const title = (titleEl?.textContent || linkEl.textContent || `Gallery #${gid}`).replace(/\s+/g, ' ').trim()

  const catEl = el.querySelector('.cn, .cs')
  const category = (catEl?.textContent || 'Misc').trim()
  const categoryClass = parseCategoryClass(catEl)
  const catOnclick = catEl?.getAttribute('onclick') || ''
  const catUrlMatch = catOnclick.match(/document\.location='([^']+)'/)
  const categoryUrl = catUrlMatch ? normalizeUrl(catUrlMatch[1], origin) : undefined

  const imgEl = el.querySelector('.glthumb img, .gl1e img, .gl3t img, img')
  const { src: coverUrl, width: coverWidth, height: coverHeight } = parseImageSrc(imgEl, origin)

  const postedEl = el.querySelector(`[id^="posted_${gid}"], [id^="posted_"], [id^="postedpop_"]`)
  const posted = (postedEl?.textContent || '').trim()
  const postedStyle = (postedEl?.getAttribute('style') || '').trim()
  const favTitle = (postedEl?.getAttribute('title') || '').trim()
  const isFavorited = Boolean(favTitle || /border-color|background-color/i.test(postedStyle))

  const irEl = el.querySelector('.ir')
  const { rating, estimated: ratingEstimated } = parseRating(irEl)

  const { count: pageCount, text: pageCountText } = parsePageCountFromElements(el)

  const uploaderAnchor = el.querySelector('a[href*="/uploader/"]')
  const uploader = (uploaderAnchor?.textContent || '').trim()
  const uploaderUrl = normalizeUrl(uploaderAnchor?.getAttribute('href'), origin)

  const torrentAnchor = el.querySelector('.gldown a[href]')
  const hasTorrents = Boolean(torrentAnchor)
  const torrentPopupUrl = torrentAnchor
    ? normalizeUrl(torrentAnchor.getAttribute('href'), origin)
    : undefined

  const { tags, watchedTags, language, isTranslated } = parseTagsFromCard(el, origin, isWatchedOnlyTagLayout)

  let rankText: string | undefined
  let rankScore: string | undefined
  const firstCell = el.tagName === 'TR' ? el.querySelector('td:first-child') : null
  if (firstCell && !firstCell.classList.contains('gl1c') && !firstCell.classList.contains('gl1m') && !firstCell.classList.contains('gl1e')) {
    const pEls = firstCell.querySelectorAll('p')
    const p0 = (pEls[0]?.textContent || '').trim()
    if (/^#\d+$/.test(p0)) {
      rankText = p0
      rankScore = (pEls[1]?.textContent || '').trim() || undefined
    }
  }

  return {
    gid,
    token,
    url,
    title,
    coverUrl,
    coverWidth,
    coverHeight,
    category,
    categoryClass,
    categoryUrl,
    posted,
    rating,
    ratingEstimated,
    pageCount,
    pageCountText: pageCountText || (pageCount > 0 ? `${pageCount} pages` : ''),
    uploader,
    uploaderUrl,
    hasTorrents,
    torrentPopupUrl,
    isFavorited,
    favoriteTitle: favTitle || undefined,
    favPopupUrl: `${origin}/gallerypopups.php?gid=${gid}&t=${token}&act=addfav`,
    tags,
    watchedTags,
    language,
    isTranslated,
    rankText,
    rankScore
  }
}

function parseToplistBoards(doc: Document, origin: string): EhToplistBoard[] {
  const boards: EhToplistBoard[] = []
  doc.querySelectorAll('div.tdo').forEach((boardEl) => {
    const headerLink = boardEl.querySelector('p a')
    const title = (headerLink?.textContent || '').trim()
    const url = normalizeUrl(headerLink?.getAttribute('href'), origin)
    if (!title || !url) {
      return
    }
    const entries: EhToplistEntry[] = []
    boardEl.querySelectorAll('tr').forEach((tr) => {
      const rank = (tr.querySelector('td.pso')?.textContent || '').trim()
      const link = tr.querySelector('td .tun a, a[href*="/g/"]')
      const entryTitle = (link?.textContent || '').trim()
      const entryUrl = normalizeUrl(link?.getAttribute('href'), origin)
      if (rank && entryTitle && entryUrl) {
        entries.push({ rank, title: entryTitle, url: entryUrl })
      }
    })
    boards.push({ title, url, entries })
  })
  return boards
}

function parseInlineScriptVars(doc: Document): { rangeurl?: string; mindate?: string; maxdate?: string } {
  const result: { rangeurl?: string; mindate?: string; maxdate?: string } = {}
  const scripts = doc.querySelectorAll('script')
  for (let i = 0; i < scripts.length; i++) {
    const text = scripts[i].textContent || ''
    if (!text.includes('rangeurl') && !text.includes('mindate')) {
      continue
    }
    const rMatch = text.match(/var\s+rangeurl\s*=\s*"([^"]*)"/)
    const minMatch = text.match(/var\s+mindate\s*=\s*"([^"]*)"/)
    const maxMatch = text.match(/var\s+maxdate\s*=\s*"([^"]*)"/)
    if (rMatch) result.rangeurl = rMatch[1]
    if (minMatch) result.mindate = minMatch[1]
    if (maxMatch) result.maxdate = maxMatch[1]
  }
  return result
}

function parseNumericPages(doc: Document, origin: string): EhPaginationLink[] {
  const pages: EhPaginationLink[] = []
  const tds = doc.querySelectorAll('table.ptt td, table.ptb td')
  tds.forEach((td) => {
    const a = td.querySelector('a')
    const label = (td.textContent || '').trim()
    if (!label) {
      return
    }
    const active = td.classList.contains('ptds')
    const disabled = td.classList.contains('ptdd')
    const href = a?.getAttribute('href') || ''
    const url = href && !disabled && !active ? normalizeUrl(href, origin) : undefined
    pages.push({ label, url, active, disabled })
  })
  // Deduplicate if both top table.ptt and bottom table.ptb exist
  if (pages.length > 0) {
    const half = Math.floor(pages.length / 2)
    if (doc.querySelector('table.ptt') && doc.querySelector('table.ptb') && half > 0) {
      return pages.slice(0, half)
    }
  }
  return pages
}

export function parseEhListPage(doc: Document, locationHref: string): EhListPageData {
  const origin = getSiteOrigin(doc, locationHref)
  let currentUrl: URL
  try {
    currentUrl = new URL(locationHref || doc.location?.href || `${origin}/`)
  } catch {
    currentUrl = new URL(`${origin}/`)
  }
  const siteName: 'E-Hentai' | 'ExHentai' = currentUrl.hostname.includes('exhentai') ? 'ExHentai' : 'E-Hentai'
  const params = currentUrl.searchParams

  const sectionType = detectSectionType(currentUrl.pathname)
  const navLinks = parseNavLinks(doc, origin, currentUrl.pathname)

  const form = doc.querySelector('#searchbox form, form[action*="favorites.php"]') as HTMLFormElement | null
  const hasSearchBox = Boolean(doc.querySelector('#searchbox, form[action*="favorites.php"]'))
  const actionUrl = normalizeUrl(form?.getAttribute('action'), origin) || `${origin}${currentUrl.pathname === '/favorites.php' ? '/favorites.php' : '/'}`
  const domFCats = (doc.querySelector('#f_cats') as HTMLInputElement | null)?.value
  const fCatsNum = parseInt(domFCats ?? params.get('f_cats') ?? '0', 10)
  const domQuery = (doc.querySelector('#f_search') as HTMLInputElement | null)?.value
  const query = domQuery ?? params.get('f_search') ?? ''

  const advSearch =
    Boolean(doc.querySelector('#advsearch')) || params.get('advsearch') === '1'
  const fSh =
    Boolean((doc.querySelector('input[name="f_sh"]') as HTMLInputElement | null)?.checked) ||
    params.get('f_sh') === 'on'
  const fSto =
    Boolean((doc.querySelector('input[name="f_sto"]') as HTMLInputElement | null)?.checked) ||
    params.get('f_sto') === 'on'
  const fSpf =
    (doc.querySelector('#f_spf') as HTMLInputElement | null)?.value ||
    params.get('f_spf') ||
    ''
  const fSpt =
    (doc.querySelector('#f_spt') as HTMLInputElement | null)?.value ||
    params.get('f_spt') ||
    ''
  const fSrdd =
    (doc.querySelector('#f_srdd') as HTMLSelectElement | null)?.value ||
    params.get('f_srdd') ||
    '0'
  const fSfl =
    Boolean((doc.querySelector('input[name="f_sfl"]') as HTMLInputElement | null)?.checked) ||
    params.get('f_sfl') === 'on'
  const fSfu =
    Boolean((doc.querySelector('input[name="f_sfu"]') as HTMLInputElement | null)?.checked) ||
    params.get('f_sfu') === 'on'
  const fSft =
    Boolean((doc.querySelector('input[name="f_sft"]') as HTMLInputElement | null)?.checked) ||
    params.get('f_sft') === 'on'
  const favCat = params.get('favcat') || 'all'

  // Favorite folder pills on /favorites.php
  const favFolders: EhFavFolderChip[] = []
  const cachedFavNames = readCachedFavFolderNames()
  const discoveredFavNames: Record<string, string> = {}
  doc.querySelectorAll('.nosel .fp').forEach((fp, idx) => {
    const onclick = fp.getAttribute('onclick') || ''
    const hrefMatch = onclick.match(/(?:document|window)\.location(?:\.href)?\s*=\s*['"]([^'"]+)['"]/)
    const anchorHref = fp.querySelector('a[href]')?.getAttribute('href') || ''
    let url = normalizeUrl(hrefMatch?.[1] || anchorHref, origin)
    const isAllChip = fp.classList.contains('fps')
    let folderFavCat = isAllChip ? 'all' : idx < 10 ? String(idx) : 'all'
    if (url) {
      try {
        folderFavCat = new URL(url).searchParams.get('favcat') || (isAllChip ? 'all' : folderFavCat)
      } catch {
        // ignore
      }
    } else if (isAllChip) {
      url = `${origin}/favorites.php`
    } else {
      url = `${origin}/favorites.php?favcat=${encodeURIComponent(folderFavCat)}`
    }

    let count = ''
    let label = ''
    if (isAllChip) {
      label = (fp.textContent || '').replace(/\s+/g, ' ').trim() || 'Show All Favorites'
    } else {
      const directDivs = Array.from(fp.children).filter((el) => el.tagName === 'DIV')
      count = directDivs.length >= 2 ? (directDivs[0].textContent || '').trim() : ''
      const nameDiv = [...directDivs.slice(1)]
        .reverse()
        .find((el) => (el.textContent || '').replace(/\s+/g, ' ').trim().length > 0)
      label =
        (nameDiv?.textContent || '').replace(/\s+/g, ' ').trim() ||
        (fp.querySelector('[title]')?.getAttribute('title') || '').replace(/\s+/g, ' ').trim() ||
        cachedFavNames[folderFavCat] ||
        `Favorites ${folderFavCat}`
      if (/^[0-9]$/.test(folderFavCat) && label) {
        discoveredFavNames[folderFavCat] = label
      }
    }

    if (label) {
      favFolders.push({
        favcat: folderFavCat,
        label,
        count,
        active: folderFavCat === favCat,
        url
      })
    }
  })
  if (Object.keys(discoveredFavNames).length > 0) {
    writeCachedFavFolderNames(discoveredFavNames)
  }

  // Parse gallery cards across Compact (gltc), Minimal (gltm), Extended (glte), and Thumbnail (gld)
  const items: EhGalleryCardItem[] = []
  const thumbGrid = doc.querySelector('.itg.gld')
  const isWatchedOnlyTagLayout = Boolean(doc.querySelector('.itg.gltm, .itg.gld'))
  if (thumbGrid) {
    thumbGrid.querySelectorAll('.gl1t').forEach((cardEl) => {
      const item = parseGalleryItem(cardEl, origin, isWatchedOnlyTagLayout)
      if (item) {
        items.push(item)
      }
    })
  } else {
    const rows = doc.querySelectorAll('table.itg tr')
    rows.forEach((tr) => {
      const item = parseGalleryItem(tr, origin, isWatchedOnlyTagLayout)
      if (item) {
        items.push(item)
      }
    })
  }

  const toplistBoards = parseToplistBoards(doc, origin)

  const headingEl = doc.querySelector('h1.ih, div.ido > h1')
  const rawHeading = (headingEl?.textContent || '').replace(/\s+/g, ' ').trim()
  const heading = /^E-Hentai Galleries:\s*The Free/i.test(rawHeading) ? '' : rawHeading
  const resultEl = doc.querySelector('.searchtext')
  const resultText = (resultEl?.textContent || '').replace(/\s+/g, ' ').trim()
  const ipEl = doc.querySelector('p.ip, p.iw')
  const emptyMessage = (ipEl?.textContent || '').replace(/\s+/g, ' ').trim()

  const firstEl = doc.querySelector('#ufirst, #dfirst') as HTMLAnchorElement | null
  const prevEl = doc.querySelector('#uprev, #dprev') as HTMLAnchorElement | null
  const nextEl = doc.querySelector('#unext, #dnext') as HTMLAnchorElement | null
  const lastEl = doc.querySelector('#ulast, #dlast') as HTMLAnchorElement | null
  const inlineVars = parseInlineScriptVars(doc)

  const cursorNav = {
    firstUrl: firstEl?.tagName === 'A' ? normalizeUrl(firstEl.getAttribute('href'), origin) : undefined,
    prevUrl: prevEl?.tagName === 'A' ? normalizeUrl(prevEl.getAttribute('href'), origin) : undefined,
    nextUrl: nextEl?.tagName === 'A' ? normalizeUrl(nextEl.getAttribute('href'), origin) : undefined,
    lastUrl: lastEl?.tagName === 'A' ? normalizeUrl(lastEl.getAttribute('href'), origin) : undefined,
    rangeBaseUrl: inlineVars.rangeurl || currentUrl.href,
    minDate: inlineVars.mindate || '2007-03-20',
    maxDate: inlineVars.maxdate,
    hasJumpSeek: Boolean(doc.querySelector('#ujumpbox, #djumpbox'))
  }

  const numericPages = toplistBoards.length === 0 ? parseNumericPages(doc, origin) : []

  return {
    siteName,
    sectionType,
    pageTitle: doc.title || siteName,
    heading,
    resultText,
    emptyMessage,
    navLinks,
    search: {
      hasSearchBox,
      actionUrl,
      query,
      fCats: Number.isFinite(fCatsNum) ? fCatsNum : 0,
      advSearch,
      fSh,
      fSto,
      fSpf,
      fSpt,
      fSrdd,
      fSfl,
      fSfu,
      fSft,
      favCat
    },
    favFolders,
    items,
    toplistBoards,
    cursorNav,
    numericPages
  }
}
