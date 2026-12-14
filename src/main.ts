import { createApp, ref, h } from 'vue'
import TestApp from '../core/TestApp.vue'
import LoadingView from '../core/components/LoadingView.vue'
import EhListApp from '../core/components/browse/EhListApp.vue'
import EhGalleryApp from '../core/components/browse/EhGalleryApp.vue'
import '../core/style/_normalize.scss'
import { NameAlbumService } from '../core/service/AlbumService'
import { detectPlatform } from './platform/detector'
import { createPlatformService } from './platform/factory'
import { initializeWithTimeout } from './platform/initializer'
import { applyPlatformHostActions } from './platform/hostActions'
import PlatformService from './platform/base/service/PlatformService.js'
import { Platform, type InitializationError } from './platform/types'
import { isValidEhListDom, parseEhListPage } from './platform/eh/parser/ListPageParser'
import { parseEhGalleryDetailPage } from './platform/eh/parser/GalleryDetailParser'
import { getMockEhGalleryData, getMockEhListData } from './platform/test/mockEhBrowseData'
import type { EhGalleryDetailData, EhListPageData } from '../core/model/ehBrowse'
import { initMojaveTheme } from '../core/store/mojaveTheme'

/// <reference types="vite-svg-loader" />

initMojaveTheme()

const detectionResult = detectPlatform()
const pageMode = detectionResult.pageMode || (detectionResult.platform ? 'reader' : null)

type EHunterUiBridge = {
  open: () => void
  close: () => void
  toggle: (show: boolean) => void
}

type WindowWithEHunterBridge = Window & {
  __EHUNTER_UI__?: EHunterUiBridge
}

const EHUNTER_READER_STATUS_KEY = 'ehunter:reader:open'
const EHUNTER_BROWSE_STATUS_KEY = 'ehunter:browse:open'
const EHUNTER_SWITCH_ID = 'ehunter-switch'
const EHUNTER_RESTORE_PILL_ID = 'ehunter-restore-pill'
const EHUNTER_CONTAINER_ID = 'ehunter-app'
const EHUNTER_HOST_LOCK_STYLE_ID = 'ehunter-host-viewport-lock'
const EHUNTER_EH_OTHER_STYLE_ID = 'ehunter-eh-other-responsive'
const EHUNTER_OPEN_DURATION_MS = 720
const EHUNTER_CLOSE_DURATION_MS = 580
const EHUNTER_OPEN_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'
const EHUNTER_CLOSE_EASING = 'cubic-bezier(0.55, 0.08, 0.68, 0.53)'
const EHUNTER_HOST_OPEN_CLASS = 'ehunter-reader-open'

const activeStatusKey =
  pageMode === 'eh-list' || pageMode === 'eh-gallery'
    ? EHUNTER_BROWSE_STATUS_KEY
    : EHUNTER_READER_STATUS_KEY

function isMobileLike(): boolean {
  const minWidth = Math.min(
    window.innerWidth || 9999,
    document.documentElement?.clientWidth || 9999,
    window.visualViewport?.width || 9999,
    window.screen?.width || 9999
  )
  return (
    minWidth < 768 ||
    window.matchMedia('(pointer: coarse)').matches ||
    /iphone|ipad|ipod|android|mobile/i.test(navigator.userAgent)
  )
}

function readEHunterStatus(): boolean {
  const value = PlatformService.storageGet(activeStatusKey, true)
  if (typeof value === 'boolean') {
    return value
  }
  if (value === 'true') {
    return true
  }
  if (value === 'false') {
    return false
  }
  return true
}

function writeEHunterStatus(open: boolean): void {
  PlatformService.storageSet(activeStatusKey, open)
}

function createEhunterSwitch(onOpen: () => void): void {
  const existing = document.getElementById(EHUNTER_SWITCH_ID)
  if (existing) {
    existing.remove()
  }

  const updateSwitchPosition = (): void => {
    container.style.right = isMobileLike() ? '12px' : '80px'
  }

  const container = document.createElement('div')
  container.style.display = 'flex'
  container.style.flexDirection = 'column'
  container.style.justifyContent = 'center'
  container.style.alignItems = 'center'
  container.style.position = 'fixed'
  container.style.width = '44px'
  container.style.padding = '0 12px 12px'
  container.style.boxSizing = 'border-box'
  container.style.top = '-150px'
  container.style.zIndex = '2147483646'
  container.style.cursor = 'pointer'
  container.style.touchAction = 'manipulation'
  container.style.setProperty('-webkit-tap-highlight-color', 'transparent')
  container.style.transition = 'all 0.2s cubic-bezier(.46,-0.23,.37,2.38)'
  updateSwitchPosition()
  window.addEventListener('resize', updateSwitchPosition)
  container.setAttribute('title', 'open eHunter')
  container.setAttribute('id', EHUNTER_SWITCH_ID)
  container.addEventListener('click', () => {
    container.style.top = '-50px'
    window.setTimeout(() => {
      container.style.top = '-150px'
    }, 2000)
    onOpen()
  })

  const line = document.createElement('span')
  line.style.width = '2px'
  line.style.height = '200px'
  line.style.background = '#8c8c8c'
  line.style.boxShadow = '0 1px 4px rgba(0,0,0,.25)'
  container.appendChild(line)

  const ring = document.createElement('span')
  ring.style.border = '2px solid #8c8c8c'
  ring.style.borderRadius = '50%'
  ring.style.width = '15px'
  ring.style.height = '15px'
  ring.style.boxShadow = '0 1px 4px rgba(0,0,0,.25)'
  container.appendChild(ring)

  document.body.appendChild(container)
}

