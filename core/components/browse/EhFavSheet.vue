<template>
  <EhMobileSheet
    :visible="visible"
    :title="i18n.favoritesBtn"
    @close="$emit('close')"
  >
    <div v-if="loading" class="fav-sheet-state" data-eh-fav-loading="1">
      <span class="state-text">Loading favorites…</span>
    </div>

    <div v-else-if="loadError" class="fav-sheet-state" data-eh-fav-error="1">
      <span class="state-text">{{ loadError }}</span>
      <button
        type="button"
        class="mj-btn mj-btn--default"
        @click="openFallbackModal"
      >
        {{ i18n.openInNewTab }}
      </button>
    </div>

    <template v-else>
      <div class="fav-folder-list" role="radiogroup" :aria-label="i18n.favoritesBtn">
        <button
          v-for="folder in folders"
          :key="folder.favcat"
          type="button"
          role="radio"
          :data-eh-favcat="folder.favcat"
          :aria-checked="selectedFavcat === folder.favcat"
          :class="['fav-folder-row', { selected: selectedFavcat === folder.favcat }]"
          :disabled="submitting"
          @click="selectFolder(folder.favcat, $event)"
          @dblclick.prevent="submitFavorite(folder.favcat)"
        >
          <span class="fav-folder-dot" :style="{ backgroundColor: folder.color }"></span>
          <span class="fav-folder-name">{{ folder.label }}</span>
          <span v-if="selectedFavcat === folder.favcat" class="fav-folder-check" aria-hidden="true">✓</span>
        </button>
      </div>

      <div class="mob-sheet-section fav-note-wrap">
        <label class="fav-note-label" for="eh-mob-favnote">Note</label>
        <textarea
          id="eh-mob-favnote"
          v-model="favNote"
          rows="2"
          maxlength="200"
          class="mj-field fav-note-input"
          :placeholder="i18n.favNotePlaceholder"
        ></textarea>
      </div>

      <div v-if="submitError" class="fav-submit-error">{{ submitError }}</div>
    </template>

    <template v-if="!loading && !loadError" #footer>
      <button
        v-if="canRemove"
        type="button"
        class="mj-btn fav-remove-btn"
        data-eh-fav-remove="1"
        :disabled="submitting"
        @click="submitFavorite('favdel')"
      >
        {{ i18n.removeFavBtn }}
      </button>
      <button
        type="button"
        class="mj-btn mj-btn--default fav-save-btn"
        data-eh-fav-save="1"
        :disabled="submitting || !selectedFavcat"
        @click="submitFavorite(selectedFavcat)"
      >
        {{ i18n.saveBtn }}
      </button>
    </template>
  </EhMobileSheet>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { i18n } from '../../store/i18n'
import { readCachedFavFolderNames, writeCachedFavFolderNames } from '../../utils/favFolderCache'
import EhMobileSheet from './EhMobileSheet.vue'

interface FavFolderOption {
  favcat: string
  label: string
  color: string
  checked: boolean
}

const EH_FAV_COLORS = [
  '#4A4A4A',
  '#B8433E',
  '#C47228',
  '#B89E36',
  '#3D8B4C',
  '#5A9E50',
  '#3A8E96',
  '#3B6BB3',
  '#7D4698',
  '#B34F8C'
]

const props = defineProps<{
  visible: boolean
  url: string
  isTestMode?: boolean
  initialFavorited?: boolean
  initialTitle?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', payload: { isFavorited: boolean; folderLabel: string; favcat: string }): void
  (e: 'fallback-modal', url: string): void
}>()

const loading = ref(false)
const submitting = ref(false)
const loadError = ref('')
const submitError = ref('')
const folders = ref<FavFolderOption[]>([])
const selectedFavcat = ref('0')
const favNote = ref('')
const canRemove = ref(false)
const actionUrl = ref('')
const applyFieldName = ref('submit')
const applyValue = ref('Apply Changes')
const hiddenFields = ref<Array<[string, string]>>([])
let lastTap: { favcat: string; time: number } | null = null

function selectFolder(favcat: string, event: MouseEvent) {
  selectedFavcat.value = favcat
  // Some touch browsers send two single clicks without a native dblclick.
  if (event.detail === 1 && lastTap?.favcat === favcat && event.timeStamp - lastTap.time < 350) {
    void submitFavorite(favcat)
    return
  }
  lastTap = event.detail === 1 ? { favcat, time: event.timeStamp } : null
}

