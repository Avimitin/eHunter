<template>
  <div
    :class="['mj-root', 'eh-browse-root', 'eh-mytags-app', { 'is-inactive': !mojaveState.isWindowActive }]"
    :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
    :data-accent="mojaveState.accent"
    :data-hand="mojaveState.handedness"
    data-eh-mytags-app="1"
  >
    <!-- Sticky Top Summary & Filter Segmented Bar -->
    <header class="mytags-top-bar mj-mat mj-mat--titlebar">
      <div class="top-title-row">
        <div class="title-group">
          <h1 class="top-title">{{ i18n.myTagsTitle }}</h1>
          <span class="top-count">{{ tagsState.length }}</span>
        </div>

        <select
          v-if="data.tagsets.length > 0"
          v-model="selectedTagset"
          class="mj-popup tagset-select"
          aria-label="Tagset"
          @change="switchTagset"
        >
          <option v-for="ts in data.tagsets" :key="ts.value" :value="ts.value">
            {{ ts.label }}
          </option>
        </select>
      </div>

      <div role="tablist" aria-label="Tag filter" class="mj-seg mytags-filter-seg">
        <button
          type="button"
          role="tab"
          data-eh-mytags-tab="all"
          :aria-selected="activeTab === 'all'"
          :aria-pressed="activeTab === 'all'"
          @click="activeTab = 'all'"
        >
          All ({{ tagsState.length }})
        </button>
        <button
          type="button"
          role="tab"
          data-eh-mytags-tab="watched"
          :aria-selected="activeTab === 'watched'"
          :aria-pressed="activeTab === 'watched'"
          @click="activeTab = 'watched'"
        >
          {{ i18n.watchedLabel }} ({{ watchedCount }})
        </button>
        <button
          type="button"
          role="tab"
          data-eh-mytags-tab="hidden"
          :aria-selected="activeTab === 'hidden'"
          :aria-pressed="activeTab === 'hidden'"
          @click="activeTab = 'hidden'"
        >
          {{ i18n.hiddenLabel }} ({{ hiddenCount }})
        </button>
      </div>
    </header>

    <!-- Active Tag Filter Summary Strip -->
    <div v-if="filterQuery.trim()" class="mytags-active-filter">
      <button type="button" class="active-filter-btn" @click="showFilterSheet = true">
        <span>{{ i18n.filterTagsTitle }}: "{{ filterQuery.trim() }}" ({{ filteredTags.length }}/{{ tagsState.length }})</span>
      </button>
      <button type="button" class="mj-tb-btn active-filter-clear" @click="filterQuery = ''">
        {{ i18n.clearBtn }}
      </button>
    </div>

    <!-- Scrollable Dense Tag Rows -->
    <main class="mytags-list-well">
      <div v-if="filteredTags.length === 0" class="mytags-empty">
        <span>{{ i18n.noResults }}</span>
      </div>

      <div v-else class="mytags-list">
        <div
          v-for="tag in filteredTags"
          :key="tag.id"
          :data-eh-mytag-id="tag.id"
          class="mytag-row"
        >
          <button
            type="button"
            class="mytag-main-btn"
            @click="openEditSheet(tag)"
          >
            <span
              class="tag-color-dot"
              :style="{ backgroundColor: tag.color || 'var(--mj-gray)' }"
            ></span>
            <span class="tag-text-col">
              <span class="tag-name-text">{{ tag.shortName }}</span>
              <span class="tag-meta-sub">
                <span v-if="tag.namespace">{{ tag.namespace }}</span>
                <span class="tag-weight-mono">{{ Number(tag.weight) > 0 ? `+${tag.weight}` : tag.weight }}</span>
              </span>
            </span>
          </button>

          <div class="mytag-actions">
            <button
              type="button"
              :aria-pressed="tag.watched"
              :data-eh-watch-toggle="tag.id"
              :class="['mj-tb-btn', 'tag-state-btn', { 'state-watch': tag.watched }]"
              @click="toggleTagWatched(tag)"
            >
              {{ i18n.watchedLabel }}
            </button>
            <button
              type="button"
              :aria-pressed="tag.hidden"
              :data-eh-hide-toggle="tag.id"
              :class="['mj-tb-btn', 'tag-state-btn', { 'state-hide': tag.hidden }]"
              @click="toggleTagHidden(tag)"
            >
              {{ i18n.hiddenLabel }}
            </button>
          </div>
        </div>
      </div>
    </main>

    <!-- Mobile Compact Icon-Only Floating Side Pill -->
    <EhMobileFloatingPill
      ariaLabel="My Tags bar"
      :has-indicator="Boolean(filterQuery.trim())"
      :disabled-collapse="hasOpenMobileSheet"
    >
      <button
        type="button"
        class="mob-pill-btn"
        data-eh-mytags-filter="1"
        :aria-label="i18n.filterTagsTitle"
        :title="i18n.filterTagsTitle"
        @click="showFilterSheet = true"
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M11.742 10.344a6.5 6.5 0 10-1.397 1.398h-.001l3.85 3.85a1 1 0 001.415-1.414l-3.85-3.85zm-5.242.656a5 5 0 110-10 5 5 0 010 10z" />
        </svg>
        <span v-if="filterQuery.trim()" class="pill-dot" aria-hidden="true"></span>
      </button>

      <button
        type="button"
        class="mob-pill-btn is-accent"
        data-eh-mytags-add="1"
        :aria-label="i18n.addTagBtn"
        :title="i18n.addTagBtn"
        @click="openAddSheet"
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M8 2a.75.75 0 01.75.75v4.5h4.5a.75.75 0 010 1.5h-4.5v4.5a.75.75 0 01-1.5 0v-4.5h-4.5a.75.75 0 010-1.5h4.5v-4.5A.75.75 0 018 2z" />
        </svg>
      </button>

      <button
        v-if="internalNavLinks.length > 0"
        type="button"
        class="mob-pill-btn"
        data-eh-mobile-sections="1"
        :aria-label="i18n.sectionsBtn"
        :title="i18n.sectionsBtn"
        @click="showSectionsSheet = true"
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M2 3.5A1.5 1.5 0 013.5 2h3.172a1.5 1.5 0 011.06.44l.829.828a.5.5 0 00.353.146H12.5A1.5 1.5 0 0114 4.914V12.5A1.5 1.5 0 0112.5 14h-9A1.5 1.5 0 012 12.5v-9z" />
        </svg>
      </button>

      <span class="mob-pill-sep" aria-hidden="true"></span>

      <button
        type="button"
        class="mob-pill-btn"
        data-eh-mobile-back="1"
        aria-label="Back"
        title="Back"
        @click="handleBack"
      >
        <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M10.5 13L5.5 8l5-5 1.06 1.06L7.62 8l3.94 3.94z" />
        </svg>
      </button>

      <button
        type="button"
        class="mob-pill-btn"
        data-eh-mobile-prefs="1"
        :aria-label="i18n.prefsAndMenu"
        :title="i18n.prefsAndMenu"
        @click="showPrefsSheet = true"
      >
        ⋯
      </button>
    </EhMobileFloatingPill>

    <!-- Sheet 0: Filter Tags -->
    <EhMobileSheet
      :visible="showFilterSheet"
      :title="i18n.filterTagsTitle"
      @close="showFilterSheet = false"
    >
      <div class="mob-sheet-section">
        <div class="mytags-sheet-filter-box">
          <svg class="filter-glass" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path fill="currentColor" d="M11.742 10.344a6.5 6.5 0 10-1.397 1.398h-.001l3.85 3.85a1 1 0 001.415-1.414l-3.85-3.85zm-5.242.656a5 5 0 110-10 5 5 0 010 10z" />
          </svg>
          <input
            v-model="filterQuery"
            type="search"
            enterkeyhint="search"
            class="mj-field mob-sheet-input filter-input-padded"
            :placeholder="i18n.filterTagsPlaceholder"
            :aria-label="i18n.filterTagsTitle"
            @keydown.enter.prevent="showFilterSheet = false"
          />
          <button
            v-if="filterQuery"
            type="button"
            class="filter-clear-x"
            :aria-label="i18n.clearBtn"
            @click="filterQuery = ''"
          >
            ×
          </button>
        </div>
        <span class="mytags-filter-match-count">{{ filteredTags.length }} / {{ tagsState.length }}</span>
      </div>

      <template #footer>
        <button type="button" class="mj-btn mob-footer-btn" @click="filterQuery = ''">
          {{ i18n.clearBtn }}
        </button>
        <button type="button" class="mj-btn mj-btn--default mob-footer-primary" @click="showFilterSheet = false">
          {{ i18n.doneBtn }}
        </button>
      </template>
    </EhMobileSheet>

    <!-- Sheet 1: Add Tag -->
    <EhMobileSheet
      :visible="showAddSheet"
      :title="i18n.addTagBtn"
      @close="showAddSheet = false"
    >
      <div class="mob-sheet-section">
        <label class="mob-sec-heading" for="eh-add-tag-name">Tag Name</label>
        <input
          id="eh-add-tag-name"
          v-model="newTag.name"
          type="text"
          class="mj-field mob-sheet-input"
          placeholder="namespace:tag name"
          data-eh-add-tag-input="1"
        />
      </div>

      <div class="mob-sheet-section">
        <div class="mob-check-list">
          <label class="mob-check-row">
            <span>{{ i18n.watchedLabel }}</span>
            <input v-model="newTag.watched" type="checkbox" class="mob-checkbox" />
          </label>
          <label class="mob-check-row">
            <span>{{ i18n.hiddenLabel }}</span>
            <input v-model="newTag.hidden" type="checkbox" class="mob-checkbox" />
          </label>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.tagWeight }} & {{ i18n.tagColor }}</span>
        <div class="tag-props-row">
          <input
            v-model="newTag.weight"
            type="number"
            min="-99"
            max="99"
            class="mj-field prop-weight-input"
            aria-label="Weight"
          />
          <input
            v-model="newTagColorPicker"
            type="color"
            class="prop-color-picker"
            aria-label="Color"
          />
          <input
            v-model="newTag.color"
            type="text"
            placeholder="#RRGGBB"
            class="mj-field prop-color-text"
            aria-label="Color hex"
          />
        </div>
      </div>

      <template #footer>
        <button
          type="button"
          class="mj-btn mob-footer-btn"
          @click="showAddSheet = false"
        >
          {{ i18n.clearBtn }}
        </button>
        <button
          type="button"
          class="mj-btn mj-btn--default mob-footer-primary"
          data-eh-add-tag-submit="1"
          :disabled="!newTag.name.trim() || submitting"
          @click="submitAddTag"
        >
          {{ i18n.addTagBtn }}
        </button>
      </template>
    </EhMobileSheet>

    <!-- Sheet 2: Edit Tag -->
    <EhMobileSheet
      :visible="Boolean(editingTag)"
      :title="editingTag ? editingTag.name : ''"
      @close="editingTag = null"
    >
      <template v-if="editingTag">
        <div class="mob-sheet-section">
          <a :href="editingTag.url" class="mj-btn edit-search-link">Search Galleries with Tag ↗</a>
        </div>

        <div class="mob-sheet-section">
          <div class="mob-check-list">
            <label class="mob-check-row">
              <span>{{ i18n.watchedLabel }}</span>
              <input v-model="editDraft.watched" type="checkbox" class="mob-checkbox" />
            </label>
            <label class="mob-check-row">
              <span>{{ i18n.hiddenLabel }}</span>
              <input v-model="editDraft.hidden" type="checkbox" class="mob-checkbox" />
            </label>
          </div>
        </div>

        <div class="mob-sheet-section">
          <span class="mob-sec-heading">{{ i18n.tagWeight }} & {{ i18n.tagColor }}</span>
          <div class="tag-props-row">
            <input
              v-model="editDraft.weight"
              type="number"
              min="-99"
              max="99"
              class="mj-field prop-weight-input"
              aria-label="Weight"
            />
            <input
              v-model="editColorPicker"
              type="color"
              class="prop-color-picker"
              aria-label="Color"
            />
            <input
              v-model="editDraft.color"
              type="text"
              placeholder="#RRGGBB"
              class="mj-field prop-color-text"
              aria-label="Color hex"
            />
            <button type="button" class="mj-btn" @click="editDraft.color = ''">Default</button>
          </div>
        </div>
      </template>

      <template v-if="editingTag" #footer>
        <button
          type="button"
          class="mj-btn fav-remove-btn"
          data-eh-edit-tag-delete="1"
          @click="deleteEditingTag"
        >
          Delete
        </button>
        <button
          type="button"
          class="mj-btn mj-btn--default mob-footer-primary"
          data-eh-edit-tag-save="1"
          @click="saveEditingTag"
        >
          {{ i18n.saveBtn }}
        </button>
      </template>
    </EhMobileSheet>

    <!-- Sheet 3: Sections Navigation -->
    <EhMobileSheet
      :visible="showSectionsSheet"
      :title="i18n.sectionsBtn"
      @close="showSectionsSheet = false"
    >
      <div class="mob-nav-list">
        <a
          v-for="link in internalNavLinks"
          :key="link.url + link.label"
          :href="link.url"
          :aria-current="link.active ? 'page' : undefined"
          :class="['mob-nav-row', { active: link.active }]"
          @click="showSectionsSheet = false"
        >
          <span>{{ link.label }}</span>
          <span class="row-arrow">›</span>
        </a>
      </div>
    </EhMobileSheet>

    <!-- Sheet 4: Preferences & Original UI -->
    <EhMobileSheet
      :visible="showPrefsSheet"
      :title="i18n.prefsAndMenu"
      @close="showPrefsSheet = false"
    >
      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.appearance }}</span>
        <div role="radiogroup" class="mj-seg mob-full-seg">
          <button type="button" role="radio" :aria-checked="mojaveState.appearance === 'auto'" @click="setMojaveAppearance('auto')">
            {{ i18n.appearanceAuto }}
          </button>
          <button type="button" role="radio" :aria-checked="mojaveState.appearance === 'light'" @click="setMojaveAppearance('light')">
            {{ i18n.appearanceLight }}
          </button>
          <button type="button" role="radio" :aria-checked="mojaveState.appearance === 'dark'" @click="setMojaveAppearance('dark')">
            {{ i18n.appearanceDark }}
          </button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.accentColor }}</span>
        <div class="mob-accent-swatches">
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

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.handednessLabel }}</span>
        <div role="radiogroup" :aria-label="i18n.handednessLabel" class="mj-seg mob-full-seg">
          <button
            type="button"
            role="radio"
            data-eh-hand="left"
            :aria-checked="mojaveState.handedness === 'left'"
            @click="setMojaveHandedness('left')"
          >
            {{ i18n.leftHand }}
          </button>
          <button
            type="button"
            role="radio"
            data-eh-hand="right"
            :aria-checked="mojaveState.handedness === 'right'"
            @click="setMojaveHandedness('right')"
          >
            {{ i18n.rightHand }}
          </button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">Language</span>
        <div role="radiogroup" class="mj-seg mob-full-seg">
          <button type="button" role="radio" :aria-checked="lang === 'en'" @click="setLang('en')">English</button>
          <button type="button" role="radio" :aria-checked="lang === 'cn'" @click="setLang('cn')">简体中文</button>
          <button type="button" role="radio" :aria-checked="lang === 'jp'" @click="setLang('jp')">日本語</button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <button
          type="button"
          class="mj-btn mob-original-btn"
          data-eh-original-btn="1"
          @click="triggerOriginalUi"
        >
          {{ i18n.originalUi }}
        </button>
      </div>
    </EhMobileSheet>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { EhMyTagItem, EhMyTagsPageData } from '../../model/ehBrowse'
