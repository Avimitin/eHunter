<template>
  <Teleport to="body">
    <div
      v-if="visible"
      data-ehunter-portal="1"
      :class="['mj-root', 'eh-action-modal-portal', { 'is-inactive': !mojaveState.isWindowActive }]"
      :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
      :data-accent="mojaveState.accent"
    >
      <div class="eh-action-modal-backdrop" @click.self="close">
        <div class="eh-action-modal mj-mat mj-mat--sheet" role="dialog" aria-modal="true" :aria-label="title">
          <div class="modal-header">
            <span class="modal-title">{{ title }}</span>
            <a
              v-if="url"
              :href="url"
              target="_blank"
              rel="noopener noreferrer"
              class="mj-btn"
            >
              {{ i18n.openInNewTab }}
            </a>
          </div>

          <div class="modal-body">
            <iframe
              v-if="url"
              ref="iframeEl"
              class="modal-iframe"
              :src="url"
              @load="injectResponsiveIframeStyles"
            ></iframe>
          </div>

          <div class="modal-footer">
            <button
              type="button"
              class="mj-btn mj-btn--default modal-close-btn"
              @click="close"
            >
              {{ i18n.doneBtn }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n } from '../../store/i18n'
import { mojaveState } from '../../store/mojaveTheme'

defineProps<{
  visible: boolean
  title: string
  url: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const iframeEl = ref<HTMLIFrameElement | null>(null)

function close() {
  emit('close')
}

function injectResponsiveIframeStyles() {
  try {
    const doc = iframeEl.value?.contentDocument
    if (!doc) {
      return
    }
    if (!doc.querySelector('meta[name="viewport"]')) {
      const meta = doc.createElement('meta')
      meta.name = 'viewport'
      meta.content = 'width=device-width, initial-scale=1'
      doc.head?.appendChild(meta)
    }
    if (!doc.getElementById('ehunter-popup-responsive')) {
      const style = doc.createElement('style')
      style.id = 'ehunter-popup-responsive'
      style.textContent = `
        html, body {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 10px !important;
          box-sizing: border-box !important;
          overflow-x: hidden !important;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif !important;
          font-size: 13px !important;
          line-height: 1.4 !important;
        }
        div, table, tbody, tr, td, form, input, select, textarea, button {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        button, input[type="submit"], input[type="button"], select {
          min-height: 36px !important;
          font-size: 15px !important;
          padding: 4px 10px !important;
        }
        input[type="text"], input[type="number"], input[type="search"], textarea {
          min-height: 34px !important;
          font-size: 16px !important;
        }
      `
      doc.head?.appendChild(style)
    }
  } catch {
    // Ignore cross-origin iframe access errors
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === '.')) {
    close()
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
.eh-action-modal-portal {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  background: transparent;
  min-height: 0;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
}

.eh-action-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  background: var(--mj-scrim);
  padding: 0 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;

  > .eh-action-modal {
    width: 100%;
    max-width: 640px;
    height: min(82dvh, 560px);
    color: var(--mj-label);
    border: 0.5px solid var(--mj-separator);
    border-top: 0;
    border-radius: 0 0 var(--mj-radius-window) var(--mj-radius-window);
    overflow: hidden;
    box-shadow: var(--mj-modal-shadow);
    animation: mj-sheet-drop var(--mj-dur-slow) var(--mj-ease);
    display: flex;
    flex-direction: column;

    > .modal-header {
      flex-shrink: 0;
      padding: 10px 14px;
      border-bottom: 1px solid var(--mj-separator);
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 10px;

      > .modal-title {
        font: 700 13px/1.2 var(--mj-font);
        color: var(--mj-label);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    > .modal-body {
      flex: 1;
      min-height: 0;
      background: var(--mj-content-bg);
      display: flex;
      flex-direction: column;

      > .modal-iframe {
        width: 100%;
        height: 100%;
        flex: 1;
        border: 0;
        background: #ffffff;
      }
    }

    > .modal-footer {
      flex-shrink: 0;
      padding: 10px 14px;
      border-top: 1px solid var(--mj-separator);
      display: flex;
      flex-direction: row;
      justify-content: flex-end;
      gap: 10px;
    }
  }
}

@keyframes mj-sheet-drop {
  from {
    transform: translateY(-24px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

@keyframes mj-sheet-rise {
  from {
    transform: translateY(24px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

@media (max-width: 767px) {
  .eh-action-modal-backdrop {
    padding: 0;
    justify-content: flex-end;

    > .eh-action-modal {
      max-width: none;
      height: min(86dvh, 660px);
      border-top: 0.5px solid var(--mj-separator);
      border-bottom: 0;
      border-radius: 10px 10px 0 0;
      animation: mj-sheet-rise var(--mj-dur) var(--mj-ease);

      > .modal-header {
        padding: 10px 12px;

        > .mj-btn {
          height: 34px;
        }
      }

      > .modal-footer {
        padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));

        > .modal-close-btn {
          flex: 1;
          height: 38px;
          font-size: 13.5px;
          font-weight: 600;
        }
      }
    }
  }
}
</style>