function openFallbackModal() {
  const target = props.url
  emit('close')
  emit('fallback-modal', target)
}

function populateMockFolders() {
  loading.value = false
  loadError.value = ''
  submitError.value = ''
  const defaultIdx = 0
  const cached = readCachedFavFolderNames()
  folders.value = Array.from({ length: 10 }, (_, idx) => ({
    favcat: String(idx),
    label: cached[String(idx)] || `Favorites ${idx}`,
    color: EH_FAV_COLORS[idx] || EH_FAV_COLORS[0],
    checked: idx === defaultIdx
  }))
  selectedFavcat.value = String(defaultIdx)
  favNote.value = ''
  canRemove.value = Boolean(props.initialFavorited)
  actionUrl.value = props.url
}

async function loadPopupData() {
  if (props.isTestMode) {
    populateMockFolders()
    return
  }
  if (!props.url) {
    loadError.value = 'Unavailable'
    return
  }

  loading.value = true
  loadError.value = ''
  submitError.value = ''
  folders.value = []

  try {
    const res = await window.fetch(props.url, { credentials: 'include' })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    const html = await res.text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const form = doc.querySelector('#galpop, form[action*="gallerypopups"], form') as HTMLFormElement | null
    const radios = form ? Array.from(form.querySelectorAll('input[name="favcat"]')) as HTMLInputElement[] : []
    if (!form || radios.length === 0) {
      loadError.value = 'Login required or popup unavailable'
      loading.value = false
      return
    }

    const parsedAction = form.getAttribute('action') || props.url
    try {
      actionUrl.value = new URL(parsedAction, props.url).href
    } catch {
      actionUrl.value = props.url
    }

    const parsedHidden: Array<[string, string]> = []
    form.querySelectorAll('input[type="hidden"]').forEach((input) => {
      const el = input as HTMLInputElement
      if (el.name) {
        parsedHidden.push([el.name, el.value])
      }
    })
    hiddenFields.value = parsedHidden

    const applyBtn = form.querySelector('input[name="apply"], input[name="submit"], button[name="apply"], input[type="submit"]') as
      | HTMLInputElement
      | HTMLButtonElement
      | null
    applyFieldName.value = applyBtn?.getAttribute('name') || 'submit'
    applyValue.value = applyBtn?.getAttribute('value') || applyBtn?.value || 'Apply Changes'

    const cachedNames = readCachedFavFolderNames()
    const discoveredNames: Record<string, string> = {}
    let foundDel = Boolean(props.initialFavorited)
    let pickedCat = ''
    const nextFolders: FavFolderOption[] = []

    const resolveSingleRadioRow = (radio: HTMLInputElement): Element | null => {
      if (radio.id) {
        const onclickMatch = Array.from(form.querySelectorAll('[onclick]')).find((el) => {
          const handler = el.getAttribute('onclick') || ''
          return handler.includes(radio.id) && el.querySelectorAll('input[name="favcat"]').length === 1
        })
        if (onclickMatch) {
          return onclickMatch
        }
      }
      let cur: Element | null = radio.parentElement
      let best: Element | null = cur
      while (cur && cur !== form) {
        if (cur.querySelectorAll('input[name="favcat"]').length > 1) {
          break
        }
        best = cur
        cur = cur.parentElement
      }
      return best
    }

    radios.forEach((radio) => {
      const val = (radio.value || '').trim()
      if (val === 'favdel') {
        foundDel = true
        return
      }
      const numIdx = parseInt(val, 10)
      const color = Number.isFinite(numIdx) && EH_FAV_COLORS[numIdx] ? EH_FAV_COLORS[numIdx] : EH_FAV_COLORS[0]
      const rowEl = resolveSingleRadioRow(radio)
      const labelEl = radio.id ? form.querySelector(`label[for="${radio.id}"]`) : null
      const rawText =
        (labelEl?.textContent || '').replace(/\s+/g, ' ').trim() ||
        (rowEl?.textContent || '').replace(/\s+/g, ' ').trim() ||
        (rowEl?.querySelector('[title]')?.getAttribute('title') || '').replace(/\s+/g, ' ').trim() ||
        cachedNames[val] ||
        `Favorites ${val}`
      if (/^[0-9]$/.test(val) && rawText) {
        discoveredNames[val] = rawText
      }
      if (radio.checked) {
        pickedCat = val
      }
      nextFolders.push({
        favcat: val,
        label: rawText,
        color,
        checked: radio.checked
      })
    })
    if (Object.keys(discoveredNames).length > 0) {
      writeCachedFavFolderNames(discoveredNames)
    }

    if (nextFolders.length === 0) {
      loadError.value = 'Unable to parse favorite folders'
      loading.value = false
      return
    }

    folders.value = nextFolders
    selectedFavcat.value = pickedCat || nextFolders[0].favcat
    canRemove.value = foundDel
    const noteEl = form.querySelector('textarea[name="favnote"]') as HTMLTextAreaElement | null
    favNote.value = noteEl?.value || ''
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : 'Failed to load favorites'
  } finally {
    loading.value = false
  }
}

