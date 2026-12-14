/**
 * Platform Detector
 * 
 * Detects the current platform based on browser URL (host + pathname).
 * Returns null if no platform is detected (non-album pages).
 */

import { Platform, type PlatformDetectionResult } from './types'
import { isTestEnvironmentHost } from '../../core/utils/runtimeEnv'

/**
 * Detect platform based on current browser URL
 * 
 * @returns PlatformDetectionResult with detected platform or null
 * 
 * URL Patterns:
 * - EH: e-hentai.org/s/* or exhentai.org/s/* (reader page)
 * - NH: nhentai.net/g/[id]/[page]/ (reader page)
 * - Test: localhost or IP addresses (127.0.0.1, 192.168.x.x, etc.)
 */
export function detectPlatform(): PlatformDetectionResult {
  const host = window.location.host
  const hostname = window.location.hostname
  const pathname = window.location.pathname

  const isEhHost = hostname === 'e-hentai.org' || hostname === 'exhentai.org'
  const isEhReaderPage = /^\/s\/[^/]+\/\d+-\d+\/?$/.test(pathname)

  // EH platform: reader page & non-reader browse/gallery/utility pages
  if (isEhHost) {
    if (isEhReaderPage) {
      return {
        platform: Platform.EH,
        host,
        pathname,
        isAlbumPage: true,
        pageMode: 'reader'
      }
    }

    if (/^\/g\/\d+\/[0-9a-f]+\/?$/i.test(pathname)) {
      return {
        platform: Platform.EH,
        host,
        pathname,
        isAlbumPage: false,
        pageMode: 'eh-gallery'
      }
    }

    if (/^\/mytags(\.php)?\/?$/i.test(pathname)) {
      return {
        platform: Platform.EH,
        host,
        pathname,
        isAlbumPage: false,
        pageMode: 'eh-mytags'
      }
    }

    if (
      /^\/(gallerypopups|archiver|gallerytorrents|uconfig|home|torrents|bounty|news|logs|exchange|hathperks|stats)\.php$/i.test(
        pathname
      ) ||
      /^\/(lofi|mpv)\b/i.test(pathname)
    ) {
      return {
        platform: Platform.EH,
        host,
        pathname,
        isAlbumPage: false,
        pageMode: 'eh-other'
      }
    }

    return {
      platform: Platform.EH,
      host,
      pathname,
      isAlbumPage: false,
      pageMode: 'eh-list'
    }
  }

  const isNhReaderPage = /^\/g\/\d+\/\d+\/$/.test(pathname)

  // NH platform: reader page only
  if (hostname === 'nhentai.net' && isNhReaderPage) {
    return {
      platform: Platform.NH,
      host,
      pathname,
      isAlbumPage: true,
      pageMode: 'reader'
    }
  }

  // Test platform: localhost or IP addresses
  if (isTestEnvironmentHost(host)) {
    const ehunterMode = new URLSearchParams(window.location.search).get('ehunterMode')
    if (ehunterMode === 'eh-list' || ehunterMode === 'eh-gallery' || ehunterMode === 'eh-mytags') {
      return {
        platform: Platform.TEST,
        host,
        pathname,
        isAlbumPage: false,
        pageMode: ehunterMode
      }
    }
    return {
      platform: Platform.TEST,
      host,
      pathname,
      isAlbumPage: true,
      pageMode: 'reader'
    }
  }

  // No platform detected (non-album page or unsupported domain)
  return {
    platform: null,
    host,
    pathname,
    isAlbumPage: false,
    pageMode: null
  }
}
