<template>
  <div v-if="hasAnyNav" class="eh-pagination-bar">
    <!-- Cursor navigation bar (EH search / front page / popular / favorites) -->
    <div v-if="hasCursorNav" class="cursor-row">
      <a
        v-if="cursorNav?.firstUrl"
        :href="cursorNav.firstUrl"
        class="pg-btn"
      >
        « First
      </a>
      <span v-else class="pg-btn disabled">« First</span>

      <a
        v-if="cursorNav?.prevUrl"
        :href="cursorNav.prevUrl"
        class="pg-btn"
      >
        ‹ Prev
      </a>
      <span v-else class="pg-btn disabled">‹ Prev</span>

      <button
        v-if="cursorNav?.hasJumpSeek"
        type="button"
        :class="['pg-btn', 'jump-toggle', { active: showJumpPanel }]"
        @click="showJumpPanel = !showJumpPanel"
      >
        {{ i18n.jumpSeek }}
      </button>

      <a
        v-if="cursorNav?.nextUrl"
        :href="cursorNav.nextUrl"
        class="pg-btn primary"
      >
        Next ›
      </a>
      <span v-else class="pg-btn disabled">Next ›</span>

      <a
        v-if="cursorNav?.lastUrl"
        :href="cursorNav.lastUrl"
        class="pg-btn"
      >
        Last »
      </a>
      <span v-else class="pg-btn disabled">Last »</span>
    </div>

    <!-- Jump / Seek inline panel -->
    <div v-if="showJumpPanel && cursorNav?.hasJumpSeek" class="jump-panel">
      <div class="jump-offsets">
        <button
          v-for="off in quickOffsets"
          :key="off"
          type="button"
          class="offset-chip"
          @click="navigateJump(off)"
        >
          {{ off }}
        </button>
      </div>
      <div class="jump-date-row">
        <input
          v-model="seekDate"
          type="date"
          class="date-input"
          :min="cursorNav?.minDate || '2007-03-20'"
          :max="cursorNav?.maxDate"
        />
        <button
          type="button"
          class="apply-btn"
          :disabled="!seekDate"
          @click="navigateSeek"
        >
          {{ i18n.applyBtn }}
        </button>
      </div>
    </div>

    <!-- Numeric page links (gallery detail thumbnails & toplists) -->
    <div v-if="numericPages && numericPages.length > 0" class="numeric-row">
      <template v-for="pg in numericPages" :key="pg.label + (pg.url || '')">
        <a
          v-if="pg.url && !pg.active && !pg.disabled"
          :href="pg.url"
          class="pg-btn num-btn"
        >
          {{ pg.label }}
        </a>
        <span
          v-else
          :class="['pg-btn', 'num-btn', { active: pg.active, disabled: pg.disabled }]"
        >
          {{ pg.label }}
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { EhListPageData, EhPaginationLink } from '../../model/ehBrowse'
import { i18n } from '../../store/i18n'

const props = defineProps<{
  cursorNav?: EhListPageData['cursorNav']
  numericPages?: EhPaginationLink[]
}>()

const showJumpPanel = ref(false)
const seekDate = ref(props.cursorNav?.maxDate || '')
const quickOffsets = ['1d', '3d', '1w', '2w', '1m', '6m', '1y', '2y']

const hasCursorNav = computed(() => {
  const c = props.cursorNav
  if (!c) return false
  return Boolean(c.firstUrl || c.prevUrl || c.nextUrl || c.lastUrl || c.hasJumpSeek)
})

const hasAnyNav = computed(() => {
  return hasCursorNav.value || Boolean(props.numericPages && props.numericPages.length > 0)
})

function buildSeekOrJumpUrl(paramName: 'seek' | 'jump', value: string): string {
  const base = props.cursorNav?.nextUrl || props.cursorNav?.prevUrl || props.cursorNav?.rangeBaseUrl || window.location.href
  try {
    const u = new URL(base, window.location.origin)
    u.searchParams.delete('seek')
    u.searchParams.delete('jump')
    u.searchParams.set(paramName, value)
    return u.href
  } catch {
    return base
  }
}

function navigateJump(offset: string) {
  window.location.href = buildSeekOrJumpUrl('jump', offset)
}

function navigateSeek() {
  if (!seekDate.value) return
  window.location.href = buildSeekOrJumpUrl('seek', seekDate.value)
}
</script>

<style lang="scss" scoped>
.eh-pagination-bar {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  > .cursor-row,
  > .numeric-row {
    width: 100%;
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .pg-btn {
    min-height: 36px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: #1b2027;
    color: #e5e7eb;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    touch-action: manipulation;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    transition: background 0.15s ease, border-color 0.15s ease;

    &:hover:not(.disabled) {
      background: #2b333e;
      border-color: rgba(255, 255, 255, 0.24);
    }

    &.primary {
      background: rgba(46, 204, 113, 0.16);
      border-color: rgba(46, 204, 113, 0.45);
      color: #86efac;
    }

    &.active {
      background: #2ecc71;
      border-color: #2ecc71;
      color: #09140d;
      font-weight: 700;
    }

    &.disabled {
      opacity: 0.4;
      cursor: default;
      pointer-events: none;
    }

    &.num-btn {
      min-width: 36px;
      padding: 0 10px;
    }
  }

  > .jump-panel {
    width: 100%;
    max-width: 460px;
    padding: 12px;
    border-radius: 12px;
    background: #1b2027;
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: flex;
    flex-direction: column;
    gap: 10px;

    > .jump-offsets {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 6px;

      > .offset-chip {
        min-height: 32px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: #232a33;
        color: #f3f4f6;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;

        &:hover {
          background: rgba(46, 204, 113, 0.2);
          border-color: rgba(46, 204, 113, 0.5);
        }
      }
    }

    > .jump-date-row {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;

      > .date-input {
        flex: 1;
        min-width: 0;
        height: 36px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        background: #121519;
        color: #f3f4f6;
      }

      > .apply-btn {
        height: 36px;
        padding: 0 14px;
        border-radius: 8px;
        border: 0;
        background: #2ecc71;
        color: #09140d;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;

        &:disabled {
          opacity: 0.45;
          cursor: default;
        }
      }
    }
  }
}
</style>
