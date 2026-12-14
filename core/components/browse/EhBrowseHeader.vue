<template>
  <header class="eh-browse-header">
    <div class="header-top-row">
      <div class="brand-group">
        <button
          v-if="showBack"
          type="button"
          class="hdr-btn back-btn"
          @click="handleBack"
        >
          <span aria-hidden="true">←</span>
          <span>{{ i18n.backToList }}</span>
        </button>
        <div class="brand-pill">
          <span class="brand-dot"></span>
          <span class="brand-name">eHunter</span>
          <span class="site-tag">{{ siteName }}</span>
        </div>
      </div>

      <div class="header-actions">
        <button
          type="button"
          class="hdr-btn lang-btn"
          @click="cycleLanguage"
        >
          {{ currentLangLabel }}
        </button>
        <button
          type="button"
          class="hdr-btn original-btn"
          data-eh-original-btn="1"
          @click="$emit('close')"
        >
          {{ i18n.originalUi }}
        </button>
      </div>
    </div>

    <nav v-if="navLinks.length > 0" class="nav-strip" aria-label="Site navigation">
      <a
        v-for="item in navLinks"
        :key="item.url + item.label"
        :href="item.url"
        :target="item.isExternal ? '_blank' : undefined"
        :rel="item.isExternal ? 'noopener noreferrer' : undefined"
        :class="['nav-chip', { active: item.active }]"
      >
        {{ item.label }}
      </a>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { EhNavLink } from '../../model/ehBrowse'
import { i18n, lang, setLang } from '../../store/i18n'

const props = withDefaults(
  defineProps<{
    siteName: string
    navLinks: EhNavLink[]
    showBack?: boolean
    fallbackBackUrl?: string
  }>(),
  {
    showBack: false,
    fallbackBackUrl: '/'
  }
)

defineEmits<{
  (e: 'close'): void
}>()

const currentLangLabel = computed(() => {
  if (lang.value === 'cn') return '中文'
  if (lang.value === 'jp') return '日本語'
  return 'EN'
})

function cycleLanguage() {
  const order: Array<'en' | 'cn' | 'jp'> = ['en', 'cn', 'jp']
  const idx = order.indexOf(lang.value as 'en' | 'cn' | 'jp')
  setLang(order[(idx + 1) % order.length])
}

function handleBack() {
  if (window.history.length > 1) {
    window.history.back()
  } else {
    window.location.href = props.fallbackBackUrl
  }
}
</script>

<style lang="scss" scoped>
.eh-browse-header {
  position: sticky;
  top: 0;
  z-index: 40;
  width: 100%;
  background: rgba(18, 21, 25, 0.94);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: calc(8px + env(safe-area-inset-top, 0px)) 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  @media (min-width: 768px) {
    padding: calc(10px + env(safe-area-inset-top, 0px)) 20px 10px;
  }

  > .header-top-row {
    width: 100%;
    max-width: 1360px;
    margin: 0 auto;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    > .brand-group {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;
      min-width: 0;

      > .brand-pill {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;
        min-width: 0;

        > .brand-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #2ecc71;
          box-shadow: 0 0 8px rgba(46, 204, 113, 0.7);
          flex-shrink: 0;
        }

        > .brand-name {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: -0.01em;
          color: #f9fafb;
        }

        > .site-tag {
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.08);
          color: #d1d5db;
          white-space: nowrap;
        }
      }
    }

    > .header-actions {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
  }

  .hdr-btn {
    min-height: 36px;
    padding: 0 11px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #f3f4f6;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 5px;
    transition: background 0.15s ease, border-color 0.15s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.25);
    }

    &.original-btn {
      border-color: rgba(46, 204, 113, 0.45);
      background: rgba(46, 204, 113, 0.14);
      color: #86efac;

      &:hover {
        background: rgba(46, 204, 113, 0.24);
      }
    }
  }

  > .nav-strip {
    width: 100%;
    max-width: 1360px;
    margin: 0 auto;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;

    &::-webkit-scrollbar {
      display: none;
    }

    > .nav-chip {
      flex-shrink: 0;
      min-height: 32px;
      padding: 0 11px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.04);
      color: #d1d5db;
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
      }

      &.active {
        background: #2ecc71;
        border-color: #2ecc71;
        color: #09140d;
        font-weight: 700;
      }
    }
  }
}
</style>
