<template>
  <div
    :class="['mj-root', 'eh-browse-root', 'eh-list-app', { 'is-inactive': !mojaveState.isWindowActive }]"
    :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
    :data-accent="mojaveState.accent"
  >
    <EhMojaveMenuBar
      mode="list"
      :view-mode="viewMode"
      :show-sidebar="showSidebar"
      :show-filter-bar="showFilterBar"
      :show-inspector="showInspector"
      :can-prev="Boolean(data.cursorNav.prevUrl)"
      :can-next="Boolean(data.cursorNav.nextUrl)"
      @close-original="$emit('close')"
      @focus-search="focusSearch"
      @set-view="setViewMode"
      @toggle-sidebar="toggleSidebarUser"
      @toggle-filter-bar="showFilterBar = !showFilterBar"
      @toggle-inspector="toggleInspectorUser"
      @prev-page="navigateTo(data.cursorNav.prevUrl)"
      @next-page="navigateTo(data.cursorNav.nextUrl)"
    />

    <EhBrowseHeader
      ref="headerRef"
      mode="list"
      :title-text="headerTitleText"
      :view-mode="viewMode"
      :show-view-switch="data.items.length > 0"
      :show-sidebar="showSidebar"
      :show-filter-bar="showFilterBar"
      :show-inspector="showInspector"
      :enabled-cat-count="enabledCategoryCount"
      :query="query"
      @update:query="query = $event"
      @close="$emit('close')"
      @set-view="setViewMode"
      @toggle-sidebar="toggleSidebarUser"
      @toggle-filter-bar="showFilterBar = !showFilterBar"
      @toggle-inspector="toggleInspectorUser"
      @submit-search="submitSearch"
    />

    <!-- Mojave Scope Bar (Categories & Advanced Search) -->
    <section
      v-if="showFilterBar || data.favFolders.length > 0"
      class="mj-scopebar"
      role="toolbar"
      aria-label="Search scope"
    >
      <div v-if="showFilterBar" class="scope-primary-row">
        <span class="scope-label">{{ i18n.categories }}:</span>
        <button type="button" class="scope-btn" @click="selectAllCategories">
          {{ i18n.selectAll }}
        </button>
        <button type="button" class="scope-btn" @click="invertCategories">
          {{ i18n.invertSelection }}
        </button>
        <button
          v-for="cat in EH_CATEGORIES"
          :key="cat.bit"
          type="button"
          :data-eh-cat="cat.bit"
          :aria-pressed="isCategoryEnabled(cat.bit)"
          class="scope-btn"
          @click="toggleCategory(cat.bit)"
        >
          <span :class="['cat-dot', cat.colorClass]"></span>
          <span>{{ cat.label }}</span>
        </button>

        <button
          type="button"
          class="scope-btn disclosure-btn"
          :aria-expanded="showAdvanced"
          @click="showAdvanced = !showAdvanced"
        >
          <span>{{ showAdvanced ? '▾' : '▸' }} {{ i18n.advancedOptions }}</span>
        </button>

        <button
          type="button"
          class="mj-btn mj-btn--default apply-search-btn"
          @click="submitSearch"
        >
          {{ i18n.searchBtn }}
        </button>

        <button
          v-if="query || fCats !== 0 || fSto || fSh || Number(fSrdd) > 0 || fSpf || fSpt"
          type="button"
          class="mj-btn"
          @click="resetAllFilters"
        >
          {{ i18n.clearBtn }}
        </button>
      </div>

      <div v-if="showFilterBar && showAdvanced" class="scope-advanced-row">
        <label class="adv-pair">
          <span class="adv-key">{{ i18n.minRating }}:</span>
          <select v-model="fSrdd" class="mj-popup">
            <option value="0">{{ i18n.anyRating }}</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="5">5</option>
          </select>
        </label>

        <label class="adv-pair">
          <span class="adv-key">{{ i18n.pageRange }}:</span>
          <input v-model="fSpf" type="number" min="1" placeholder="Min" class="mj-field page-num" />
          <span class="adv-sep">–</span>
          <input v-model="fSpt" type="number" min="1" placeholder="Max" class="mj-field page-num" />
        </label>

        <label class="mj-check">
          <input v-model="fSto" type="checkbox" />
          <span>{{ i18n.requireTorrent }}</span>
        </label>

        <label class="mj-check">
          <input v-model="fSh" type="checkbox" />
          <span>{{ i18n.browseExpunged }}</span>
        </label>

        <span class="adv-key">{{ i18n.disableFilters }}:</span>
        <label class="mj-check">
          <input v-model="fSfl" type="checkbox" />
          <span>Lang</span>
        </label>
        <label class="mj-check">
          <input v-model="fSfu" type="checkbox" />
          <span>Uploader</span>
        </label>
        <label class="mj-check">
          <input v-model="fSft" type="checkbox" />
          <span>Tags</span>
        </label>
      </div>

      <div v-if="data.favFolders.length > 0" class="scope-fav-row">
        <a
          v-for="folder in data.favFolders"
          :key="folder.favcat + folder.label"
          :href="folder.url"
          :aria-pressed="folder.active"
          class="scope-btn"
        >
          <span>{{ folder.label }}</span>
          <span v-if="folder.count" class="folder-num">({{ folder.count }})</span>
        </a>
      </div>
    </section>

    <!-- Main Split Workspace: Source-List Sidebar + Dense Content + Inspector -->
    <div class="list-workspace">
      <!-- Mojave Translucent Source-List Sidebar (starts below toolbar) -->
      <nav
        v-if="showSidebar && data.navLinks.length > 0"
        class="mj-sidebar mj-mat mj-mat--sidebar"
        aria-label="Sidebar"
      >
        <ul role="tree" aria-label="E-Hentai sections" class="sidebar-tree">
          <li role="none">
            <span class="mj-sb-heading">Locations</span>
            <ul role="group" class="sidebar-group">
              <li
                v-for="link in internalNavLinks"
                :key="link.url + link.label"
                role="treeitem"
                :aria-selected="link.active"
                class="sidebar-row-item"
              >
                <a :href="link.url" class="sidebar-row-link">
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path fill="currentColor" d="M2 3.5A1.5 1.5 0 013.5 2h3.172a1.5 1.5 0 011.06.44l.829.828a.5.5 0 00.353.146H12.5A1.5 1.5 0 0114 4.914V12.5A1.5 1.5 0 0112.5 14h-9A1.5 1.5 0 012 12.5v-9z" />
                  </svg>
                  <span class="sidebar-label">{{ link.label }}</span>
                </a>
              </li>
            </ul>
          </li>

          <li v-if="externalNavLinks.length > 0" role="none">
            <span class="mj-sb-heading">Community</span>
            <ul role="group" class="sidebar-group">
              <li
                v-for="link in externalNavLinks"
                :key="link.url + link.label"
                role="treeitem"
                :aria-selected="false"
                class="sidebar-row-item"
              >
                <a
                  :href="link.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="sidebar-row-link"
                >
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path fill="currentColor" d="M8.636 3.5a.5.5 0 00-.5-.5H2.5A1.5 1.5 0 001 4.5v9A1.5 1.5 0 002.5 15h9a1.5 1.5 0 001.5-1.5V7.864a.5.5 0 00-1 0V13.5a.5.5 0 01-.5.5h-9a.5.5 0 01-.5-.5v-9a.5.5 0 01.5-.5h5.636a.5.5 0 00.5-.5zM15 1.5a.5.5 0 00-.5-.5h-4a.5.5 0 000 1h2.793L7.146 8.146a.5.5 0 10.708.708L14 2.707V5.5a.5.5 0 001 0v-4z" />
                  </svg>
                  <span class="sidebar-label">{{ link.label }}</span>
                </a>
              </li>
            </ul>
          </li>
        </ul>
      </nav>

      <!-- Main Content Scroll Area -->
      <main class="list-content-well">
        <div v-if="data.heading || data.resultText" class="content-subhead">
          <h1 v-if="data.heading" class="subhead-title">{{ data.heading }}</h1>
          <span v-if="data.resultText" class="subhead-count">{{ data.resultText }}</span>
        </div>

        <!-- View 1: Dense Finder Table / Compact List -->
        <template v-if="sortedItems.length > 0 && viewMode === 'list'">
          <!-- Desktop Multi-Column Finder Table View -->
          <div class="desktop-table-wrap" data-eh-layout="list">
            <table class="mj-table" role="grid" aria-label="Galleries">
              <thead>
                <tr>
                  <th scope="col" :aria-sort="ariaSortFor('title')" class="col-title">
                    <button type="button" class="th-sort-btn" @click="toggleSort('title')">
                      <span>{{ i18n.colTitle }}</span>
                      <span class="sort-glyph">{{ sortGlyph('title') }}</span>
                    </button>
                  </th>
                  <th scope="col" :aria-sort="ariaSortFor('category')" class="col-cat">
                    <button type="button" class="th-sort-btn" @click="toggleSort('category')">
                      <span>{{ i18n.colCategory }}</span>
                      <span class="sort-glyph">{{ sortGlyph('category') }}</span>
                    </button>
                  </th>
                  <th scope="col" :aria-sort="ariaSortFor('pages')" class="col-num">
                    <button type="button" class="th-sort-btn" @click="toggleSort('pages')">
                      <span>{{ i18n.colPages }}</span>
                      <span class="sort-glyph">{{ sortGlyph('pages') }}</span>
                    </button>
                  </th>
                  <th scope="col" :aria-sort="ariaSortFor('rating')" class="col-num">
                    <button type="button" class="th-sort-btn" @click="toggleSort('rating')">
                      <span>{{ i18n.colRating }}</span>
                      <span class="sort-glyph">{{ sortGlyph('rating') }}</span>
                    </button>
                  </th>
                  <th scope="col" class="col-lang">{{ i18n.colLang }}</th>
                  <th scope="col" :aria-sort="ariaSortFor('posted')" class="col-date">
                    <button type="button" class="th-sort-btn" @click="toggleSort('posted')">
                      <span>{{ i18n.colPublished }}</span>
                      <span class="sort-glyph">{{ sortGlyph('posted') }}</span>
                    </button>
                  </th>
                  <th scope="col" class="col-uploader">{{ i18n.colUploader }}</th>
                  <th scope="col" class="col-actions">Act</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in sortedItems"
                  :key="item.gid"
                  :aria-selected="selectedGid === item.gid"
                  class="desktop-row"
                  @click="selectItem(item.gid)"
                >
                  <td class="cell-title">
                    <div class="title-cell-inner">
                      <img
                        v-if="item.coverUrl"
                        :src="item.coverUrl"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        class="table-thumb"
                      />
                      <span v-if="item.rankText" class="table-rank">{{ item.rankText }}</span>
                      <a :href="item.url" class="table-title-link" :title="item.title" @click.stop>
                        {{ item.title }}
                      </a>
                      <div v-if="item.tags.length > 0" class="table-tag-strip">
                        <a
                          v-for="tag in item.tags.slice(0, 3)"
                          :key="tag.full"
                          :href="tag.url"
                          class="mj-tag-chip"
                          :title="tag.full"
                          @click.stop
                        >
                          {{ tag.label }}
                        </a>
                      </div>
                    </div>
                  </td>
                  <td class="cell-cat">
                    <span :class="['eh-cat-badge', item.categoryClass]">{{ item.category }}</span>
                  </td>
                  <td class="cell-num">{{ item.pageCount > 0 ? item.pageCount : '—' }}</td>
                  <td class="cell-num">{{ item.rating.toFixed(1) }}</td>
                  <td class="cell-lang">
                    {{ item.language ? (item.isTranslated ? `${item.language}·TR` : item.language) : '—' }}
                  </td>
                  <td class="cell-date">{{ item.posted.slice(0, 16) }}</td>
                  <td class="cell-uploader">
                    <a v-if="item.uploader && item.uploaderUrl" :href="item.uploaderUrl" class="uploader-anchor" @click.stop>
                      {{ item.uploader }}
                    </a>
                    <span v-else>—</span>
                  </td>
                  <td class="cell-actions">
                    <div class="row-act-wrap">
                      <button
                        v-if="item.torrentPopupUrl"
                        type="button"
                        class="row-mini-btn"
                        title="Torrents"
                        @click.stop="openModal('Torrents', item.torrentPopupUrl)"
                      >
                        T
                      </button>
                      <button
                        type="button"
                        :class="['row-mini-btn', { favorited: item.isFavorited }]"
                        :title="item.favoriteTitle || i18n.favoritesBtn"
                        @click.stop="openModal(i18n.favoritesBtn, item.favPopupUrl)"
                      >
                        {{ item.isFavorited ? '♥' : '♡' }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Mobile Dense Finder List (390px: 9-11 rows per screen) -->
          <div class="mobile-compact-list">
            <article
              v-for="item in sortedItems"
              :key="item.gid"
              :aria-selected="selectedGid === item.gid"
              class="gallery-row-card"
              @click="selectItem(item.gid)"
            >
              <a :href="item.url" class="row-cover-link" @click.stop>
                <img
                  v-if="item.coverUrl"
                  :src="item.coverUrl"
                  :alt="item.title"
                  loading="lazy"
                  decoding="async"
                  class="row-cover-img"
                />
                <div v-else class="row-cover-empty">—</div>
              </a>

              <div class="row-main-col">
                <a :href="item.url" class="card-title row-title-text" @click.stop>{{ item.title }}</a>

                <div class="row-dense-meta">
                  <span :class="['eh-cat-badge', item.categoryClass]">{{ item.category }}</span>
                  <span v-if="item.rankText" class="mono-meta">{{ item.rankText }}</span>
                  <span v-if="item.pageCount > 0" class="mono-meta">{{ item.pageCount }}p</span>
                  <span class="mono-meta">★{{ item.rating.toFixed(1) }}</span>
                  <span v-if="item.language" class="mono-meta">{{ item.language }}</span>
                  <span v-if="item.posted" class="mono-meta">{{ item.posted.slice(5, 10) }}</span>
                  <span v-if="item.uploader" class="uploader-inline">{{ item.uploader }}</span>
                </div>

                <div v-if="item.tags.length > 0" class="row-dense-tags">
                  <a
                    v-for="tag in item.tags.slice(0, 4)"
                    :key="tag.full"
                    :href="tag.url"
                    :class="['mj-tag-chip', tag.weightClass]"
                    @click.stop
                  >
                    {{ tag.label }}
                  </a>
                </div>
              </div>

              <div class="row-side-btns">
                <button
                  type="button"
                  :class="['row-mini-btn', { favorited: item.isFavorited }]"
                  :title="item.favoriteTitle || i18n.favoritesBtn"
                  @click.stop="openModal(i18n.favoritesBtn, item.favPopupUrl)"
                >
                  {{ item.isFavorited ? '♥' : '♡' }}
                </button>
              </div>
            </article>
          </div>
        </template>

        <!-- View 2: High-Density Contact-Sheet Icon Grid (3-col mobile, 5-6 col desktop) -->
        <section v-else-if="sortedItems.length > 0 && viewMode === 'grid'" class="gallery-grid" data-eh-layout="grid">
          <article
            v-for="item in sortedItems"
            :key="item.gid"
            :aria-selected="selectedGid === item.gid"
            class="gallery-card"
            @click="selectItem(item.gid)"
          >
            <a :href="item.url" class="card-cover-link" @click.stop>
              <img
                v-if="item.coverUrl"
                :src="item.coverUrl"
                :alt="item.title"
                loading="lazy"
                decoding="async"
                class="card-cover-img"
              />
              <div v-else class="card-cover-placeholder">No Cover</div>
            </a>

            <div class="card-body">
              <a :href="item.url" class="card-title" :title="item.title" @click.stop>{{ item.title }}</a>

              <div class="card-dense-line">
                <span class="cat-short">{{ item.rankText ? `${item.rankText} ` : '' }}{{ item.category }}</span>
                <span class="mono-num">{{ item.pageCount > 0 ? `${item.pageCount}p` : '' }} ★{{ item.rating.toFixed(1) }}</span>
              </div>
            </div>
          </article>
        </section>

        <!-- Toplist Overview Boards -->
        <section v-else-if="data.toplistBoards.length > 0" class="toplist-boards">
          <div v-for="board in data.toplistBoards" :key="board.url" class="toplist-card">
            <a :href="board.url" class="toplist-title">{{ board.title }} ›</a>
            <div class="toplist-entries">
              <a
                v-for="entry in board.entries"
                :key="entry.rank + entry.url"
                :href="entry.url"
                class="toplist-entry"
              >
                <span class="entry-rank">{{ entry.rank }}</span>
                <span class="entry-name">{{ entry.title }}</span>
              </a>
            </div>
          </div>
        </section>

        <section v-else class="empty-state">
          <div class="empty-text">{{ data.emptyMessage || i18n.noResults }}</div>
        </section>
      </main>

      <!-- Desktop Right Inspector Pane -->
      <aside v-if="showInspector && selectedItem && data.items.length > 0" class="mj-inspector" aria-label="Gallery inspector">
        <div class="insp-header">
          <span class="insp-heading">{{ i18n.toggleInspector }}</span>
        </div>

        <a :href="selectedItem.url" class="insp-cover-box">
          <img v-if="selectedItem.coverUrl" :src="selectedItem.coverUrl" :alt="selectedItem.title" class="insp-cover-img" />
        </a>

        <a :href="selectedItem.url" class="insp-title">{{ selectedItem.title }}</a>

        <div class="insp-actions">
          <a :href="selectedItem.url" class="mj-btn mj-btn--default">Open</a>
          <button
            type="button"
            class="mj-btn"
            @click="openModal(i18n.favoritesBtn, selectedItem.favPopupUrl)"
          >
            {{ selectedItem.isFavorited ? '♥' : '♡' }}
          </button>
          <button
            v-if="selectedItem.torrentPopupUrl"
            type="button"
            class="mj-btn"
            @click="openModal(i18n.torrentsBtn, selectedItem.torrentPopupUrl)"
          >
            T
          </button>
        </div>

        <dl class="insp-kv">
          <div class="kv-row">
            <dt>{{ i18n.colCategory }}:</dt>
            <dd>{{ selectedItem.category }}</dd>
          </div>
          <div class="kv-row">
            <dt>{{ i18n.colPages }}:</dt>
            <dd>{{ selectedItem.pageCount > 0 ? selectedItem.pageCount : '—' }}</dd>
          </div>
          <div class="kv-row">
            <dt>{{ i18n.colRating }}:</dt>
            <dd>{{ selectedItem.rating.toFixed(1) }} / 5</dd>
          </div>
          <div v-if="selectedItem.language" class="kv-row">
            <dt>{{ i18n.colLang }}:</dt>
            <dd>{{ selectedItem.language }}</dd>
          </div>
          <div v-if="selectedItem.posted" class="kv-row">
            <dt>{{ i18n.colPublished }}:</dt>
            <dd>{{ selectedItem.posted }}</dd>
          </div>
          <div v-if="selectedItem.uploader" class="kv-row">
            <dt>{{ i18n.colUploader }}:</dt>
            <dd>
              <a v-if="selectedItem.uploaderUrl" :href="selectedItem.uploaderUrl" class="insp-link">
                {{ selectedItem.uploader }}
              </a>
              <span v-else>{{ selectedItem.uploader }}</span>
            </dd>
          </div>
        </dl>

        <fieldset v-if="selectedItem.tags.length > 0" class="mj-box insp-tags-box">
          <legend>{{ i18n.tagsTitle }} ({{ selectedItem.tags.length }})</legend>
          <div class="insp-tags">
            <a
              v-for="tag in selectedItem.tags"
              :key="tag.full"
              :href="tag.url"
              :class="['mj-tag-chip', tag.weightClass]"
              :title="tag.full"
            >
              {{ tag.full }}
            </a>
          </div>
        </fieldset>
      </aside>
    </div>

    <EhPaginationBar
      :cursor-nav="data.cursorNav"
      :numeric-pages="data.numericPages"
      :summary-text="statusSummaryText"
    />

    <EhActionModal
      :visible="modalState.visible"
      :title="modalState.title"
      :url="modalState.url"
      @close="modalState.visible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { EH_CATEGORIES, type EhGalleryCardItem, type EhListPageData } from '../../model/ehBrowse'
import { i18n } from '../../store/i18n'
import { initMojaveTheme, mojaveState } from '../../store/mojaveTheme'
import PlatformService from '../../../src/platform/base/service/PlatformService.js'
import EhMojaveMenuBar from './EhMojaveMenuBar.vue'
import EhBrowseHeader from './EhBrowseHeader.vue'
import EhPaginationBar from './EhPaginationBar.vue'
import EhActionModal from './EhActionModal.vue'

const VIEW_MODE_STORAGE_KEY = 'ehunter:browse:viewMode'

const props = defineProps<{
  data: EhListPageData
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

initMojaveTheme()

const isDesktopViewport = typeof window !== 'undefined' ? window.innerWidth >= 768 : true
const savedMode = PlatformService.storageGet(VIEW_MODE_STORAGE_KEY, null)
const viewMode = ref<'grid' | 'list'>(
  savedMode === 'list' || savedMode === 'grid'
    ? savedMode
    : isDesktopViewport
      ? 'list'
      : 'grid'
)

const userToggledSidebar = ref(false)
const userToggledInspector = ref(false)

const showSidebar = ref(typeof window !== 'undefined' ? window.innerWidth >= 860 : false)
const showFilterBar = ref(props.data.search.hasSearchBox && (typeof window !== 'undefined' ? window.innerWidth >= 900 : false))
const showInspector = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : false)
const showAdvanced = ref(props.data.search.advSearch)

function toggleSidebarUser() {
  userToggledSidebar.value = true
  showSidebar.value = !showSidebar.value
}

function toggleInspectorUser() {
  userToggledInspector.value = true
  showInspector.value = !showInspector.value
}

function syncResponsivePanes() {
  if (!userToggledSidebar.value) {
    showSidebar.value = window.innerWidth >= 860
  }
  if (!userToggledInspector.value) {
    showInspector.value = window.innerWidth >= 1024
  }
}

const headerRef = ref<InstanceType<typeof EhBrowseHeader> | null>(null)
const selectedGid = ref<string>(props.data.items[0]?.gid || '')

const sortKey = ref<'none' | 'title' | 'category' | 'pages' | 'rating' | 'posted'>('none')
const sortDir = ref<'asc' | 'desc'>('desc')

const query = ref(props.data.search.query)
const fCats = ref(props.data.search.fCats)
const fSh = ref(props.data.search.fSh)
const fSto = ref(props.data.search.fSto)
const fSpf = ref(props.data.search.fSpf)
const fSpt = ref(props.data.search.fSpt)
const fSrdd = ref(props.data.search.fSrdd || '0')
const fSfl = ref(props.data.search.fSfl)
const fSfu = ref(props.data.search.fSfu)
const fSft = ref(props.data.search.fSft)

const modalState = reactive({
  visible: false,
  title: '',
  url: ''
})

const internalNavLinks = computed(() => props.data.navLinks.filter((l) => !l.isExternal))
const externalNavLinks = computed(() => props.data.navLinks.filter((l) => l.isExternal))

const enabledCategoryCount = computed(() => {
  return EH_CATEGORIES.filter((cat) => (fCats.value & cat.bit) === 0).length
})

const headerTitleText = computed(() => {
  return props.data.heading || `${props.data.siteName} — Browse`
})

const statusSummaryText = computed(() => {
  const count = props.data.items.length
  const base = count > 0 ? `${count} ${i18n.value.itemsCount}` : ''
  if (props.data.resultText && base) {
    return `${base} · ${props.data.resultText}`
  }
  return props.data.resultText || base
})

const sortedItems = computed<EhGalleryCardItem[]>(() => {
  if (sortKey.value === 'none') {
    return props.data.items
  }
  const copy = [...props.data.items]
  const mul = sortDir.value === 'asc' ? 1 : -1
  copy.sort((a, b) => {
    switch (sortKey.value) {
      case 'title':
        return a.title.localeCompare(b.title) * mul
      case 'category':
        return a.category.localeCompare(b.category) * mul
      case 'pages':
        return (a.pageCount - b.pageCount) * mul
      case 'rating':
        return (a.rating - b.rating) * mul
      case 'posted':
        return a.posted.localeCompare(b.posted) * mul
      default:
        return 0
    }
  })
  return copy
})

const selectedItem = computed<EhGalleryCardItem | null>(() => {
  return sortedItems.value.find((i) => i.gid === selectedGid.value) || sortedItems.value[0] || null
})

function selectItem(gid: string) {
  selectedGid.value = gid
}

function toggleSort(key: 'title' | 'category' | 'pages' | 'rating' | 'posted') {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = key === 'pages' || key === 'rating' || key === 'posted' ? 'desc' : 'asc'
  }
}