function createOrUpdateRestorePill(visible: boolean, onOpen: () => void): void {
  let pill = document.getElementById(EHUNTER_RESTORE_PILL_ID) as HTMLButtonElement | null
  if (!pill) {
    pill = document.createElement('button')
    pill.id = EHUNTER_RESTORE_PILL_ID
    pill.type = 'button'
    pill.style.position = 'fixed'
    pill.style.right = '14px'
    pill.style.bottom = 'calc(14px + env(safe-area-inset-bottom, 0px))'
    pill.style.zIndex = '2147483646'
    pill.style.height = '30px'
    pill.style.padding = '0 12px'
    pill.style.borderRadius = '5px'
    pill.style.border = '0.5px solid rgba(255, 255, 255, 0.22)'
    pill.style.background = 'rgba(48, 48, 48, 0.92)'
    pill.style.color = 'rgba(255, 255, 255, 0.88)'
    pill.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif"
    pill.style.fontSize = '12px'
    pill.style.fontWeight = '600'
    pill.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.4)'
    pill.style.cursor = 'pointer'
    pill.style.flexDirection = 'row'
    pill.style.alignItems = 'center'
    pill.style.gap = '6px'
    pill.textContent = 'eHunter UI'
    pill.addEventListener('click', onOpen)
    document.body.appendChild(pill)
  }
  pill.style.display = visible ? 'flex' : 'none'
}

function applyEhOtherResponsiveEnhancement(): void {
  if (isMobileLike()) {
    let viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null
    if (!viewportMeta) {
      viewportMeta = document.createElement('meta')
      viewportMeta.name = 'viewport'
      viewportMeta.setAttribute('data-ehunter-managed', '1')
      ;(document.head || document.documentElement).appendChild(viewportMeta)
    }
    viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover')
  }

  if (!document.getElementById(EHUNTER_EH_OTHER_STYLE_ID)) {
    const style = document.createElement('style')
    style.id = EHUNTER_EH_OTHER_STYLE_ID
    style.textContent = `
      html, body {
        max-width: 100% !important;
        overflow-x: hidden !important;
      }
      div.ido, div.dp, div.gm, div.gtb, #gdo, #asm, #gnd, #outer, table.itg, #nb {
        min-width: 0 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      #nb {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: wrap !important;
        height: auto !important;
        gap: 4px 8px !important;
        padding: 6px 8px !important;
      }
      @media (max-width: 767px) {
        body {
          font-size: 13px !important;
        }
        input[type="text"], input[type="search"], select, textarea {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
      }
    `
    ;(document.head || document.documentElement).appendChild(style)
  }
}

function whenDomReady(fn: () => void): void {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true })
  } else {
    fn()
  }
}