async function submitFavorite(targetFavcat: string) {
  if (submitting.value || !targetFavcat) {
    return
  }
  lastTap = null
  const chosenFolder = folders.value.find((f) => f.favcat === targetFavcat)
  const isRemoving = targetFavcat === 'favdel'

  if (props.isTestMode) {
    emit('saved', {
      isFavorited: !isRemoving,
      folderLabel: isRemoving ? i18n.value.favoritesBtn : chosenFolder?.label || `Favorites ${targetFavcat}`,
      favcat: targetFavcat
    })
    emit('close')
    return
  }

  submitting.value = true
  submitError.value = ''
  try {
    const body = new URLSearchParams()
    for (const [k, v] of hiddenFields.value) {
      body.append(k, v)
    }
    body.set('favcat', targetFavcat)
    body.set('favnote', favNote.value)
    body.set('update', '1')
    body.set(applyFieldName.value || 'submit', applyValue.value || 'Apply Changes')

    const res = await window.fetch(actionUrl.value || props.url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body.toString()
    })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }

    emit('saved', {
      isFavorited: !isRemoving,
      folderLabel: isRemoving ? i18n.value.favoritesBtn : chosenFolder?.label || `Favorites ${targetFavcat}`,
      favcat: targetFavcat
    })
    emit('close')
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : 'Failed to update favorite'
  } finally {
    submitting.value = false
  }
}

watch(
  () => [props.visible, props.url] as const,
  ([vis]) => {
    lastTap = null
    if (vis) {
      void loadPopupData()
    }
  },
  { immediate: true }
)
</script>

<style lang="scss" scoped>
.fav-sheet-state {
  padding: 20px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;

  > .state-text {
    font-size: 12.5px;
    color: var(--mj-label-2);
    text-align: center;
  }
}

.fav-folder-list {
  border: 0.5px solid var(--mj-separator);
  border-radius: 5px;
  background: var(--mj-row-alt-bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;

  > .fav-folder-row {
    touch-action: manipulation;
    width: 100%;
    min-height: 38px;
    padding: 6px 10px;
    border: 0;
    border-bottom: 0.5px solid var(--mj-separator);
    background: transparent;
    color: var(--mj-label);
    font: 500 13px/1.25 var(--mj-font);
    text-align: left;
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;

    &:last-child {
      border-bottom: 0;
    }

    &.selected {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);
      font-weight: 600;
    }

    > .fav-folder-dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      flex-shrink: 0;
      border: 0.5px solid rgba(255, 255, 255, 0.25);
    }

    > .fav-folder-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    > .fav-folder-check {
      flex-shrink: 0;
      font-size: 13px;
      font-weight: 700;
    }
  }
}

.fav-note-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;

  > .fav-note-label {
    font: 700 11px/1.2 var(--mj-font);
    color: var(--mj-label-2);
    text-transform: uppercase;
  }

  > .fav-note-input {
    width: 100%;
    min-height: 54px;
    padding: 7px 9px;
    border-radius: 5px;
    font-size: 15px;
    resize: vertical;
  }
}

.fav-submit-error {
  padding: 6px 8px;
  border-radius: 5px;
  background: rgba(255, 69, 58, 0.14);
  color: var(--mj-red);
  font-size: 12px;
}

.fav-remove-btn {
  height: 38px;
  padding: 0 12px;
  font-size: 13px;
  color: var(--mj-red);
}

.fav-save-btn {
  flex: 1;
  height: 38px;
  font-size: 13px;
  font-weight: 600;
}
</style>
