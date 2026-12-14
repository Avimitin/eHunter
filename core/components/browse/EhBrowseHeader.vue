<template>
  <header v-if="!isMobileHeader" class="eh-mj-toolbar mj-mat mj-mat--titlebar">
    <div class="tb-leading">
        <div class="mj-traffic" aria-label="Window controls">
          <button
            type="button"
            class="traffic-dot close"
            :title="i18n.originalUi"
            :aria-label="i18n.originalUi"
            @click="$emit('close')"
          ></button>
          <span class="traffic-dot min" aria-hidden="true"></span>
          <span class="traffic-dot zoom" aria-hidden="true"></span>
        </div>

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

        <button
          type="button"
          class="mj-tb-btn inspector-btn"
          :aria-pressed="showInspector"
          @click="$emit('toggle-inspector')"
        >
          {{ i18n.toggleInspector }}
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
import { i18n } from '../../store/i18n'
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
    showInspector?: boolean
    enabledCatCount?: number
    hasActiveFilter?: boolean
    query?: string
  }>(),
  {
    showBack: false,
    fallbackBackUrl: '/',
    viewMode: 'list',
    showViewSwitch: true,
    showSidebar: true,
    showFilterBar: true,
    showInspector: true,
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
  (e: 'toggle-inspector'): void
  (e: 'submit-search'): void
  (e: 'update:query', val: string): void
  (e: 'open-mobile-prefs'): void
}>()

const searchInputRef = ref<HTMLInputElement | null>(null)
const isMobileHeader = ref(isPhoneViewport())

function syncMobileHeader() {
  isMobileHeader.value = isPhoneViewport()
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
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncMobileHeader)
  window.visualViewport?.removeEventListener('resize', syncMobileHeader)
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

    > .mj-traffic {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 7px;
      flex-shrink: 0;

      > .traffic-dot {
        width: 12px;
        height: 12px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        box-shadow: inset 0 0 0 0.5px rgba(0, 0, 0, 0.25);

        &.close {
          background: var(--mj-traffic-close);
          cursor: pointer;
        }
        &.min {
          background: var(--mj-traffic-min);
        }
        &.zoom {
          background: var(--mj-traffic-zoom);
        }
      }
    }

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

    > .inspector-btn {
      @media (max-width: 979px) {
        display: none;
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

.mj-root.is-inactive .eh-mj-toolbar .mj-traffic .traffic-dot {
  background: var(--mj-traffic-inactive);
}
</style>