function ariaSortFor(key: string): 'ascending' | 'descending' | 'none' {
  if (sortKey.value !== key) return 'none'
  return sortDir.value === 'asc' ? 'ascending' : 'descending'
}

function sortGlyph(key: string): string {
  if (sortKey.value !== key) return ''
  return sortDir.value === 'asc' ? '▲' : '▼'
}

function isCategoryEnabled(bit: number): boolean {
  return (fCats.value & bit) === 0
}

function toggleCategory(bit: number) {
  if (isCategoryEnabled(bit)) {
    fCats.value = fCats.value | bit
  } else {
    fCats.value = fCats.value & (1023 ^ bit)
  }
}

function selectAllCategories() {
  fCats.value = 0
}

function invertCategories() {
  fCats.value = 1023 ^ fCats.value
}

function resetAllFilters() {
  query.value = ''
  fCats.value = 0
  fSh.value = false
  fSto.value = false
  fSpf.value = ''
  fSpt.value = ''
  fSrdd.value = '0'
  fSfl.value = false
  fSfu.value = false
  fSft.value = false
}

function setViewMode(mode: 'grid' | 'list') {
  viewMode.value = mode
  PlatformService.storageSet(VIEW_MODE_STORAGE_KEY, mode)
}

function focusSearch() {
  headerRef.value?.focusSearchField()
}