import { i18n, lang, setLang } from '../../store/i18n'
import {
  MOJAVE_ACCENTS,
  initMojaveTheme,
  mojaveState,
  setMojaveAccent,
  setMojaveAppearance,
  setMojaveHandedness
} from '../../store/mojaveTheme'
import { writeCachedWatchedTags } from '../../utils/watchedTagsCache'
import EhMobileSheet from './EhMobileSheet.vue'
import EhMobileFloatingPill from './EhMobileFloatingPill.vue'

const props = defineProps<{
  data: EhMyTagsPageData
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

initMojaveTheme()

const tagsState = ref<EhMyTagItem[]>(props.data.tags.map((t) => ({ ...t })))
const selectedTagset = ref(props.data.currentTagset || '1')
const activeTab = ref<'all' | 'watched' | 'hidden'>('all')
const filterQuery = ref('')

const showFilterSheet = ref(false)
const showAddSheet = ref(false)
const showSectionsSheet = ref(false)
const showPrefsSheet = ref(false)
const submitting = ref(false)

const newTag = reactive({
  name: '',
  watched: true,
  hidden: false,
  weight: '10',
  color: ''
})

const newTagColorPicker = computed({
  get: () => (/^#[0-9a-fA-F]{6}$/.test(newTag.color) ? newTag.color : '#8C8C8C'),
  set: (v: string) => {
    newTag.color = v
  }
})

const editingTag = ref<EhMyTagItem | null>(null)
const editDraft = reactive({
  watched: false,
  hidden: false,
  weight: '10',
  color: ''
})

const editColorPicker = computed({
  get: () => (/^#[0-9a-fA-F]{6}$/.test(editDraft.color) ? editDraft.color : '#8C8C8C'),
  set: (v: string) => {
    editDraft.color = v
  }
})

const internalNavLinks = computed(() => props.data.navLinks.filter((l) => !l.isExternal))
const hasOpenMobileSheet = computed(() =>
  Boolean(
    showFilterSheet.value ||
      showAddSheet.value ||
      editingTag.value ||
      showSectionsSheet.value ||
      showPrefsSheet.value
  )
)
const watchedCount = computed(() => tagsState.value.filter((t) => t.watched).length)
const hiddenCount = computed(() => tagsState.value.filter((t) => t.hidden).length)

const filteredTags = computed(() => {
  const q = filterQuery.value.trim().toLowerCase()
  return tagsState.value.filter((t) => {
    if (activeTab.value === 'watched' && !t.watched) return false
    if (activeTab.value === 'hidden' && !t.hidden) return false
    if (q && !t.name.toLowerCase().includes(q)) return false
    return true
  })
})

function syncWatchedCacheFromState() {
  writeCachedWatchedTags(tagsState.value.filter((t) => t.watched).map((t) => t.name.toLowerCase()))
}

function syncCheckboxToHost(selector: string, nextChecked: boolean) {
  const el = document.querySelector(selector) as HTMLInputElement | null
  if (!el) return
  if (el.checked !== nextChecked) {
    el.click()
  } else {
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }
}

function syncInputToHost(selector: string, nextVal: string) {
  const el = document.querySelector(selector) as HTMLInputElement | null
  if (!el) return
  el.value = nextVal
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
  el.dispatchEvent(new Event('blur', { bubbles: false }))
}

function toggleTagWatched(tag: EhMyTagItem) {
  tag.watched = !tag.watched
  if (tag.watched && tag.hidden) {
    tag.hidden = false
    syncCheckboxToHost(`#taghide_${tag.id}`, false)
  }
  syncCheckboxToHost(`#tagwatch_${tag.id}`, tag.watched)
  syncWatchedCacheFromState()
}

function toggleTagHidden(tag: EhMyTagItem) {
  tag.hidden = !tag.hidden
  if (tag.hidden && tag.watched) {
    tag.watched = false
    syncCheckboxToHost(`#tagwatch_${tag.id}`, false)
  }
  syncCheckboxToHost(`#taghide_${tag.id}`, tag.hidden)
  syncWatchedCacheFromState()
}

function openAddSheet() {
  newTag.name = ''
  newTag.watched = true
  newTag.hidden = false
  newTag.weight = '10'
  newTag.color = ''
  showAddSheet.value = true
}

function openEditSheet(tag: EhMyTagItem) {
  editingTag.value = tag
  editDraft.watched = tag.watched
  editDraft.hidden = tag.hidden
  editDraft.weight = tag.weight
  editDraft.color = tag.color
}

function saveEditingTag() {
  const tag = editingTag.value
  if (!tag) return
  if (tag.watched !== editDraft.watched) {
    tag.watched = editDraft.watched
    syncCheckboxToHost(`#tagwatch_${tag.id}`, tag.watched)
  }
  if (tag.hidden !== editDraft.hidden) {
    tag.hidden = editDraft.hidden
    syncCheckboxToHost(`#taghide_${tag.id}`, tag.hidden)
  }
  if (tag.weight !== editDraft.weight) {
    tag.weight = editDraft.weight
    syncInputToHost(`#tagweight_${tag.id}`, tag.weight)
  }
  if (tag.color !== editDraft.color) {
    tag.color = editDraft.color
    syncInputToHost(`#tagcolor_${tag.id}`, tag.color)
  }
  syncWatchedCacheFromState()
  editingTag.value = null
}

async function deleteEditingTag() {
  const tag = editingTag.value
  if (!tag) return
  if (props.data.isTestMode) {
    tagsState.value = tagsState.value.filter((t) => t.id !== tag.id)
    syncWatchedCacheFromState()
    editingTag.value = null
    return
  }

  const hostRow = document.getElementById(`usertag_${tag.id}`)
  const checkbox = hostRow?.querySelector('input[type="checkbox"][name^="modify_usertags"]') as HTMLInputElement | null
  const massForm = document.getElementById('usertags_mass') as HTMLFormElement | null
  if (checkbox && massForm) {
    checkbox.checked = true
    massForm.submit()
    return
  }

  const params = new URLSearchParams()
  params.set('usertag_action', 'modify')
  params.set('modify_action', 'delete')
  params.append('modify_usertags[]', tag.id)
  await window.fetch(window.location.href, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  })
  window.location.reload()
}

async function submitAddTag() {
  const rawName = newTag.name.trim()
  if (!rawName) return

  if (props.data.isTestMode) {
    const colonIdx = rawName.indexOf(':')
    const namespace = colonIdx > 0 ? rawName.slice(0, colonIdx).trim() : undefined
    const shortName = colonIdx > 0 ? rawName.slice(colonIdx + 1).trim() : rawName
    tagsState.value.unshift({
      id: String(Date.now()),
      name: rawName,
      namespace,
      shortName,
      url: '?ehunterMode=eh-list',
      watched: newTag.watched,
      hidden: newTag.hidden,
      color: newTag.color,
      weight: newTag.weight || '10'
    })
    syncWatchedCacheFromState()
    showAddSheet.value = false
    return
  }

  const hostNameInput = document.getElementById('tagname_new') as HTMLInputElement | null
  const hostWatchInput = document.getElementById('tagwatch_new') as HTMLInputElement | null
  const hostHideInput = document.getElementById('taghide_new') as HTMLInputElement | null
  const hostColorInput = document.getElementById('tagcolor_new') as HTMLInputElement | null
  const hostWeightInput = document.getElementById('tagweight_new') as HTMLInputElement | null
  const hostForm = hostNameInput?.closest('form') as HTMLFormElement | null

  if (hostNameInput && hostForm) {
    hostNameInput.value = rawName
    if (hostWatchInput) hostWatchInput.checked = newTag.watched
    if (hostHideInput) hostHideInput.checked = newTag.hidden
    if (hostColorInput) hostColorInput.value = newTag.color
    if (hostWeightInput) hostWeightInput.value = newTag.weight || '10'
    hostForm.submit()
    return
  }

  submitting.value = true
  try {
    const body = new URLSearchParams()
    body.set('usertag_action', 'add')
    body.set('usertag_target', '0')
    body.set('tagname_new', rawName)
    if (newTag.watched) body.set('tagwatch_new', 'on')
    if (newTag.hidden) body.set('taghide_new', 'on')
    body.set('tagcolor_new', newTag.color)
    body.set('tagweight_new', newTag.weight || '10')
    await window.fetch(window.location.href, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    })
    window.location.reload()
  } finally {
    submitting.value = false
  }
}

function switchTagset() {
  if (props.data.isTestMode) {
    return
  }
  const u = new URL(window.location.href)
  u.searchParams.set('tagset', selectedTagset.value)
  window.location.href = u.href
}

function handleBack() {
  if (window.history.length > 1) {
    window.history.back()
  } else {
    window.location.href = '/'
  }
}

function triggerOriginalUi() {
  showPrefsSheet.value = false
  emit('close')
}
</script>

<style lang="scss" scoped>
.eh-mytags-app {
  width: 100%;
  min-height: 100%;
  background: var(--mj-content-bg);
  color: var(--mj-label);
  padding-top: env(safe-area-inset-top, 0px);
  display: flex;
  flex-direction: column;
}

.mytags-top-bar {
  position: sticky;
  top: 0;
  z-index: 35;
  padding: 8px 10px;
  border-bottom: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: column;
  gap: 8px;

  > .top-title-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    > .title-group {
      display: flex;
      flex-direction: row;
      align-items: baseline;
      gap: 6px;

      > .top-title {
        margin: 0;
        font: 700 15px/1.2 var(--mj-font);
        color: var(--mj-label);
      }

      > .top-count {
        font: 600 11px/1 var(--mj-font-mono);
        color: var(--mj-label-2);
      }
    }

    > .tagset-select {
      height: 26px;
      max-width: 165px;
      font-size: 12px;
    }
  }

  > .mytags-filter-seg {
    width: 100%;
    height: 32px;

    > button {
      flex: 1;
      font-size: 12px;
    }
  }
}

