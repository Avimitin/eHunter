<template>
  <footer v-if="hasAnyNav || summaryText" class="eh-mj-statusbar mj-mat mj-mat--titlebar">
    <div class="status-left">
      <span v-if="summaryText" class="status-summary">{{ summaryText }}</span>
    </div>

    <div class="status-controls">
      <div v-if="hasCursorNav" class="cursor-group">
        <a v-if="cursorNav?.firstUrl" :href="cursorNav.firstUrl" class="mj-tb-btn">« First</a>
        <span v-else class="mj-tb-btn disabled">« First</span>

        <a v-if="cursorNav?.prevUrl" :href="cursorNav.prevUrl" class="mj-tb-btn">‹ Prev</a>
        <span v-else class="mj-tb-btn disabled">‹ Prev</span>

        <div v-if="cursorNav?.hasJumpSeek" class="jump-anchor">
          <button
            type="button"
            class="mj-tb-btn jump-toggle"
            :aria-pressed="showJumpPanel"
            @click="showJumpPanel = !showJumpPanel"
          >
            {{ i18n.jumpSeek }}…
          </button>

          <div v-if="showJumpPanel" class="jump-panel mj-mat mj-mat--popover" role="dialog" aria-label="Jump or seek">
            <div class="jump-offsets">
              <button
                v-for="off in quickOffsets"
                :key="off"
                type="button"
                class="mj-btn"
                @click="navigateJump(off)"
              >
                {{ off }}
              </button>
            </div>
            <div class="jump-date-row">
              <input
                v-model="seekDate"
                type="date"
                class="mj-field date-input"
                :min="cursorNav?.minDate || '2007-03-20'"
                :max="cursorNav?.maxDate"
              />
              <button
                type="button"
                class="mj-btn mj-btn--default"
                :disabled="!seekDate"
                @click="navigateSeek"
              >
                {{ i18n.applyBtn }}
              </button>
            </div>
          </div>
        </div>

        <a v-if="cursorNav?.nextUrl" :href="cursorNav.nextUrl" class="mj-tb-btn">Next ›</a>
        <span v-else class="mj-tb-btn disabled">Next ›</span>

        <a v-if="cursorNav?.lastUrl" :href="cursorNav.lastUrl" class="mj-tb-btn">Last »</a>
        <span v-else class="mj-tb-btn disabled">Last »</span>
      </div>

      <div v-if="numericPages && numericPages.length > 0" class="numeric-group mj-seg">
        <template v-for="pg in numericPages" :key="pg.label + (pg.url || '')">
          <a
            v-if="pg.url && !pg.active && !pg.disabled"
            :href="pg.url"
            class="num-link"
          >
            {{ pg.label }}
          </a>
          <span
            v-else
            :class="['num-span', { active: pg.active, disabled: pg.disabled }]"
          >
            {{ pg.label }}
          </span>
        </template>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { EhListPageData, EhPaginationLink } from '../../model/ehBrowse'
import { i18n } from '../../store/i18n'

const props = defineProps<{
  cursorNav?: EhListPageData['cursorNav']
  numericPages?: EhPaginationLink[]
  summaryText?: string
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
  const base =
    props.cursorNav?.nextUrl ||
    props.cursorNav?.prevUrl ||
    props.cursorNav?.rangeBaseUrl ||
    window.location.href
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
.eh-mj-statusbar {
  width: 100%;
  min-height: 28px;
  padding: 4px 10px;
  border-top: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;

  > .status-left {
    display: flex;
    flex-direction: row;
    align-items: center;

    > .status-summary {
      font-size: 11px;
      color: var(--mj-label-2);
    }
  }

  > .status-controls {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-left: auto;

    @media (max-width: 639px) {
      width: 100%;
      justify-content: center;
      margin-left: 0;
    }

    > .cursor-group {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 4px;

      .disabled {
        opacity: 0.4;
        pointer-events: none;
      }

      > .jump-anchor {
        position: relative;
        display: inline-flex;
        flex-direction: column;

        > .jump-panel {
          position: fixed;
          right: 12px;
          bottom: 40px;
          z-index: 90;
          width: min(300px, calc(100vw - 24px));
          padding: 10px;
          border-radius: var(--mj-radius-popover);
          box-shadow: var(--mj-modal-shadow);
          border: 0.5px solid var(--mj-separator);
          display: flex;
          flex-direction: column;
          gap: 8px;

          > .jump-offsets {
            display: flex;
            flex-direction: row;
            flex-wrap: wrap;
            gap: 4px;

            > button {
              min-width: 34px;
              flex: 1 0 auto;
            }
          }

          > .jump-date-row {
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 6px;

            > .date-input {
              flex: 1;
              min-width: 0;
            }
          }
        }
      }
    }

    > .numeric-group {
      > .num-link,
      > .num-span {
        min-width: 26px;
        height: 100%;
        padding: 0 7px;
        font-size: 11px;
        color: var(--mj-label);
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;

        & + * {
          border-inline-start: 1px solid var(--mj-separator);
        }

        &.active {
          background: var(--mj-selection-bg);
          color: var(--mj-accent-fg);
          font-weight: 600;
        }

        &.disabled {
          color: var(--mj-label-disabled);
        }
      }
    }
  }

  @media (max-width: 767px) {
    padding: 6px 8px;

    > .status-controls {
      > .cursor-group {
        > .mj-tb-btn,
        > .jump-anchor > .jump-toggle {
          height: 34px;
          padding: 0 10px;
          font-size: 12px;
        }

        > .jump-anchor > .jump-panel {
          left: 10px;
          right: 10px;
          width: auto;
          bottom: calc(60px + env(safe-area-inset-bottom, 0px));

          > .jump-offsets > button {
            height: 34px;
          }

          > .jump-date-row > .date-input {
            height: 34px;
            font-size: 16px;
          }
        }
      }

      > .numeric-group {
        height: 34px;
        max-width: 100%;
        overflow-x: auto;
        scrollbar-width: none;

        &::-webkit-scrollbar {
          display: none;
        }

        > .num-link,
        > .num-span {
          min-width: 34px;
          padding: 0 10px;
          font-size: 12px;
          flex-shrink: 0;
        }
      }
    }
  }
}
</style>