function navigateTo(url?: string) {
  if (url) {
    window.location.href = url
  }
}

function submitSearch() {
  if (props.data.isTestMode) {
    return
  }
  const baseUrl = new URL(props.data.search.actionUrl || window.location.origin, window.location.origin)
  baseUrl.search = ''

  if (props.data.search.favCat && props.data.search.favCat !== 'all' && baseUrl.pathname === '/favorites.php') {
    baseUrl.searchParams.set('favcat', props.data.search.favCat)
  }
  if (fCats.value > 0 && baseUrl.pathname !== '/favorites.php') {
    baseUrl.searchParams.set('f_cats', String(fCats.value))
  }
  const trimmed = query.value.trim()
  if (trimmed) {
    baseUrl.searchParams.set('f_search', trimmed)
  }

  const hasAdv =
    showAdvanced.value &&
    (fSh.value ||
      fSto.value ||
      Number(fSrdd.value) > 0 ||
      Boolean(String(fSpf.value).trim()) ||
      Boolean(String(fSpt.value).trim()) ||
      fSfl.value ||
      fSfu.value ||
      fSft.value)

  if (hasAdv) {
    baseUrl.searchParams.set('advsearch', '1')
    if (fSh.value) baseUrl.searchParams.set('f_sh', 'on')
    if (fSto.value) baseUrl.searchParams.set('f_sto', 'on')
    if (String(fSpf.value).trim()) baseUrl.searchParams.set('f_spf', String(fSpf.value).trim())
    if (String(fSpt.value).trim()) baseUrl.searchParams.set('f_spt', String(fSpt.value).trim())
    if (Number(fSrdd.value) > 0) baseUrl.searchParams.set('f_srdd', fSrdd.value)
    if (fSfl.value) baseUrl.searchParams.set('f_sfl', 'on')
    if (fSfu.value) baseUrl.searchParams.set('f_sfu', 'on')
    if (fSft.value) baseUrl.searchParams.set('f_sft', 'on')
  }

  window.location.href = baseUrl.href
}