function bootEHunter(): void {
  if (!detectionResult.platform || !pageMode) {
    console.log('eHunter: No platform detected (non-album page), skipping initialization')
    return
  }

  console.log(`eHunter: Platform detected: ${detectionResult.platform} (${pageMode})`)

  if (pageMode === 'eh-other') {
    applyEhOtherResponsiveEnhancement()
    return
  }

  if (pageMode === 'eh-list' && detectionResult.platform === Platform.EH && !isValidEhListDom(document)) {
    console.log('eHunter: Non-standard EH list DOM detected, applying lightweight responsive style only')
    applyEhOtherResponsiveEnhancement()
    return
  }

  let isMounted = false
  let hostActionsApplied = false
  let hideTimerId: number | null = null
  let originalViewportContent: string | null = null
  let hadViewportMeta = false
  let viewportAdjusted = false
  let parsedListData: EhListPageData | null = null
  let parsedGalleryData: EhGalleryDetailData | null = null

  const ensureParsedBrowseData = (): void => {
    if (pageMode === 'eh-list' && !parsedListData) {
      parsedListData =
        detectionResult.platform === Platform.TEST
          ? getMockEhListData()
          : parseEhListPage(document, window.location.href)
    } else if (pageMode === 'eh-gallery' && !parsedGalleryData) {
      parsedGalleryData =
        detectionResult.platform === Platform.TEST
          ? getMockEhGalleryData()
          : parseEhGalleryDetailPage(document, window.location.href)
    }
  }

  const ensureHostViewportLockStyle = (): void => {
    if (document.getElementById(EHUNTER_HOST_LOCK_STYLE_ID)) {
      return
    }
    const style = document.createElement('style')
    style.id = EHUNTER_HOST_LOCK_STYLE_ID
    style.textContent = `
      html.${EHUNTER_HOST_OPEN_CLASS},
      html.${EHUNTER_HOST_OPEN_CLASS} > body {
        overflow: hidden !important;
        width: 100% !important;
        max-width: 100% !important;
        height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      html.${EHUNTER_HOST_OPEN_CLASS} > body > *:not(#${EHUNTER_CONTAINER_ID}):not(#${EHUNTER_SWITCH_ID}):not(#${EHUNTER_RESTORE_PILL_ID}) {
        display: none !important;
      }
    `
    ;(document.head || document.documentElement).appendChild(style)
  }

  const ensureMobileViewportForOpen = (): void => {
    ensureHostViewportLockStyle()
    document.documentElement.classList.add(EHUNTER_HOST_OPEN_CLASS)
    window.scrollTo(0, 0)

    if ((detectionResult.platform !== Platform.EH && detectionResult.platform !== Platform.NH) || !isMobileLike()) {
      return
    }

    let viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null
    const desiredContent = 'width=device-width, initial-scale=1, viewport-fit=cover'

    if (!viewportAdjusted) {
      hadViewportMeta = Boolean(viewportMeta)
      originalViewportContent = viewportMeta
        ? viewportMeta.getAttribute('content')
        : null
      viewportAdjusted = true
    }

    if (!viewportMeta) {
      viewportMeta = document.createElement('meta')
      viewportMeta.name = 'viewport'
      viewportMeta.setAttribute('data-ehunter-managed', '1')
      ;(document.head || document.documentElement).appendChild(viewportMeta)
    }

    viewportMeta.setAttribute('content', desiredContent)
  }

  const restoreMobileViewportOnClose = (): void => {
    document.documentElement.classList.remove(EHUNTER_HOST_OPEN_CLASS)

    if (!viewportAdjusted) {
      return
    }

    const viewportMeta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null
    if (!hadViewportMeta) {
      if (viewportMeta?.getAttribute('data-ehunter-managed') === '1') {
        viewportMeta.remove()
      }
    } else if (viewportMeta) {
      if (originalViewportContent === null) {
        viewportMeta.removeAttribute('content')
      } else {
        viewportMeta.setAttribute('content', originalViewportContent)
      }
    }

    originalViewportContent = null
    hadViewportMeta = false
    viewportAdjusted = false
  }

  const clearHideTimer = (): void => {
    if (hideTimerId !== null) {
      window.clearTimeout(hideTimerId)
      hideTimerId = null
    }
  }

  const scheduleHideContainer = (container: HTMLElement, delayMs: number): void => {
    clearHideTimer()
    hideTimerId = window.setTimeout(() => {
      container.style.visibility = 'hidden'
      container.style.pointerEvents = 'none'
      hideTimerId = null
    }, delayMs)
  }

  const ensureMounted = (): HTMLElement => {
    ensureParsedBrowseData()
    let container = document.getElementById(EHUNTER_CONTAINER_ID)
    if (!container) {
      container = document.createElement('div')
      container.id = EHUNTER_CONTAINER_ID
      container.classList.add('normalize')
      container.style.position = 'fixed'
      container.style.height = '100%'
      container.style.height = '100dvh'
      if (!container.style.height) {
        container.style.height = '100%'
      }
      container.style.width = '100%'
      container.style.overscrollBehavior = 'none'
      container.style.transitionProperty = 'top'
      container.style.transitionDuration = `${EHUNTER_OPEN_DURATION_MS}ms`
      container.style.transitionTimingFunction = EHUNTER_OPEN_EASING
      container.style.zIndex = '2147483647'
      container.style.left = '0'

      if (pageMode === 'eh-list' || pageMode === 'eh-gallery') {
        container.style.background = 'var(--mj-window-bg, #323232)'
        container.style.overflowY = 'auto'
        container.style.overflowX = 'hidden'
        container.style.setProperty('-webkit-overflow-scrolling', 'touch')
        container.style.setProperty('scrollbar-width', 'thin')
        container.style.setProperty('scrollbar-color', 'rgba(140, 140, 140, 0.35) transparent')
        container.style.top = '0'
        container.style.visibility = 'hidden'
        container.style.pointerEvents = 'none'
      } else {
        container.style.background = 'var(--mj-under-page-bg, #282828)'
        container.style.top = '-100%'
        container.style.visibility = 'hidden'
        container.style.pointerEvents = 'none'
      }

      document.body.appendChild(container)
    }

    if (!isMounted) {
      const handleClose = (): void => {
        writeEHunterStatus(false)
        toggleEHunterView(false)
      }

      if (pageMode === 'eh-list' || pageMode === 'eh-gallery') {
        const browseApp = createApp({
          setup() {
            return {
              listData: parsedListData,
              galleryData: parsedGalleryData,
              handleClose
            }
          },
          render() {
            if (pageMode === 'eh-list' && this.listData) {
              return h(EhListApp, {
                data: this.listData,
                onClose: this.handleClose
              })
            }
            if (pageMode === 'eh-gallery' && this.galleryData) {
              return h(EhGalleryApp, {
                data: this.galleryData,
                onClose: this.handleClose
              })
            }
            return null
          }
        })
        browseApp.mount(`#${EHUNTER_CONTAINER_ID}`)
      } else {
        const app = createApp({
          setup() {
            const isLoading = ref(true)
            const error = ref<InitializationError | null>(null)

            const init = async () => {
              try {
                if (!hostActionsApplied) {
                  applyPlatformHostActions(detectionResult.platform!)
                  hostActionsApplied = true
                }

                const albumService = createPlatformService(detectionResult.platform!)
                app.provide(NameAlbumService, albumService)
                await initializeWithTimeout(albumService, detectionResult.platform!)
                isLoading.value = false
              } catch (err) {
                isLoading.value = false
                error.value = err as InitializationError
                console.error('eHunter initialization failed:', {
                  message: error.value.message,
                  stack: error.value.stack,
                  platform: error.value.platform,
                  url: error.value.url,
                  timestamp: error.value.timestamp
                })
              }
            }

            init()

            return {
              isLoading,
              error,
              handleClose
            }
          },
          render() {
            return h(LoadingView, {
              isLoading: this.isLoading,
              error: this.error,
              onClose: this.handleClose
            }, {
              default: () => h(TestApp)
            })
          }
        })

        app.mount(`#${EHUNTER_CONTAINER_ID}`)
      }

      isMounted = true
    }

    return container
  }

  const toggleEHunterView = (show: boolean): void => {
    if (show) {
      ensureMobileViewportForOpen()
    }
    const container = ensureMounted()
    clearHideTimer()
    document.body.style.overflow = show ? 'hidden' : ''

    if (pageMode === 'eh-list' || pageMode === 'eh-gallery') {
      createOrUpdateRestorePill(!show, openEHunter)
      container.style.transitionDuration = '180ms'
      if (show) {
        container.style.visibility = 'visible'
        container.style.pointerEvents = 'auto'
        container.style.top = '0'
      } else {
        restoreMobileViewportOnClose()
        container.style.top = '-100%'
        scheduleHideContainer(container, 180)
      }
      return
    }

    container.style.transitionProperty = 'top'
    container.style.transitionDuration = show
      ? `${EHUNTER_OPEN_DURATION_MS}ms`
      : `${EHUNTER_CLOSE_DURATION_MS}ms`
    container.style.transitionTimingFunction = show
      ? EHUNTER_OPEN_EASING
      : EHUNTER_CLOSE_EASING

    if (show) {
      container.style.visibility = 'visible'
      container.style.pointerEvents = 'auto'
      requestAnimationFrame(() => {
        container.style.top = '0'
      })
      return
    }

    restoreMobileViewportOnClose()
    container.style.top = '-100%'
    scheduleHideContainer(container, EHUNTER_CLOSE_DURATION_MS)
  }

  const openEHunter = (): void => {
    writeEHunterStatus(true)
    toggleEHunterView(true)
  }

  const closeEHunter = (): void => {
    writeEHunterStatus(false)
    toggleEHunterView(false)
  }

  ;(window as WindowWithEHunterBridge).__EHUNTER_UI__ = {
    open: openEHunter,
    close: closeEHunter,
    toggle: toggleEHunterView
  }

  createEhunterSwitch(openEHunter)

  if (readEHunterStatus()) {
    openEHunter()
  } else if (pageMode === 'eh-list' || pageMode === 'eh-gallery') {
    createOrUpdateRestorePill(true, openEHunter)
  }
}

whenDomReady(bootEHunter)
