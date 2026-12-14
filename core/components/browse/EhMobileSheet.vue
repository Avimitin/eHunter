<template>
  <Teleport to="body">
    <div
      v-if="visible"
      data-ehunter-portal="1"
      :class="['mj-root', 'eh-mobile-sheet-portal', { 'is-inactive': !mojaveState.isWindowActive }]"
      :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
      :data-accent="mojaveState.accent"
    >
      <div class="sheet-backdrop" @click.self="emit('close')">
        <section
          class="eh-mobile-sheet mj-mat mj-mat--sheet"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          :style="{ maxHeight }"
          @click.stop
        >
          <div class="sheet-grabber-wrap" aria-hidden="true">
            <span class="sheet-grabber"></span>
          </div>

          <header class="sheet-header">
            <span class="sheet-title">{{ title }}</span>
            <div class="sheet-header-actions">
              <slot name="header-right" />
              <button
                type="button"
                class="mj-btn sheet-done-btn"
                @click="emit('close')"
              >
                {{ i18n.doneBtn }}
              </button>
            </div>
          </header>

          <div :class="['sheet-body', { 'no-footer': !$slots.footer }]">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="sheet-footer">
            <slot name="footer" />
          </footer>
        </section>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { i18n } from '../../store/i18n'
import { mojaveState } from '../../store/mojaveTheme'

withDefaults(
  defineProps<{
    visible: boolean
    title: string
    maxHeight?: string
  }>(),
  {
    maxHeight: '84dvh'
  }
)

const emit = defineEmits<{
  (e: 'close'): void
}>()

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === '.')) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style lang="scss" scoped>
.eh-mobile-sheet-portal {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  background: transparent;
  min-height: 0;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
}

.sheet-backdrop {
  position: fixed;
  inset: 0;
  background: var(--mj-scrim);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: stretch;
}

.eh-mobile-sheet {
  width: 100%;
  border-radius: 10px 10px 0 0;
  border: 0.5px solid var(--mj-separator);
  border-bottom: 0;
  box-shadow: var(--mj-modal-shadow);
  color: var(--mj-label);
  overflow: hidden;
  animation: eh-mj-sheet-rise var(--mj-dur) var(--mj-ease);
  display: flex;
  flex-direction: column;

  > .sheet-grabber-wrap {
    padding: 6px 0 2px;
    flex-shrink: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;

    > .sheet-grabber {
      width: 36px;
      height: 4px;
      border-radius: 2px;
      background: var(--mj-label-3);
    }
  }

  > .sheet-header {
    flex-shrink: 0;
    padding: 4px 12px 9px;
    border-bottom: 1px solid var(--mj-separator);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    > .sheet-title {
      font: 700 14px/1.25 var(--mj-font);
      color: var(--mj-label);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }

    > .sheet-header-actions {
      flex-shrink: 0;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;

      > .sheet-done-btn {
        height: 30px;
        min-width: 56px;
        font-weight: 600;
      }
    }
  }

  > .sheet-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    padding: 10px 12px;
    background: var(--mj-content-bg);
    display: flex;
    flex-direction: column;
    gap: 12px;

    &.no-footer {
      padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    }
  }

  > .sheet-footer {
    flex-shrink: 0;
    padding: 8px 12px calc(10px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--mj-separator);
    background: var(--mj-mat-titlebar);
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }
}

@keyframes eh-mj-sheet-rise {
  from {
    transform: translateY(24px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
</style>