function openModal(title: string, url: string) {
  if (!url || props.data.isTestMode) {
    return
  }
  modalState.title = title
  modalState.url = url
  modalState.visible = true
}

function handleKeyboardShortcuts(e: KeyboardEvent) {
  const mod = e.metaKey || e.ctrlKey
  if (!mod) return

  if (e.key.toLowerCase() === 'f' && !e.altKey) {
    e.preventDefault()
    focusSearch()
  } else if (e.key === '1' && !e.altKey) {
    e.preventDefault()
    setViewMode('list')
  } else if (e.key === '2' && !e.altKey) {
    e.preventDefault()
    setViewMode('grid')
  } else if (e.altKey && e.key.toLowerCase() === 's') {
    e.preventDefault()
    toggleSidebarUser()
  } else if (e.altKey && e.key.toLowerCase() === 'f') {
    e.preventDefault()
    showFilterBar.value = !showFilterBar.value
  } else if (e.altKey && e.key.toLowerCase() === 'i') {
    e.preventDefault()
    toggleInspectorUser()
  } else if (e.key === '[') {
    navigateTo(props.data.cursorNav.prevUrl)
  } else if (e.key === ']') {
    navigateTo(props.data.cursorNav.nextUrl)
  } else if (e.key.toLowerCase() === 'w') {
    e.preventDefault()
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyboardShortcuts)
  window.addEventListener('resize', syncResponsivePanes)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyboardShortcuts)
  window.removeEventListener('resize', syncResponsivePanes)
})
</script>

