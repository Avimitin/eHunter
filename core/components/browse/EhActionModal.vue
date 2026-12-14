<template>
  <Teleport to="body">
    <div v-if="visible" class="eh-action-modal-backdrop" @click.self="close">
      <div class="eh-action-modal" role="dialog" aria-modal="true" :aria-label="title">
        <div class="modal-header">
          <div class="modal-title">{{ title }}</div>
          <div class="modal-actions">
            <a
              v-if="url"
              :href="url"
              target="_blank"
              rel="noopener noreferrer"
              class="modal-link-btn"
            >
              {{ i18n.openInNewTab }} ↗
            </a>
            <button
              type="button"
              class="modal-close-btn"
              aria-label="Close"
              @click="close"
            >
              ×
            </button>
          </div>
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
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n } from '../../store/i18n'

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
          padding: 12px !important;
          box-sizing: border-box !important;
          overflow-x: hidden !important;
          font-size: 14px !important;
          line-height: 1.5 !important;
        }
        div, table, tbody, tr, td, form, input, select, textarea, button {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        input[type="submit"], button {
          min-height: 36px;
          padding: 6px 14px;
        }
      `
      doc.head?.appendChild(style)
    }
  } catch {
    // Ignore cross-origin iframe access errors
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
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
.eh-action-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(4px);
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;

  > .eh-action-modal {
    width: 100%;
    max-width: 680px;
    height: min(84dvh, 620px);
    background: #1b2027;
    color: #f3f4f6;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
    display: flex;
    flex-direction: column;

    > .modal-header {
      flex-shrink: 0;
      padding: 10px 14px;
      background: #232a33;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 10px;

      > .modal-title {
        font-size: 15px;
        font-weight: 700;
        color: #f9fafb;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      > .modal-actions {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;

        > .modal-link-btn {
          min-height: 34px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.06);
          color: #d1d5db;
          font-size: 12px;
          font-weight: 600;
          text-decoration: none;
          display: inline-flex;
          flex-direction: row;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(255, 255, 255, 0.14);
            color: #ffffff;
          }
        }

        > .modal-close-btn {
          width: 38px;
          height: 38px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.06);
          color: #f3f4f6;
          font-size: 20px;
          line-height: 1;
          cursor: pointer;
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: center;

          &:hover {
            background: rgba(239, 68, 68, 0.25);
            border-color: rgba(239, 68, 68, 0.5);
          }
        }
      }
    }

    > .modal-body {
      flex: 1;
      min-height: 0;
      background: #e5e7eb;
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
  }
}
</style>
