/**
 * Determines whether the current viewport should use phone-compact UI.
 * Handles Safari's transient 980px layout viewport width right after dynamic meta viewport injection.
 */
export function isPhoneViewport(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  const docWidth = document.documentElement?.clientWidth || 9999
  const vvWidth = window.visualViewport?.width || 9999
  const minWidth = Math.min(window.innerWidth || 9999, docWidth, vvWidth)
  if (minWidth < 768) {
    return true
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const isPhoneUa = /iPhone|iPod|Android.*Mobile|Mobile Safari/i.test(ua)
  const screenMin = window.screen ? Math.min(window.screen.width || 9999, window.screen.height || 9999) : 9999
  if (isPhoneUa && screenMin < 768 && (window.innerWidth || 9999) <= 1024) {
    return true
  }
  return false
}
