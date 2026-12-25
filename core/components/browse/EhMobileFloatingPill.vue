<template>
  <nav
    ref="rootRef"
    :class="['mob-floating-pill-wrap', `hand-${mojaveState.handedness}`, { 'is-collapsed': collapsed }]"
    :data-hand="mojaveState.handedness"
    :data-collapsed="String(collapsed)"
    data-eh-floating-pill="1"
    :aria-label="ariaLabel"
  >
    <div v-if="!collapsed" class="mob-pill-body mj-mat mj-mat--titlebar">
      <slot />
      <button
        type="button"
        class="mob-pill-collapse-btn"
        data-eh-pill-collapse="1"
        :aria-label="i18n.collapseToolbar"
        :title="i18n.collapseToolbar"
        @click="collapse"
      >
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            v-if="mojaveState.handedness === 'left'"
            fill="currentColor"
            d="M10.5 13L5.5 8l5-5 1.06 1.06L7.62 8l3.94 3.94z"
          />
          <path
            v-else
            fill="currentColor"
            d="M5.5 3l5 5-5 5-1.06-1.06L8.38 8 4.44 4.06z"
          />
        </svg>
      </button>
    </div>

    <button
      v-else
      type="button"
      class="mob-pill-edge-tab mj-mat mj-mat--titlebar"
      data-eh-pill-expand="1"
      :aria-label="i18n.expandToolbar"
      :title="i18n.expandToolbar"
      @click="expand"
    >
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path
          v-if="mojaveState.handedness === 'left'"
          fill="currentColor"
          d="M5.5 3l5 5-5 5-1.06-1.06L8.38 8 4.44 4.06z"
        />
        <path
          v-else
          fill="currentColor"
          d="M10.5 13L5.5 8l5-5 1.06 1.06L7.62 8l3.94 3.94z"
        />
      </svg>
      <span v-if="hasIndicator" class="edge-tab-dot" aria-hidden="true"></span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n } from '../../store/i18n'
import { mojaveState } from '../../store/mojaveTheme'

const props = withDefaults(
  defineProps<{
    ariaLabel: string
    hasIndicator?: boolean
    disabledCollapse?: boolean
  }>(),
  {
    hasIndicator: false,
    disabledCollapse: false
  }
)

const rootRef = ref<HTMLElement | null>(null)
const collapsed = ref(false)
let accumulatedScroll = 0
let ignoreScrollUntil = 0
const lastScrollPositions = new WeakMap<EventTarget, number>()
let scrollTargets: EventTarget[] = []

function getScrollTop(target: EventTarget): number {
  if (target === window) {
    return window.scrollY || document.documentElement?.scrollTop || 0
  }
  if (target instanceof HTMLElement) {
    return target.scrollTop
  }
  return 0
}

function handleScroll(e: Event) {
  const target = e.currentTarget || e.target
  if (!target) {
    return
  }
  const current = getScrollTop(target)
  const prev = lastScrollPositions.get(target)
  lastScrollPositions.set(target, current)

  if (prev === undefined) {
    return
  }

  if (collapsed.value || props.disabledCollapse || Date.now() < ignoreScrollUntil) {
    accumulatedScroll = 0
    return
  }

  accumulatedScroll += Math.abs(current - prev)
  if (accumulatedScroll >= 24) {
    collapsed.value = true
    accumulatedScroll = 0
  }
}

function expand() {
  collapsed.value = false
  accumulatedScroll = 0
  ignoreScrollUntil = Date.now() + 350
  for (const target of scrollTargets) {
    lastScrollPositions.set(target, getScrollTop(target))
  }
}

function collapse() {
  collapsed.value = true
  accumulatedScroll = 0
}

function collectScrollTargets(): EventTarget[] {
  const seen = new Set<EventTarget>()
  const targets: EventTarget[] = []
  const add = (el: EventTarget | null | undefined) => {
    if (el && !seen.has(el)) {
      seen.add(el)
      targets.push(el)
    }
  }

  add(document.getElementById('ehunter-app'))

  let node = rootRef.value?.parentElement || null
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node)
    if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
      add(node)
    }
    node = node.parentElement
  }

  add(window)
  return targets
}

onMounted(() => {
  scrollTargets = collectScrollTargets()
  for (const target of scrollTargets) {
    lastScrollPositions.set(target, getScrollTop(target))
    target.addEventListener('scroll', handleScroll, { passive: true })
  }
})

onBeforeUnmount(() => {
  for (const target of scrollTargets) {
    target.removeEventListener('scroll', handleScroll)
  }
  scrollTargets = []
})
</script>

<style lang="scss" scoped>
.mob-floating-pill-wrap {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  z-index: 42;
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: auto;
  transition: left 180ms ease, right 180ms ease;

  &.hand-left {
    left: calc(8px + env(safe-area-inset-left, 0px));
    right: auto;

    &.is-collapsed {
      left: env(safe-area-inset-left, 0px);
    }

    > .mob-pill-edge-tab {
      border-left: 0;
      border-radius: 0 999px 999px 0;
    }
  }

  &.hand-right {
    right: calc(8px + env(safe-area-inset-right, 0px));
    left: auto;

    &.is-collapsed {
      right: env(safe-area-inset-right, 0px);
    }

    > .mob-pill-edge-tab {
      border-right: 0;
      border-radius: 999px 0 0 999px;
    }
  }
}

.mob-pill-body {
  width: 40px;
  padding: 5px 4px;
  gap: 3px;
  border-radius: 999px;
  border: 0.5px solid var(--mj-control-border);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32), 0 0 0 0.5px rgba(0, 0, 0, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  user-select: none;

  :deep(.mob-pill-btn) {
    position: relative;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--mj-label);
    font: 600 15px/1 var(--mj-font);
    text-decoration: none;
    cursor: pointer;
    flex-shrink: 0;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    -webkit-tap-highlight-color: transparent;

    &:active {
      background: var(--mj-control-pressed);
    }

    &.is-accent {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);
    }

    &.is-favorited {
      color: var(--mj-red);
    }

    &.disabled,
    &:disabled {
      opacity: 0.3;
      pointer-events: none;
    }
  }

  :deep(.mob-pill-sep) {
    width: 18px;
    height: 0.5px;
    background: var(--mj-separator);
    margin: 1px 0;
    flex-shrink: 0;
  }

  :deep(.pill-dot) {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--mj-accent);
    pointer-events: none;
  }

  :deep(.pill-badge) {
    position: absolute;
    top: 1px;
    right: 0;
    min-width: 14px;
    height: 13px;
    padding: 0 3px;
    border-radius: 999px;
    background: var(--mj-selection-bg);
    color: var(--mj-accent-fg);
    font: 700 8.5px/13px var(--mj-font-mono);
    text-align: center;
    pointer-events: none;
  }

  > .mob-pill-collapse-btn {
    width: 28px;
    height: 18px;
    margin-top: 1px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--mj-label-2);
    cursor: pointer;
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    -webkit-tap-highlight-color: transparent;

    &:active {
      background: var(--mj-control-pressed);
      color: var(--mj-label);
    }
  }
}

.mob-pill-edge-tab {
  width: 22px;
  height: 44px;
  padding: 0;
  border: 0.5px solid var(--mj-control-border);
  background: var(--mj-mat-titlebar);
  color: var(--mj-label);
  opacity: 0.78;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
  cursor: pointer;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  -webkit-tap-highlight-color: transparent;

  &:active {
    opacity: 1;
    background: var(--mj-control-pressed);
  }

  > .edge-tab-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--mj-accent);
  }
}
</style>