<style lang="scss">
@use './ehCategoryStyles.scss';
</style>

<style lang="scss" scoped>
.mj-scopebar {
  width: 100%;
  padding: 5px 10px;
  background: var(--mj-window-bg);
  border-bottom: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: column;
  gap: 5px;

  > .scope-primary-row,
  > .scope-advanced-row,
  > .scope-fav-row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
  }

  .scope-label,
  .adv-key {
    font-size: 11px;
    font-weight: 600;
    color: var(--mj-label-2);
  }

  .scope-btn {
    height: 20px;
    padding: 0 7px;
    border-radius: 4px;
    border: 0.5px solid transparent;
    background: transparent;
    color: var(--mj-label-2);
    font: 500 11px/1 var(--mj-font);
    cursor: pointer;
    white-space: nowrap;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;

    @media (pointer: coarse) {
      height: 26px;
      padding: 0 8px;
    }

    &:hover {
      background: var(--mj-fill);
      color: var(--mj-label);
    }

    &[aria-pressed="true"] {
      background: var(--mj-fill-strong);
      border-color: var(--mj-control-border);
      color: var(--mj-label);
      font-weight: 600;
    }

    > .cat-dot {
      width: 5px;
      height: 5px;
      border-radius: 1px;
      background: var(--mj-gray);

      &.ct2 { background: var(--mj-red); opacity: 0.72; }
      &.ct3 { background: var(--mj-orange); opacity: 0.75; }
      &.ct4 { background: var(--mj-yellow); opacity: 0.78; }
      &.ct5 { background: var(--mj-green); opacity: 0.72; }
      &.ct6 { background: var(--mj-blue); opacity: 0.72; }
      &.ct7 { background: var(--mj-purple); opacity: 0.72; }
      &.ct8 { background: var(--mj-pink); opacity: 0.72; }
      &.ct9 { background: var(--mj-gray); opacity: 0.9; }
      &.cta { background: var(--mj-brown); opacity: 0.85; }
    }
  }

  .apply-search-btn {
    margin-left: auto;
  }

  .adv-pair {
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;

    > .page-num {
      width: 56px;
    }
  }

  .folder-num {
    font-family: var(--mj-font-mono);
    font-size: 10px;
    color: var(--mj-label-2);
  }
}

