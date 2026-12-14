<template>
  <header v-if="!isMobileHeader" class="eh-mj-toolbar mj-mat mj-mat--titlebar">
    <div class="tb-leading">
        <button
          v-if="showBack"
          type="button"
          class="mj-tb-btn"
          :title="i18n.backToList"
          @click="handleBack"
        >
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path fill="currentColor" d="M10.5 13L5.5 8l5-5 1.06 1.06L7.62 8l3.94 3.94z" />
          </svg>
          <span class="btn-label">{{ i18n.backToList }}</span>
        </button>

        <button
          v-if="mode === 'list'"
          type="button"
          class="mj-tb-btn"
          :aria-pressed="showSidebar"
          :title="i18n.toggleSidebar"
          @click="$emit('toggle-sidebar')"
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path fill="currentColor" d="M2 2.5A1.5 1.5 0 013.5 1h9A1.5 1.5 0 0114 2.5v11a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 012 13.5v-11zm3.5-.5v12h7a.5.5 0 00.5-.5v-11a.5.5 0 00-.5-.5h-7zM3 2.5v11a.5.5 0 00.5.5H4.5V2H3.5a.5.5 0 00-.5.5z" />
          </svg>
        </button>

        <!-- Segmented Control for View Switching (List | Icons) -->
        <div
          v-if="mode === 'list' && showViewSwitch"
          role="radiogroup"
          aria-label="View mode"
          class="mj-seg"
        >
          <button
            type="button"
            role="radio"
            :aria-checked="viewMode === 'list'"
            data-eh-view="list"
            :title="i18n.tableView"
            @click="$emit('set-view', 'list')"
          >
            {{ i18n.tableView }}
          </button>
          <button
            type="button"
            role="radio"
            :aria-checked="viewMode === 'grid'"
            data-eh-view="grid"
            :title="i18n.iconView"
            @click="$emit('set-view', 'grid')"
          >
            {{ i18n.iconView }}
          </button>
        </div>

        <span class="tb-title" :title="titleText">{{ titleText }}</span>
      </div>

      <div class="tb-trailing">
        <select
          v-if="mode === 'list' && showViewSwitch"
          :value="sortKey"
          class="mj-popup tb-sort-select"
          data-eh-desktop-sort="1"
          :aria-label="i18n.sortBy"
          :title="i18n.sortBy"
          @change="$emit('select-sort', ($event.target as HTMLSelectElement).value as any)"
        >
          <option value="none">{{ i18n.sortDefault }}</option>
          <option value="rating">{{ i18n.colRating }}</option>
          <option value="pages">{{ i18n.colPages }}</option>
          <option value="posted">{{ i18n.colPublished }}</option>
          <option value="title">{{ i18n.colTitle }}</option>
        </select>

        <button
          v-if="mode === 'list'"
          type="button"
          class="mj-tb-btn"
          :aria-pressed="showFilterBar"
          data-eh-cat-toggle="1"
          @click="$emit('toggle-filter-bar')"
        >
          <span>{{ i18n.categories }}</span>
          <span class="cat-badge">{{ enabledCatCount }}/10</span>
        </button>

        <form
          v-if="mode === 'list'"
          role="search"
          class="mj-search-wrap"
          @submit.prevent="$emit('submit-search')"
        >
          <svg class="search-glass" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path fill="currentColor" d="M11.742 10.344a6.5 6.5 0 10-1.397 1.398h-.001l3.85 3.85a1 1 0 001.415-1.414l-3.85-3.85zm-5.242.656a5 5 0 110-10 5 5 0 010 10z" />
          </svg>
          <input
            ref="searchInputRef"
            :value="query"
            type="search"
            class="mj-field mj-search-input"
            :placeholder="i18n.searchPlaceholder"
            aria-label="Search galleries"
            @input="$emit('update:query', ($event.target as HTMLInputElement).value)"
          />
          <button
            v-if="query"
            type="button"
            class="search-clear"
            :aria-label="i18n.clearBtn"
            @click="$emit('update:query', '')"
          >
            ×
          </button>
        </form>

        <div ref="prefsWrapRef" class="tb-prefs-wrap">
          <button
            type="button"
            class="mj-tb-btn"
            data-eh-desktop-prefs="1"
            :aria-expanded="showPrefsPopover"
            :aria-pressed="showPrefsPopover"
            :title="i18n.prefsAndMenu"
            @click="showPrefsPopover = !showPrefsPopover"
          >
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
              <path fill="currentColor" d="M8 4.754a3.246 3.246 0 100 6.492 3.246 3.246 0 000-6.492zM5.754 8a2.246 2.246 0 114.492 0 2.246 2.246 0 01-4.492 0z" />
              <path fill="currentColor" d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 01-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 01-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 01.52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 011.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 011.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 01.52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 01-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 01-1.255-.52l-.094-.319zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 002.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 001.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 00-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 00-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 00-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 001.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 003.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 002.692-1.115l.094-.319z" />
            </svg>
            <span>{{ i18n.appearance }}</span>
          </button>

          <div
            v-if="showPrefsPopover"
            class="tb-prefs-popover mj-mat mj-mat--popover"
            role="dialog"
            :aria-label="i18n.prefsAndMenu"
          >
            <div class="pop-sec">
              <span class="pop-label">{{ i18n.appearance }}</span>
              <div role="radiogroup" class="mj-seg pop-seg">
                <button
                  type="button"
                  role="radio"
                  data-eh-theme-opt="auto"
                  :aria-checked="mojaveState.appearance === 'auto'"
                  @click="setMojaveAppearance('auto')"
                >
                  {{ i18n.appearanceAuto }}
                </button>
                <button
                  type="button"
                  role="radio"
                  data-eh-theme-opt="light"
                  :aria-checked="mojaveState.appearance === 'light'"
                  @click="setMojaveAppearance('light')"
                >
                  {{ i18n.appearanceLight }}
                </button>
                <button
                  type="button"
                  role="radio"
                  data-eh-theme-opt="dark"
                  :aria-checked="mojaveState.appearance === 'dark'"
                  @click="setMojaveAppearance('dark')"
                >
                  {{ i18n.appearanceDark }}
                </button>
              </div>
            </div>

            <div class="pop-sec">
              <span class="pop-label">{{ i18n.accentColor }}</span>
              <div class="pop-swatches">
                <button
                  v-for="acc in MOJAVE_ACCENTS"
                  :key="acc"
                  type="button"
                  :aria-label="acc"
                  :aria-pressed="mojaveState.accent === acc"
                  :class="['accent-swatch', `acc-${acc}`, { active: mojaveState.accent === acc }]"
                  @click="setMojaveAccent(acc)"
                ></button>
              </div>
            </div>

            <div class="pop-sec">
              <span class="pop-label">Language</span>
              <div role="radiogroup" class="mj-seg pop-seg">
                <button type="button" role="radio" :aria-checked="lang === 'en'" @click="setLang('en')">English</button>
                <button type="button" role="radio" :aria-checked="lang === 'cn'" @click="setLang('cn')">中文</button>
                <button type="button" role="radio" :aria-checked="lang === 'jp'" @click="setLang('jp')">日本語</button>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="mj-tb-btn"
          data-eh-original-btn="1"
          @click="$emit('close')"
        >
          {{ i18n.originalUi }}
        </button>
      </div>
  </header>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n, lang, setLang } from '../../store/i18n'
