import { reactive, ref } from 'vue'
import PlatformService from '../../src/platform/base/service/PlatformService.js'

export type MojaveAppearance = 'auto' | 'light' | 'dark'
export type MojaveHandedness = 'left' | 'right'
export type MojaveAccent =
  | 'graphite'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'

export const MOJAVE_ACCENTS: MojaveAccent[] = [
  'graphite',
  'blue',
  'purple',
  'pink',
  'red',
  'orange',
  'yellow',
  'green'
]

const THEME_STORAGE_KEY = 'ehunter:mojave:theme'
const ACCENT_STORAGE_KEY = 'ehunter:mojave:accent'
const HANDEDNESS_STORAGE_KEY = 'ehunter:mojave:handedness'

function readStoredAppearance(): MojaveAppearance {
  const val = PlatformService.storageGet(THEME_STORAGE_KEY, 'auto')
  if (val === 'light' || val === 'dark' || val === 'auto') {
    return val
  }
  return 'auto'
}

function readStoredAccent(): MojaveAccent {
  const val = PlatformService.storageGet(ACCENT_STORAGE_KEY, 'graphite')
  if (MOJAVE_ACCENTS.includes(val as MojaveAccent)) {
    return val as MojaveAccent
  }
  return 'graphite'
}

function readStoredHandedness(): MojaveHandedness {
  const val = PlatformService.storageGet(HANDEDNESS_STORAGE_KEY, 'right')
  return val === 'left' ? 'left' : 'right'
}

export const mojaveState = reactive({
  appearance: readStoredAppearance() as MojaveAppearance,
  accent: readStoredAccent() as MojaveAccent,
  handedness: readStoredHandedness() as MojaveHandedness,
  isWindowActive: typeof document !== 'undefined' ? document.hasFocus() : true
})

let initialized = false

function applyMojaveAttributes(): void {
  if (typeof document === 'undefined') {
    return
  }
  const targets = [document.documentElement, document.getElementById('ehunter-app')].filter(
    (el): el is HTMLElement => Boolean(el)
  )
  for (const el of targets) {
    if (mojaveState.appearance === 'auto') {
      el.removeAttribute('data-theme')
    } else {
      el.setAttribute('data-theme', mojaveState.appearance)
    }
    el.setAttribute('data-accent', mojaveState.accent)
    el.setAttribute('data-hand', mojaveState.handedness)
  }
}

export function setMojaveAppearance(appearance: MojaveAppearance): void {
  mojaveState.appearance = appearance
  PlatformService.storageSet(THEME_STORAGE_KEY, appearance)
  applyMojaveAttributes()
}

export function setMojaveAccent(accent: MojaveAccent): void {
  mojaveState.accent = accent
  PlatformService.storageSet(ACCENT_STORAGE_KEY, accent)
  applyMojaveAttributes()
}

export function setMojaveHandedness(hand: MojaveHandedness): void {
  mojaveState.handedness = hand
  PlatformService.storageSet(HANDEDNESS_STORAGE_KEY, hand)
  applyMojaveAttributes()
}

export function cycleMojaveAppearance(): void {
  const order: MojaveAppearance[] = ['auto', 'dark', 'light']
  const idx = order.indexOf(mojaveState.appearance)
  setMojaveAppearance(order[(idx + 1) % order.length])
}

export function initMojaveTheme(): void {
  applyMojaveAttributes()
  if (initialized || typeof window === 'undefined') {
    return
  }
  initialized = true
  window.addEventListener('focus', () => {
    mojaveState.isWindowActive = true
  })
  window.addEventListener('blur', () => {
    mojaveState.isWindowActive = false
  })
}

export const isMojaveDarkResolved = ref(false)
