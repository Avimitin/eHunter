import { ThumbMode } from '../../../../core/model/model'
import type {
  EhGalleryComment,
  EhGalleryDetailData,
  EhGalleryMetaRow,
  EhGalleryPreviewThumb,
  EhGalleryTag,
  EhGalleryTagGroup,
  EhPaginationLink
} from '../../../../core/model/ehBrowse'
import { parseNavLinks } from './ListPageParser'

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

function parseCover(doc: Document, origin: string): { url: string; width: number; height: number } {
  const divEl = doc.querySelector('#gd1 > div')
  const imgEl = doc.querySelector('#gd1 img')
  let url = ''
  let width = 250
  let height = 350

  if (divEl) {
    const style = divEl.getAttribute('style') || ''
    const urlMatch = style.match(/url\((['"]?)([^'")]+)\1\)/i)
    if (urlMatch) {
      url = normalizeUrl(urlMatch[2], origin)
    }
    const wMatch = style.match(/width:\s*(\d+)px/i)
    const hMatch = style.match(/height:\s*(\d+)px/i)
    if (wMatch) width = parseInt(wMatch[1], 10) || width
    if (hMatch) height = parseInt(hMatch[1], 10) || height
  }

  if (!url && imgEl) {
    url = normalizeUrl(imgEl.getAttribute('src'), origin)
  }

  return { url, width, height }
}

function parseTagGroups(doc: Document, origin: string): EhGalleryTagGroup[] {
  const groups: EhGalleryTagGroup[] = []
  const rows = doc.querySelectorAll('#taglist table tr')
  rows.forEach((tr) => {
    const nsCell = tr.querySelector('td.tc')
    const namespace = (nsCell?.textContent || '').replace(/:\s*$/, '').trim() || 'misc'
    const tags: EhGalleryTag[] = []
    tr.querySelectorAll('.gt, .gtl, .gtw').forEach((tagDiv) => {
      const a = tagDiv.querySelector('a')
      const label = (a?.textContent || tagDiv.textContent || '').trim()
      if (!label) {
        return
      }
      const divId = tagDiv.getAttribute('id') || ''
      const idTag = divId.startsWith('td_') ? divId.slice(3).replace(/_/g, ' ') : ''
      const full = idTag || `${namespace}:${label}`
      const href = a?.getAttribute('href') || ''
      const url =
        normalizeUrl(href, origin) ||
        `${origin}/tag/${encodeURIComponent(full).replace(/%20/g, '+').replace(/%3A/gi, ':')}`
      const weightClass: 'gt' | 'gtl' | 'gtw' = tagDiv.classList.contains('gtw')
        ? 'gtw'
        : tagDiv.classList.contains('gtl')
          ? 'gtl'
          : 'gt'
      tags.push({
        full,
        label,
        namespace,
        url,
        weightClass
      })
    })
    if (tags.length > 0) {
      groups.push({ namespace, tags })
    }
  })
  return groups
}

function parsePageNumber(readerUrl: string, titleText: string, fallbackIndex: number): number {
  const urlMatch = readerUrl.match(/-(\d+)\/?$/)
  if (urlMatch) {
    return parseInt(urlMatch[1], 10)
  }
  const titleMatch = titleText.match(/^Page\s+(\d+)/i)
  if (titleMatch) {
    return parseInt(titleMatch[1], 10)
  }
  return fallbackIndex + 1
}

function parsePreviewThumbs(doc: Document, origin: string): EhGalleryPreviewThumb[] {
  const gdt = doc.querySelector('#gdt')
  if (!gdt) {
    return []
  }
  const thumbs: EhGalleryPreviewThumb[] = []

  // Format 1: Modern direct <a href="/s/..."><div style="width:..;height:..;background:transparent url(..) -Xpx 0 ..."></div></a> or <img ...>
  const directLinks = gdt.querySelectorAll(':scope > a[href*="/s/"]')
  if (directLinks.length > 0) {
    directLinks.forEach((a, idx) => {
      const readerUrl = normalizeUrl(a.getAttribute('href'), origin)
      const innerDiv = a.querySelector('div')
      const img = a.querySelector('img')
      const title = (innerDiv?.getAttribute('title') || img?.getAttribute('title') || a.getAttribute('title') || '').trim()
      const pageNumber = parsePageNumber(readerUrl, title, idx)

      if (innerDiv) {
        const style = innerDiv.getAttribute('style') || ''
        const wMatch = style.match(/width:\s*(\d+)px/i)
        const hMatch = style.match(/height:\s*(\d+)px/i)
        const bgMatch = style.match(/url\((['"]?)([^'")]+)\1\)\s*(-?\d+(?:\.\d+)?)(?:px)?/i)
        if (bgMatch) {
          const width = wMatch ? parseInt(wMatch[1], 10) : 200
          const height = hMatch ? parseInt(hMatch[1], 10) : 283
          const rawX = parseFloat(bgMatch[3]) || 0
          thumbs.push({
            pageNumber,
            title,
            readerUrl,
            thumbInfo: {
              id: readerUrl,
              src: normalizeUrl(bgMatch[2], origin),
              mode: ThumbMode.SPIRIT,
              offset: Math.abs(rawX),
              width,
              height
            }
          })
          return
        }
      }

      if (img) {
        const src = normalizeUrl(img.getAttribute('data-src') || img.getAttribute('src'), origin)
        const style = img.getAttribute('style') || ''
        const wMatch = style.match(/width:\s*(\d+)px/i)
        const hMatch = style.match(/height:\s*(\d+)px/i)
        thumbs.push({
          pageNumber,
          title,
          readerUrl,
          thumbInfo: {
            id: readerUrl,
            src,
            mode: ThumbMode.IMG,
            offset: 0,
            width: wMatch ? parseInt(wMatch[1], 10) : 200,
            height: hMatch ? parseInt(hMatch[1], 10) : 283
          }
        })
      }
    })
    return thumbs
  }

  // Format 2: Legacy .gdtm sprite tiles
  const gdtmTiles = gdt.querySelectorAll('.gdtm')
  if (gdtmTiles.length > 0) {
    gdtmTiles.forEach((tile, idx) => {
      const div = tile.querySelector('div')
      const a = tile.querySelector('a[href*="/s/"]')
      if (!div || !a) {
        return
      }
      const readerUrl = normalizeUrl(a.getAttribute('href'), origin)
      const img = a.querySelector('img')
      const title = (img?.getAttribute('title') || a.getAttribute('title') || '').trim()
      const style = div.getAttribute('style') || ''
      const wMatch = style.match(/width:\s*(\d+)px/i)
      const hMatch = style.match(/height:\s*(\d+)px/i)
      const bgMatch = style.match(/url\((['"]?)([^'")]+)\1\)\s*(-?\d+(?:\.\d+)?)(?:px)?/i)
      if (!bgMatch) {
        return
      }
      thumbs.push({
        pageNumber: parsePageNumber(readerUrl, title, idx),
        title,
        readerUrl,
        thumbInfo: {
          id: readerUrl,
          src: normalizeUrl(bgMatch[2], origin),
          mode: ThumbMode.SPIRIT,
          offset: Math.abs(parseFloat(bgMatch[3]) || 0),
          width: wMatch ? parseInt(wMatch[1], 10) : 100,
          height: hMatch ? parseInt(hMatch[1], 10) : 144
        }
      })
    })
    return thumbs
  }

  // Format 3: Large .gdtl <img> tiles
  gdt.querySelectorAll('.gdtl a[href*="/s/"]').forEach((a, idx) => {
    const readerUrl = normalizeUrl(a.getAttribute('href'), origin)
    const img = a.querySelector('img')
    if (!img) {
      return
    }
    const title = (img.getAttribute('title') || '').trim()
    thumbs.push({
      pageNumber: parsePageNumber(readerUrl, title, idx),
      title,
      readerUrl,
      thumbInfo: {
        id: readerUrl,
        src: normalizeUrl(img.getAttribute('data-src') || img.getAttribute('src'), origin),
        mode: ThumbMode.IMG,
        offset: 0,
        width: 200,
        height: 283
      }
    })
  })

  return thumbs
}

function parseThumbPages(doc: Document, origin: string): EhPaginationLink[] {
  const pages: EhPaginationLink[] = []
  const tds = doc.querySelectorAll('table.ptt td')
  tds.forEach((td) => {
    const label = (td.textContent || '').trim()
    if (!label) {
      return
    }
    const active = td.classList.contains('ptds')
    const disabled = td.classList.contains('ptdd')
    const a = td.querySelector('a')
    const href = a?.getAttribute('href') || ''
    pages.push({
      label,
      url: href && !active && !disabled ? normalizeUrl(href, origin) : undefined,
      active,
      disabled
    })
  })
  return pages
}

function sanitizeCommentHtml(rawHtml: string, origin: string): string {
  const tpl = document.createElement('template')
  tpl.innerHTML = rawHtml
  tpl.content.querySelectorAll('script, style, iframe, object, embed').forEach((el) => el.remove())
  tpl.content.querySelectorAll('*').forEach((el) => {
    for (let i = el.attributes.length - 1; i >= 0; i--) {
      const name = el.attributes[i].name.toLowerCase()
      if (name.startsWith('on')) {
        el.removeAttribute(el.attributes[i].name)
      }
    }
    if (el.tagName === 'A') {
      const href = normalizeUrl(el.getAttribute('href'), origin)
      if (href) {
        el.setAttribute('href', href)
        el.setAttribute('target', '_blank')
        el.setAttribute('rel', 'noopener noreferrer')
      } else {
        el.removeAttribute('href')
      }
    }
  })
  return tpl.innerHTML
}

function parseComments(doc: Document, origin: string): EhGalleryComment[] {
  const comments: EhGalleryComment[] = []
  doc.querySelectorAll('#cdiv .c1').forEach((c1, idx) => {
    const c3 = c1.querySelector('.c3')
    const authorAnchor = c3?.querySelector('a[href*="/uploader/"]') || c3?.querySelector('a')
    const author = (authorAnchor?.textContent || '').trim() || 'User'
    const authorUrl = normalizeUrl(authorAnchor?.getAttribute('href'), origin) || undefined

    const c3Clone = c3?.cloneNode(true) as Element | undefined
    const postedText = c3Clone
      ? (c3Clone.textContent || '')
          .replace(/\s+/g, ' ')
          .replace(/^Posted on\s+/i, '')
          .split('by:')[0]
          .trim()
      : ''

    const c4 = c1.querySelector('.c4')
    const isUploader = Boolean(c4?.querySelector('a[name="ulcomment"]')) || /uploader comment/i.test(c4?.textContent || '')
    const c5 = c1.querySelector('.c5 span, .c5')
    const scoreText = (c5?.textContent || '').trim()

    const c6 = c1.querySelector('.c6')
    const id = c6?.getAttribute('id') || `comment_${idx}`
    const bodyHtml = c6 ? sanitizeCommentHtml(c6.innerHTML, origin) : ''

    comments.push({
      id,
      author,
      authorUrl,
      postedText,
      scoreText,
      isUploader,
      bodyHtml
    })
  })
  return comments
}

export function parseEhGalleryDetailPage(doc: Document, locationHref: string): EhGalleryDetailData {
  const origin = getSiteOrigin(doc, locationHref)
  let currentUrl: URL
  try {
    currentUrl = new URL(locationHref || doc.location?.href || `${origin}/`)
  } catch {
    currentUrl = new URL(`${origin}/`)
  }
  const siteName: 'E-Hentai' | 'ExHentai' = currentUrl.hostname.includes('exhentai') ? 'ExHentai' : 'E-Hentai'
  const idMatch = currentUrl.pathname.match(/\/g\/(\d+)\/([0-9a-f]+)/i)
  const gid = idMatch?.[1] || ''
  const token = idMatch?.[2] || ''

  const navLinks = parseNavLinks(doc, origin, currentUrl.pathname)
  const cover = parseCover(doc, origin)

  const title = (doc.querySelector('#gn')?.textContent || doc.title || '').trim()
  const subtitle = (doc.querySelector('#gj')?.textContent || '').trim()

  const catEl = doc.querySelector('#gdc .cs, #gdc .cn')
  const category = (catEl?.textContent || 'Misc').trim()
  const catClassMatch = (catEl?.className || '').match(/\b(ct[0-9a])\b/i)
  const categoryClass = catClassMatch ? catClassMatch[1].toLowerCase() : 'ct1'
  const catOnclick = catEl?.getAttribute('onclick') || ''
  const catUrlMatch = catOnclick.match(/document\.location='([^']+)'/)
  const categoryUrl = catUrlMatch ? normalizeUrl(catUrlMatch[1], origin) : undefined

  const uploaderAnchor = doc.querySelector('#gdn a[href*="/uploader/"]')
  const uploader = (uploaderAnchor?.textContent || doc.querySelector('#gdn')?.textContent || '').replace(/\s+/g, ' ').trim()
  const uploaderUrl = normalizeUrl(uploaderAnchor?.getAttribute('href'), origin) || undefined

  const metaRows: EhGalleryMetaRow[] = []
  let posted = ''
  let language = ''
  let fileSize = ''
  let pageCount = 0
  let lengthText = ''
  let favCountText = ''

  doc.querySelectorAll('#gdd table tr').forEach((tr) => {
    const label = (tr.querySelector('td.gdt1')?.textContent || '').replace(/:\s*$/, '').trim()
    const valCell = tr.querySelector('td.gdt2')
    const value = (valCell?.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
    const link = valCell?.querySelector('a')
    const href = link ? normalizeUrl(link.getAttribute('href'), origin) : undefined
    if (!label) {
      return
    }
    metaRows.push({ label, value, href })
    const lower = label.toLowerCase()
    if (lower === 'posted') posted = value
    else if (lower === 'language') language = value
    else if (lower === 'file size') fileSize = value
    else if (lower === 'length') {
      lengthText = value
      const numMatch = value.match(/(\d+)/)
      pageCount = numMatch ? parseInt(numMatch[1], 10) : 0
    } else if (lower === 'favorited') favCountText = value
  })

  const ratingLabel = (doc.querySelector('#rating_label')?.textContent || '').trim()
  const avgMatch = ratingLabel.match(/([0-9]+(?:\.[0-9]+)?)/)
  const ratingAverage = avgMatch ? parseFloat(avgMatch[1]) : 0
  const ratingCount = (doc.querySelector('#rating_count')?.textContent || '0').trim()
  const canRate = Boolean(doc.querySelector('map[name="rating"] area'))

  const favLinkText = (doc.querySelector('#favoritelink')?.textContent || '').replace(/\u00a0/g, ' ').trim()
  const isFavorited = Boolean(favLinkText && !/add to favorites/i.test(favLinkText))
  const favPopupUrl = gid && token ? `${origin}/gallerypopups.php?gid=${gid}&t=${token}&act=addfav` : ''
  const archivePopupUrl = gid && token ? `${origin}/archiver.php?gid=${gid}&token=${token}` : ''

  let archiveLabel = 'Archive Download'
  let torrentLabel = 'Torrents (0)'
  let torrentPopupUrl: string | undefined
  doc.querySelectorAll('#gd5 a').forEach((a) => {
    const txt = (a.textContent || '').trim()
    const onclick = a.getAttribute('onclick') || ''
    if (/archive/i.test(txt)) {
      archiveLabel = txt
    } else if (/torrent/i.test(txt)) {
      torrentLabel = txt
      const m = onclick.match(/popUp\('([^']+)'/)
      if (m) {
        torrentPopupUrl = normalizeUrl(m[1], origin)
      } else if (gid && token && !/\(0\)/.test(txt)) {
        torrentPopupUrl = `${origin}/gallerytorrents.php?gid=${gid}&t=${token}`
      }
    }
  })

  const tagGroups = parseTagGroups(doc, origin)
  const thumbs = parsePreviewThumbs(doc, origin)
  const thumbPages = parseThumbPages(doc, origin)
  const showingText = (doc.querySelector('p.gpc')?.textContent || '').replace(/\s+/g, ' ').trim()
  const comments = parseComments(doc, origin)
  const firstReadUrl = thumbs[0]?.readerUrl || ''

  return {
    siteName,
    gid,
    token,
    url: currentUrl.href,
    title,
    subtitle,
    coverUrl: cover.url,
    coverWidth: cover.width,
    coverHeight: cover.height,
    category,
    categoryClass,
    categoryUrl,
    uploader,
    uploaderUrl,
    metaRows,
    posted,
    language,
    fileSize,
    pageCount,
    lengthText,
    favCountText,
    ratingAverage,
    ratingLabel,
    ratingCount,
    canRate,
    isFavorited,
    favoriteLabel: favLinkText || 'Add to Favorites',
    favPopupUrl,
    archivePopupUrl,
    archiveLabel,
    torrentPopupUrl,
    torrentLabel,
    firstReadUrl,
    navLinks,
    tagGroups,
    showingText,
    thumbs,
    thumbPages,
    comments
  }
}