import { MOJAVE_ACCENTS, mojaveState, setMojaveAccent, setMojaveAppearance } from '../../store/mojaveTheme'
import { isPhoneViewport } from '../../utils/mobileViewport'

const props = withDefaults(
  defineProps<{
    mode: 'list' | 'gallery'
    titleText: string
    showBack?: boolean
    fallbackBackUrl?: string
    viewMode?: 'list' | 'grid'
    showViewSwitch?: boolean
    showSidebar?: boolean
    showFilterBar?: boolean
    sortKey?: string
    sortDir?: 'asc' | 'desc'
    enabledCatCount?: number
    hasActiveFilter?: boolean
    query?: string
  }>(),
  {
    showBack: false,
    fallbackBackUrl: '/',
    viewMode: 'grid',
    showViewSwitch: true,
    showSidebar: true,
    showFilterBar: true,
    sortKey: 'none',
    sortDir: 'desc',
    enabledCatCount: 10,
    hasActiveFilter: false,
    query: ''
  }
)

defineEmits<{
  (e: 'close'): void
  (e: 'set-view', mode: 'list' | 'grid'): void
  (e: 'toggle-sidebar'): void
  (e: 'toggle-filter-bar'): void
  (e: 'select-sort', key: 'none' | 'rating' | 'pages' | 'posted' | 'title'): void
  (e: 'submit-search'): void
  (e: 'update:query', val: string): void
  (e: 'open-mobile-prefs'): void
}>()

const searchInputRef = ref<HTMLInputElement | null>(null)
const prefsWrapRef = ref<HTMLElement | null>(null)
const showPrefsPopover = ref(false)
const isMobileHeader = ref(isPhoneViewport())