.list-workspace {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;

  @media (min-width: 860px) {
    flex-direction: row;
    align-items: stretch;
  }
}

.mj-sidebar {
  width: 100%;
  max-height: 150px;
  overflow-y: auto;
  border-bottom: 1px solid var(--mj-separator);
  padding: 4px 0;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;

  @media (min-width: 860px) {
    width: var(--mj-sidebar-w);
    max-height: none;
    border-bottom: 0;
    border-right: 1px solid var(--mj-separator);
  }

  > .sidebar-tree,
  .sidebar-group {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }

  .mj-sb-heading {
    display: block;
    padding: 6px 10px 2px;
    font: 700 10.5px/1.2 var(--mj-font);
    color: var(--mj-label-2);
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .sidebar-row-item {
    display: flex;
    flex-direction: row;

    &[aria-selected="true"] > .sidebar-row-link {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);
      font-weight: 500;
    }

    > .sidebar-row-link {
      width: 100%;
      height: 23px;
      padding: 0 10px 0 14px;
      color: var(--mj-label);
      font: 400 12.5px/1 var(--mj-font);
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;

      @media (pointer: coarse) {
        height: 28px;
      }

      &:hover:not([aria-selected="true"]) {
        background: var(--mj-fill);
      }

      > .sidebar-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }
}

.list-content-well {
  flex: 1;
  min-width: 0;
  background: var(--mj-content-bg);
  display: flex;
  flex-direction: column;

  > .content-subhead {
    padding: 5px 10px;
    border-bottom: 1px solid var(--mj-separator);
    background: var(--mj-header-bg);
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;

    > .subhead-title {
      margin: 0;
      font: 600 12.5px/1.3 var(--mj-font);
      color: var(--mj-label);
    }

    > .subhead-count {
      font: 400 11px/1.3 var(--mj-font);
      color: var(--mj-label-2);
    }
  }
}

/* View 1: Desktop Finder NSTableView */
.desktop-table-wrap {
  display: none;
  width: 100%;
  overflow-x: auto;

  @media (min-width: 768px) {
    display: flex;
    flex-direction: column;
  }
}

.mj-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font: 400 12px/1.25 var(--mj-font);
  color: var(--mj-label);

  thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    height: 22px;
    padding: 0;
    background: var(--mj-header-bg);
    border-bottom: 1px solid var(--mj-separator);
    border-right: 1px solid var(--mj-separator);
    text-align: left;

    > .th-sort-btn {
      width: 100%;
      height: 100%;
      padding: 0 6px;
      border: 0;
      background: transparent;
      color: var(--mj-label-2);
      font: 600 11px/1 var(--mj-font);
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
    }

    &.col-cat { width: 88px; }
    &.col-num { width: 56px; }
    &.col-lang { width: 76px; }
    &.col-date { width: 112px; }
    &.col-uploader { width: 108px; }
    &.col-actions { width: 54px; padding: 0 6px; font-size: 11px; color: var(--mj-label-2); }
  }

  tbody tr.desktop-row {
    height: 34px;
    background: var(--mj-row-bg);
    cursor: default;

    &:nth-child(even) {
      background: var(--mj-row-alt-bg);
    }

    &:hover {
      background: var(--mj-fill);
    }

    &[aria-selected="true"] {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);

      .mj-tag-chip,
      .table-rank,
      .uploader-anchor,
      .cell-num,
      .cell-lang,
      .cell-date {
        color: var(--mj-accent-fg);
        border-color: rgba(255, 255, 255, 0.25);
      }
    }

    td {
      padding: 2px 6px;
      border-right: 0.5px solid var(--mj-separator);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      vertical-align: middle;
    }

    .cell-num {
      text-align: right;
      font-family: var(--mj-font-mono);
      font-size: 11px;
      color: var(--mj-label-2);
    }

    .cell-date {
      font-family: var(--mj-font-mono);
      font-size: 11px;
      color: var(--mj-label-2);
    }

    .cell-lang,
    .cell-uploader {
      font-size: 11px;
      color: var(--mj-label-2);
    }

    .uploader-anchor:hover {
      text-decoration: underline;
    }
  }
}