.mytags-active-filter {
  width: 100%;
  min-height: 32px;
  padding: 3px 8px;
  border-bottom: 0.5px solid var(--mj-separator);
  background: var(--mj-header-bg);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  > .active-filter-btn {
    flex: 1;
    min-width: 0;
    height: 26px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--mj-label-2);
    font: 500 11.5px/1.2 var(--mj-font);
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
  }

  > .active-filter-clear {
    height: 24px;
    padding: 0 8px;
    font-size: 11px;
    flex-shrink: 0;
  }
}

.mytags-list-well {
  flex: 1;
  min-height: 0;
  padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
}

.mytags-empty {
  padding: 40px 16px;
  color: var(--mj-label-2);
  font-size: 13px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.mytags-list {
  display: flex;
  flex-direction: column;

  > .mytag-row {
    min-height: 46px;
    padding: 5px 8px;
    border-bottom: 0.5px solid var(--mj-separator);
    background: var(--mj-row-bg);
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;

    &:nth-child(even) {
      background: var(--mj-row-alt-bg);
    }

    > .mytag-main-btn {
      flex: 1;
      min-width: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--mj-label);
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;

      > .tag-color-dot {
        width: 8px;
        height: 8px;
        border-radius: 2px;
        flex-shrink: 0;
      }

      > .tag-text-col {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;

        > .tag-name-text {
          font: 600 13px/1.2 var(--mj-font);
          color: var(--mj-label);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        > .tag-meta-sub {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 6px;
          font-size: 10.5px;
          color: var(--mj-label-2);

          > .tag-weight-mono {
            font-family: var(--mj-font-mono);
          }
        }
      }
    }

    > .mytag-actions {
      flex-shrink: 0;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 4px;

      > .tag-state-btn {
        height: 28px;
        padding: 0 8px;
        font-size: 11px;

        &.state-watch {
          background: var(--mj-selection-bg);
          color: var(--mj-accent-fg);
          border-color: transparent;
          font-weight: 600;
        }

        &.state-hide {
          background: rgba(255, 69, 58, 0.2);
          color: var(--mj-red);
          border-color: rgba(255, 69, 58, 0.35);
          font-weight: 600;
        }
      }
    }
  }
}

.mytags-sheet-filter-box {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: row;
  align-items: center;

  > .filter-glass {
    position: absolute;
    left: 10px;
    color: var(--mj-label-2);
    pointer-events: none;
  }

  > .filter-input-padded {
    padding-left: 30px;
    padding-right: 30px;
  }

  > .filter-clear-x {
    position: absolute;
    right: 8px;
    width: 20px;
    height: 20px;
    border: 0;
    border-radius: 50%;
    background: var(--mj-label-3);
    color: var(--mj-window-bg);
    font-size: 13px;
    padding: 0;
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }
}

.mytags-filter-match-count {
  font: 500 11.5px/1.2 var(--mj-font-mono);
  color: var(--mj-label-2);
}

.mob-sheet-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mob-sec-heading {
  font: 700 11.5px/1.2 var(--mj-font);
  color: var(--mj-label-2);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.mob-sheet-input {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border-radius: 5px;
  font-size: 16px;
}

.mob-check-list {
  border: 0.5px solid var(--mj-separator);
  border-radius: 5px;
  background: var(--mj-row-alt-bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;

  > .mob-check-row {
    min-height: 40px;
    padding: 6px 10px;
    font-size: 13px;
    color: var(--mj-label);
    border-bottom: 0.5px solid var(--mj-separator);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;

    &:last-child {
      border-bottom: 0;
    }

    > .mob-checkbox {
      width: 18px;
      height: 18px;
      accent-color: var(--mj-accent);
      margin: 0;
    }
  }
}

.tag-props-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;

  > .prop-weight-input {
    width: 70px;
    height: 36px;
    padding: 0 8px;
    font-size: 15px;
  }

  > .prop-color-picker {
    width: 36px;
    height: 36px;
    padding: 2px;
    border-radius: 5px;
    border: 0.5px solid var(--mj-control-border);
    background: var(--mj-control-bg);
    flex-shrink: 0;
  }

  > .prop-color-text {
    flex: 1;
    min-width: 0;
    height: 36px;
    padding: 0 8px;
    font-size: 14px;
    font-family: var(--mj-font-mono);
  }
}

.edit-search-link {
  width: 100%;
  height: 34px;
  font-size: 12.5px;
}

.mob-nav-list {
  border: 0.5px solid var(--mj-separator);
  border-radius: 5px;
  background: var(--mj-row-alt-bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;

  > .mob-nav-row {
    min-height: 42px;
    padding: 8px 12px;
    font: 500 13.5px/1.2 var(--mj-font);
    color: var(--mj-label);
    border-bottom: 0.5px solid var(--mj-separator);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;

    &:last-child {
      border-bottom: 0;
    }

    &.active {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);
      font-weight: 600;
    }

    > .row-arrow {
      font-size: 15px;
      opacity: 0.65;
    }
  }
}

.mob-full-seg {
  width: 100%;
  height: 34px;

  > button {
    flex: 1;
    font-size: 12px;
  }
}

.mob-accent-swatches {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;

  > .accent-swatch {
    width: 32px;
    height: 32px;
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
      box-shadow: 0 0 0 2px var(--mj-content-bg) inset;
    }
  }
}

.mob-footer-btn {
  height: 38px;
  padding: 0 12px;
  font-size: 13px;
}

.fav-remove-btn {
  height: 38px;
  padding: 0 12px;
  font-size: 13px;
  color: var(--mj-red);
}

.mob-footer-primary {
  flex: 1;
  height: 38px;
  font-size: 13px;
  font-weight: 600;
}

.mob-original-btn {
  width: 100%;
  height: 38px;
  font-size: 13px;
  font-weight: 500;
}
</style>