function syncMobileHeader() {
  isMobileHeader.value = isPhoneViewport()
}

function handleDocumentPointer(e: MouseEvent) {
  if (!showPrefsPopover.value) return
  const target = e.target as Node | null
  if (target && prefsWrapRef.value && !prefsWrapRef.value.contains(target)) {
    showPrefsPopover.value = false
  }
}

function handleEscapeKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && showPrefsPopover.value) {
    showPrefsPopover.value = false
  }
}

function focusSearchField() {
  searchInputRef.value?.focus()
  searchInputRef.value?.select()
}

function handleBack() {
  if (window.history.length > 1) {
    window.history.back()
  } else {
    window.location.href = props.fallbackBackUrl
  }
}

onMounted(() => {
  syncMobileHeader()
  window.requestAnimationFrame(syncMobileHeader)
  window.addEventListener('resize', syncMobileHeader)
  window.visualViewport?.addEventListener('resize', syncMobileHeader)
  document.addEventListener('mousedown', handleDocumentPointer)
  window.addEventListener('keydown', handleEscapeKey)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncMobileHeader)
  window.visualViewport?.removeEventListener('resize', syncMobileHeader)
  document.removeEventListener('mousedown', handleDocumentPointer)
  window.removeEventListener('keydown', handleEscapeKey)
})

defineExpose({
  focusSearchField
})
</script>

<style lang="scss" scoped>
.eh-mj-toolbar {
  width: 100%;
  min-height: 36px;
  padding: 5px 10px;
  border-bottom: 1px solid var(--mj-separator);
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;

  @media (max-width: 767px) {
    display: none;
  }

  > .tb-leading {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1 1 auto;

    > .tb-title {
      font: 600 12.5px/1.2 var(--mj-font);
      color: var(--mj-label);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }
  }

  > .tb-trailing {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    flex: 0 1 auto;

    > .tb-sort-select {
      height: 22px;
      padding: 0 6px;
      font-size: 11.5px;
    }

    > .tb-prefs-wrap {
      position: relative;
      display: inline-flex;
      flex-direction: row;
      align-items: center;

      > .tb-prefs-popover {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        z-index: 90;
        width: 244px;
        padding: 10px;
        border-radius: var(--mj-radius-popover);
        border: 0.5px solid var(--mj-control-border);
        box-shadow: var(--mj-modal-shadow);
        display: flex;
        flex-direction: column;
        gap: 10px;

        > .pop-sec {
          display: flex;
          flex-direction: column;
          gap: 5px;

          > .pop-label {
            font: 700 10.5px/1.2 var(--mj-font);
            color: var(--mj-label-2);
            text-transform: uppercase;
            letter-spacing: 0.02em;
          }

          > .pop-seg {
            width: 100%;

            > button {
              flex: 1;
            }
          }

          > .pop-swatches {
            display: flex;
            flex-direction: row;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 6px;

            > .accent-swatch {
              width: 20px;
              height: 20px;
              border-radius: 50%;
              border: 2px solid transparent;
              padding: 0;
              cursor: pointer;

              &.acc-graphite { background: #8c8c8c; }
              &.acc-blue { background: #007aff; }
              &.acc-purple { background: #af52de; }
              &.acc-pink { background: #ff2d55; }
              &.acc-red { background: #ff3b30; }
              &.acc-orange { background: #ff9500; }
              &.acc-yellow { background: #ffcc00; }
              &.acc-green { background: #28cd41; }

              &.active {
                border-color: var(--mj-label);
                box-shadow: 0 0 0 1px var(--mj-window-bg) inset;
              }
            }
          }
        }
      }
    }

    > .mj-search-wrap {
      position: relative;
      display: flex;
      flex-direction: row;
      align-items: center;
      flex: 1 1 160px;
      min-width: 120px;
      max-width: 240px;

      > .search-glass {
        position: absolute;
        left: 7px;
        color: var(--mj-label-2);
        pointer-events: none;
      }

      > .mj-search-input {
        width: 100%;
        border-radius: 11px;
        padding: 0 22px 0 23px;
        -webkit-appearance: none;
      }

      > .search-clear {
        position: absolute;
        right: 4px;
        width: 15px;
        height: 15px;
        border: 0;
        border-radius: 50%;
        background: var(--mj-label-3);
        color: var(--mj-window-bg);
        font-size: 11px;
        line-height: 1;
        padding: 0;
        cursor: pointer;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
      }
    }
  }
}

.cat-badge {
  font-size: 10.5px;
  color: var(--mj-label-2);
  font-family: var(--mj-font-mono);
}
</style>