.title-cell-inner {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  min-width: 0;

  > .table-thumb {
    width: 20px;
    height: 28px;
    object-fit: cover;
    border-radius: 2px;
    border: 0.5px solid var(--mj-separator);
    flex-shrink: 0;
  }

  > .table-rank {
    font: 600 10.5px/1 var(--mj-font-mono);
    color: var(--mj-label-2);
    flex-shrink: 0;
  }

  > .table-title-link {
    flex: 1 1 220px;
    min-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;

    &:hover {
      text-decoration: underline;
    }
  }

  > .table-tag-strip {
    display: flex;
    flex-direction: row;
    gap: 3px;
    flex: 0 1 auto;
    max-width: 190px;
    overflow: hidden;

    @media (max-width: 1180px) {
      display: none;
    }
  }
}

.row-act-wrap {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 3px;
}

.row-mini-btn {
  min-width: 22px;
  height: 20px;
  padding: 0 5px;
  border-radius: 3px;
  border: 0.5px solid var(--mj-control-border);
  background: var(--mj-control-bg);
  color: var(--mj-label);
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;

  &.favorited {
    color: var(--mj-red);
  }
}

/* Mobile Compact Finder List (< 768px) */
.mobile-compact-list {
  display: flex;
  flex-direction: column;
  width: 100%;

  @media (min-width: 768px) {
    display: none;
  }

  > .gallery-row-card {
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

    > .row-cover-link {
      width: 38px;
      height: 54px;
      flex-shrink: 0;
      border-radius: 3px;
      overflow: hidden;
      border: 0.5px solid var(--mj-separator);
      background: var(--mj-fill);
      display: flex;
      flex-direction: column;

      > .row-cover-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      > .row-cover-empty {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        color: var(--mj-label-3);
      }
    }

    > .row-main-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;

      > .row-title-text {
        font: 600 12.5px/1.25 var(--mj-font);
        color: var(--mj-label);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      > .row-dense-meta {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 6px;
        font-size: 10.5px;
        color: var(--mj-label-2);

        > .mono-meta {
          font-family: var(--mj-font-mono);
        }

        > .uploader-inline {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 96px;
        }
      }

      > .row-dense-tags {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 3px;
      }
    }

    > .row-side-btns {
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
  }
}

/* View 2: High-Density Contact-Sheet Grid */
.gallery-grid {
  width: 100%;
  padding: 8px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  @media (min-width: 768px) {
    padding: 10px;
    gap: 8px;
  }

  > .gallery-card {
    width: calc((100% - 12px) / 3);
    background: var(--mj-row-bg);
    border: 0.5px solid var(--mj-separator);
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    flex-direction: column;

    @media (min-width: 600px) {
      width: calc((100% - 24px) / 4);
    }

    @media (min-width: 900px) {
      width: calc((100% - 32px) / 5);
    }

    @media (min-width: 1220px) {
      width: calc((100% - 40px) / 6);
    }

    &[aria-selected="true"] {
      border-color: var(--mj-accent);
      box-shadow: 0 0 0 1px var(--mj-accent);
    }

    > .card-cover-link {
      width: 100%;
      aspect-ratio: 5 / 7;
      background: var(--mj-under-page-bg);
      overflow: hidden;
      display: flex;
      flex-direction: column;

      > .card-cover-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      > .card-cover-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        color: var(--mj-label-3);
      }
    }

    > .card-body {
      padding: 5px 6px;
      display: flex;
      flex-direction: column;
      gap: 3px;

      > .card-title {
        font: 500 11px/1.25 var(--mj-font);
        color: var(--mj-label);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;

        &:hover {
          text-decoration: underline;
        }
      }

      > .card-dense-line {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        font-size: 10px;
        color: var(--mj-label-2);

        > .cat-short {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        > .mono-num {
          font-family: var(--mj-font-mono);
          flex-shrink: 0;
        }
      }
    }
  }
}

.mj-tag-chip {
  padding: 0 4px;
  border-radius: 3px;
  border: 0.5px solid var(--mj-separator);
  background: var(--mj-fill);
  color: var(--mj-label-2);
  font-size: 10px;
  line-height: 1.45;
  white-space: nowrap;

  &.gtl {
    border-style: dashed;
  }

  &.gtw {
    border-style: dotted;
    opacity: 0.75;
  }

  &:hover {
    background: var(--mj-fill-strong);
    color: var(--mj-label);
  }
}

/* Right Inspector Pane */
.mj-inspector {
  display: none;
  width: 224px;
  flex-shrink: 0;
  border-left: 1px solid var(--mj-separator);
  background: var(--mj-window-bg);
  padding: 10px;
  overflow-y: auto;
  flex-direction: column;
  gap: 8px;

  @media (min-width: 980px) {
    display: flex;
  }

  > .insp-header {
    padding-bottom: 4px;
    border-bottom: 0.5px solid var(--mj-separator);
    display: flex;
    flex-direction: row;
    align-items: center;

    > .insp-heading {
      font: 700 11px/1.2 var(--mj-font);
      color: var(--mj-label-2);
      text-transform: uppercase;
    }
  }

  > .insp-cover-box {
    width: 140px;
    margin: 0 auto;
    aspect-ratio: 5 / 7;
    border-radius: 3px;
    overflow: hidden;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-under-page-bg);
    display: flex;
    flex-direction: column;

    > .insp-cover-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  > .insp-title {
    font: 600 12.5px/1.3 var(--mj-font);
    color: var(--mj-label);
    overflow-wrap: anywhere;

    &:hover {
      text-decoration: underline;
    }
  }

  > .insp-actions {
    display: flex;
    flex-direction: row;
    gap: 6px;

    > .mj-btn--default {
      flex: 1;
    }
  }

  > .insp-kv {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 11px;

    > .kv-row {
      display: flex;
      flex-direction: row;
      gap: 6px;

      > dt {
        width: 68px;
        flex-shrink: 0;
        text-align: right;
        color: var(--mj-label-2);
      }

      > dd {
        margin: 0;
        flex: 1;
        min-width: 0;
        color: var(--mj-label);
        overflow-wrap: anywhere;

        > .insp-link:hover {
          text-decoration: underline;
        }
      }
    }
  }

  > .insp-tags-box {
    > .insp-tags {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 3px;
    }
  }
}

.toplist-boards {
  padding: 10px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 10px;

  > .toplist-card {
    width: 100%;
    padding: 8px 10px;
    border: 0.5px solid var(--mj-separator);
    border-radius: 5px;
    background: var(--mj-row-alt-bg);
    display: flex;
    flex-direction: column;
    gap: 4px;

    @media (min-width: 768px) {
      width: calc((100% - 10px) / 2);
    }

    > .toplist-title {
      font: 700 12.5px/1.3 var(--mj-font);
      color: var(--mj-label);
      border-bottom: 0.5px solid var(--mj-separator);
      padding-bottom: 4px;
    }

    > .toplist-entries {
      display: flex;
      flex-direction: column;
      gap: 2px;

      > .toplist-entry {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;
        padding: 2px 4px;
        font-size: 11.5px;

        &:hover {
          background: var(--mj-fill);
        }

        > .entry-rank {
          min-width: 26px;
          font-family: var(--mj-font-mono);
          color: var(--mj-label-2);
        }

        > .entry-name {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      }
    }
  }
}

.empty-state {
  padding: 40px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  > .empty-text {
    color: var(--mj-label-2);
    font-size: 13px;
  }
}
</style>
