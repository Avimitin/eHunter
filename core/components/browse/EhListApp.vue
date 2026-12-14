<template>
  <div class="eh-browse-root eh-list-app">
    <EhBrowseHeader
      :site-name="data.siteName"
      :nav-links="data.navLinks"
      @close="$emit('close')"
    />

    <main class="list-main">
      <!-- Search & Filter Card -->
      <section class="search-card">
        <form class="search-form" @submit.prevent="submitSearch">
          <div class="search-input-wrap">
            <input
              v-model="query"
              type="text"
              class="search-input"
              :placeholder="i18n.searchPlaceholder"
              maxlength="200"
            />
            <button
              v-if="query"
              type="button"
              class="clear-input-btn"
              :aria-label="i18n.clearBtn"
              @click="clearSearchQuery"
            >
              ×
            </button>
          </div>
          <button type="submit" class="search-submit-btn">
            {{ i18n.searchBtn }}
          </button>
        </form>

        <div class="filter-toggle-row">
          <button
            type="button"
            :class="['filter-chip-btn', { active: showCategories }]"
            data-eh-cat-toggle="1"
            @click="showCategories = !showCategories"
          >
            <span>{{ i18n.categories }}</span>
            <span class="chip-count">{{ enabledCategoryCount }}/10</span>
            <span aria-hidden="true">{{ showCategories ? '▴' : '▾' }}</span>
          </button>

          <button
            type="button"
            :class="['filter-chip-btn', { active: showAdvanced }]"
            @click="showAdvanced = !showAdvanced"
          >
            <span>{{ i18n.advancedOptions }}</span>
            <span aria-hidden="true">{{ showAdvanced ? '▴' : '▾' }}</span>
          </button>

          <button
            v-if="query || fCats !== 0 || fSto || fSh || Number(fSrdd) > 0 || fSpf || fSpt"
            type="button"
            class="filter-chip-btn reset-btn"
            @click="resetAllFilters"
          >
            {{ i18n.clearBtn }}
          </button>
        </div>

        <!-- Category Chips -->
        <div v-if="showCategories" class="category-drawer">
          <div class="category-actions">
            <button type="button" class="cat-util-btn" @click="selectAllCategories">
              {{ i18n.selectAll }}
            </button>
            <button type="button" class="cat-util-btn" @click="invertCategories">
              {{ i18n.invertSelection }}
            </button>
          </div>
          <div class="category-grid">
            <button
              v-for="cat in EH_CATEGORIES"
              :key="cat.bit"
              type="button"
              :data-eh-cat="cat.bit"
              :class="['cat-toggle-pill', { enabled: isCategoryEnabled(cat.bit) }]"
              @click="toggleCategory(cat.bit)"
            >
              <span :class="['eh-cat-badge', cat.colorClass]">{{ cat.label }}</span>
            </button>
          </div>
        </div>

        <!-- Advanced Options Drawer -->
        <div v-if="showAdvanced" class="advanced-drawer">
          <div class="adv-row">
            <label class="adv-field">
              <span class="adv-label">{{ i18n.minRating }}</span>
              <select v-model="fSrdd" class="adv-select">
                <option value="0">{{ i18n.anyRating }}</option>
                <option value="2">2 ★</option>
                <option value="3">3 ★</option>
                <option value="4">4 ★</option>
                <option value="5">5 ★</option>
              </select>
            </label>

            <div class="adv-field">
              <span class="adv-label">{{ i18n.pageRange }}</span>
              <div class="page-range-inputs">
                <input v-model="fSpf" type="number" min="1" placeholder="Min" class="adv-num" />
                <span class="range-sep">–</span>
                <input v-model="fSpt" type="number" min="1" placeholder="Max" class="adv-num" />
              </div>
            </div>
          </div>

          <div class="adv-checks">
            <label class="adv-check-label">
              <input v-model="fSto" type="checkbox" />
              <span>{{ i18n.requireTorrent }}</span>
            </label>
            <label class="adv-check-label">
              <input v-model="fSh" type="checkbox" />
              <span>{{ i18n.browseExpunged }}</span>
            </label>
            <span class="adv-divider">|</span>
            <span class="adv-sub-label">{{ i18n.disableFilters }}:</span>
            <label class="adv-check-label">
              <input v-model="fSfl" type="checkbox" />
              <span>Lang</span>
            </label>
            <label class="adv-check-label">
              <input v-model="fSfu" type="checkbox" />
              <span>Uploader</span>
            </label>
            <label class="adv-check-label">
              <input v-model="fSft" type="checkbox" />
              <span>Tags</span>
            </label>
          </div>
        </div>

        <!-- Favorites Folders (if on /favorites.php) -->
        <div v-if="data.favFolders.length > 0" class="fav-folder-strip">
          <a
            v-for="folder in data.favFolders"
            :key="folder.favcat + folder.label"
            :href="folder.url"
            :class="['fav-folder-pill', { active: folder.active }]"
          >
            <span>{{ folder.label }}</span>
            <span v-if="folder.count" class="folder-count">{{ folder.count }}</span>
          </a>
        </div>
      </section>

      <!-- Result Summary & View Mode Toolbar -->
      <section class="list-toolbar">
        <div class="toolbar-info">
          <h1 v-if="data.heading" class="page-heading">{{ data.heading }}</h1>
          <div v-if="data.resultText" class="result-text">{{ data.resultText }}</div>
        </div>

        <div v-if="data.items.length > 0" class="view-switch">
          <button
            type="button"
            :class="['view-btn', { active: viewMode === 'grid' }]"
            data-eh-view="grid"
            @click="setViewMode('grid')"
          >
            {{ i18n.gridView }}
          </button>
          <button
            type="button"
            :class="['view-btn', { active: viewMode === 'list' }]"
            data-eh-view="list"
            @click="setViewMode('list')"
          >
            {{ i18n.listView }}
          </button>
        </div>
      </section>

      <EhPaginationBar
        :cursor-nav="data.cursorNav"
        :numeric-pages="data.numericPages"
      />

      <!-- Gallery Items: Grid View -->
      <section v-if="data.items.length > 0 && viewMode === 'grid'" class="gallery-grid" data-eh-layout="grid">
        <article
          v-for="item in data.items"
          :key="item.gid"
          class="gallery-card"
        >
          <a :href="item.url" class="card-cover-link">
            <img
              v-if="item.coverUrl"
              :src="item.coverUrl"
              :alt="item.title"
              loading="lazy"
              decoding="async"
              class="card-cover-img"
            />
            <div v-else class="card-cover-placeholder">No Cover</div>

            <div class="cover-top-badges">
              <span :class="['eh-cat-badge', item.categoryClass]">{{ item.category }}</span>
              <span v-if="item.rankText" class="rank-pill">{{ item.rankText }}</span>
            </div>

            <div class="cover-bottom-badges">
              <span v-if="item.language" class="meta-pill">
                {{ item.language }}{{ item.isTranslated ? ' · TR' : '' }}
              </span>
              <span v-if="item.pageCount > 0" class="meta-pill">{{ item.pageCount }}P</span>
            </div>
          </a>

          <div class="card-body">
            <a :href="item.url" class="card-title" :title="item.title">{{ item.title }}</a>

            <div class="card-meta-row">
              <span
                class="star-rating"
                :title="`${item.rating.toFixed(1)} / 5${item.ratingEstimated ? ' (est.)' : ''}`"
              >
                <span class="star-icon">★</span>
                <span>{{ item.rating.toFixed(1) }}</span>
              </span>

              <div class="card-mini-actions">
                <button
                  v-if="item.torrentPopupUrl"
                  type="button"
                  class="mini-action-btn"
                  title="Torrents"
                  @click="openModal('Torrents', item.torrentPopupUrl)"
                >
                  T
                </button>
                <button
                  type="button"
                  :class="['mini-action-btn', { favorited: item.isFavorited }]"
                  :title="item.favoriteTitle || i18n.favoritesBtn"
                  @click="openModal(i18n.favoritesBtn, item.favPopupUrl)"
                >
                  {{ item.isFavorited ? '♥' : '♡' }}
                </button>
              </div>
            </div>

            <div class="card-sub-row">
              <a
                v-if="item.uploader && item.uploaderUrl"
                :href="item.uploaderUrl"
                class="uploader-link"
              >
                {{ item.uploader }}
              </a>
              <span v-else-if="item.posted" class="posted-text">{{ item.posted.slice(0, 10) }}</span>
            </div>

            <div v-if="item.tags.length > 0" class="card-tags">
              <a
                v-for="tag in item.tags.slice(0, 4)"
                :key="tag.full"
                :href="tag.url"
                :class="['mini-tag', tag.weightClass]"
                :title="tag.full"
              >
                {{ tag.label }}
              </a>
            </div>
          </div>
        </article>
      </section>

      <!-- Gallery Items: List View -->
      <section v-else-if="data.items.length > 0 && viewMode === 'list'" class="gallery-list" data-eh-layout="list">
        <article
          v-for="item in data.items"
          :key="item.gid"
          class="gallery-row-card"
        >
          <a :href="item.url" class="row-cover-link">
            <img
              v-if="item.coverUrl"
              :src="item.coverUrl"
              :alt="item.title"
              loading="lazy"
              decoding="async"
              class="row-cover-img"
            />
            <div v-else class="row-cover-placeholder">No Cover</div>
          </a>

          <div class="row-body">
            <div class="row-top-line">
              <span :class="['eh-cat-badge', item.categoryClass]">{{ item.category }}</span>
              <span v-if="item.rankText" class="rank-pill">{{ item.rankText }}</span>
              <span v-if="item.language" class="inline-badge">
                {{ item.language }}{{ item.isTranslated ? ' · TR' : '' }}
              </span>
              <span v-if="item.pageCountText" class="inline-badge">{{ item.pageCountText }}</span>
              <span class="star-rating">
                <span class="star-icon">★</span>
                <span>{{ item.rating.toFixed(1) }}</span>
              </span>
            </div>

            <a :href="item.url" class="row-title">{{ item.title }}</a>

            <div class="row-meta-line">
              <span v-if="item.posted">{{ item.posted }}</span>
              <a
                v-if="item.uploader && item.uploaderUrl"
                :href="item.uploaderUrl"
                class="uploader-link"
              >
                by {{ item.uploader }}
              </a>
              <div class="row-actions">
                <button
                  v-if="item.torrentPopupUrl"
                  type="button"
                  class="mini-action-btn"
                  @click="openModal('Torrents', item.torrentPopupUrl)"
                >
                  {{ i18n.torrentsBtn }}
                </button>
                <button
                  type="button"
                  :class="['mini-action-btn', { favorited: item.isFavorited }]"
                  @click="openModal(i18n.favoritesBtn, item.favPopupUrl)"
                >
                  {{ item.isFavorited ? '♥ ' + (item.favoriteTitle || i18n.favoritedBtn) : '♡ ' + i18n.favoritesBtn }}
                </button>
              </div>
            </div>

            <div v-if="item.tags.length > 0" class="row-tags">
              <a
                v-for="tag in item.tags"
                :key="tag.full"
                :href="tag.url"
                :class="['mini-tag', tag.weightClass]"
                :title="tag.full"
              >
                {{ tag.label }}
              </a>
            </div>
          </div>
        </article>
      </section>

      <!-- Toplist Boards (/toplist.php overview) -->
      <section v-else-if="data.toplistBoards.length > 0" class="toplist-boards">
        <div
          v-for="board in data.toplistBoards"
          :key="board.url"
          class="toplist-card"
        >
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

      <!-- Empty State -->
      <section v-else class="empty-state">
        <div class="empty-text">{{ data.emptyMessage || i18n.noResults }}</div>
      </section>

      <EhPaginationBar
        :cursor-nav="data.cursorNav"
        :numeric-pages="data.numericPages"
      />
    </main>

    <EhActionModal
      :visible="modalState.visible"
      :title="modalState.title"
      :url="modalState.url"
      @close="modalState.visible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { EH_CATEGORIES, type EhListPageData } from '../../model/ehBrowse'
import { i18n } from '../../store/i18n'
import PlatformService from '../../../src/platform/base/service/PlatformService.js'
import EhBrowseHeader from './EhBrowseHeader.vue'
import EhPaginationBar from './EhPaginationBar.vue'
import EhActionModal from './EhActionModal.vue'

const VIEW_MODE_STORAGE_KEY = 'ehunter:browse:viewMode'

const props = defineProps<{
  data: EhListPageData
}>()

defineEmits<{
  (e: 'close'): void
}>()

const savedMode = PlatformService.storageGet(VIEW_MODE_STORAGE_KEY, 'grid')
const viewMode = ref<'grid' | 'list'>(savedMode === 'list' ? 'list' : 'grid')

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

const isDesktopInitial = typeof window !== 'undefined' ? window.innerWidth >= 900 : true
const showCategories = ref(props.data.search.hasSearchBox && isDesktopInitial)
const showAdvanced = ref(props.data.search.advSearch)

const modalState = reactive({
  visible: false,
  title: '',
  url: ''
})

const enabledCategoryCount = computed(() => {
  return EH_CATEGORIES.filter((cat) => (fCats.value & cat.bit) === 0).length
})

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

function clearSearchQuery() {
  query.value = ''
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
</script>

<style lang="scss">
@use './ehCategoryStyles.scss';
</style>

<style lang="scss" scoped>
.list-main {
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: 12px 12px 36px;
  display: flex;
  flex-direction: column;
  gap: 14px;

  @media (min-width: 768px) {
    padding: 16px 20px 44px;
    gap: 16px;
  }
}

.search-card {
  width: 100%;
  background: #1b2027;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  > .search-form {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    gap: 8px;

    > .search-input-wrap {
      position: relative;
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: row;
      align-items: center;

      > .search-input {
        width: 100%;
        height: 40px;
        padding: 0 34px 0 12px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: #121519;
        color: #f9fafb;
        outline: none;

        &:focus {
          border-color: #2ecc71;
        }
      }

      > .clear-input-btn {
        position: absolute;
        right: 4px;
        width: 28px;
        height: 28px;
        border: 0;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.08);
        color: #d1d5db;
        cursor: pointer;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
      }
    }

    > .search-submit-btn {
      height: 40px;
      padding: 0 16px;
      border-radius: 10px;
      border: 0;
      background: #2ecc71;
      color: #09140d;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;

      &:hover {
        background: #27ae60;
      }
    }
  }

  > .filter-toggle-row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    > .filter-chip-btn {
      min-height: 34px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: #232a33;
      color: #d1d5db;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;

      &.active {
        border-color: rgba(46, 204, 113, 0.5);
        background: rgba(46, 204, 113, 0.14);
        color: #86efac;
      }

      &.reset-btn {
        color: #fca5a5;
        border-color: rgba(239, 68, 68, 0.3);
      }

      > .chip-count {
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.32);
        font-size: 11px;
      }
    }
  }

  > .category-drawer {
    padding-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    gap: 8px;

    > .category-actions {
      display: flex;
      flex-direction: row;
      gap: 8px;

      > .cat-util-btn {
        min-height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: #232a33;
        color: #d1d5db;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
    }

    > .category-grid {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 8px;

      > .cat-toggle-pill {
        padding: 4px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: #121519;
        cursor: pointer;
        opacity: 0.35;
        transition: opacity 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
        display: inline-flex;
        flex-direction: row;
        align-items: center;

        &.enabled {
          opacity: 1;
          border-color: rgba(255, 255, 255, 0.35);
          background: rgba(255, 255, 255, 0.06);
        }
      }
    }
  }

  > .advanced-drawer {
    padding-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    gap: 10px;

    > .adv-row {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 12px;

      > .adv-field {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;

        > .adv-label {
          font-size: 12px;
          color: #9ca3af;
        }

        > .adv-select {
          height: 32px;
          padding: 0 8px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.15);
          background: #121519;
          color: #f3f4f6;
        }

        > .page-range-inputs {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 6px;

          > .adv-num {
            width: 68px;
            height: 32px;
            padding: 0 8px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.15);
            background: #121519;
            color: #f3f4f6;
          }
        }
      }
    }

    > .adv-checks {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      font-size: 12px;

      > .adv-check-label {
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        gap: 5px;
        color: #d1d5db;
        cursor: pointer;
      }

      > .adv-divider {
        color: rgba(255, 255, 255, 0.2);
      }

      > .adv-sub-label {
        color: #9ca3af;
      }
    }
  }

  > .fav-folder-strip {
    padding-top: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 6px;

    > .fav-folder-pill {
      min-height: 30px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: #232a33;
      font-size: 12px;
      color: #d1d5db;
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      gap: 6px;

      &.active {
        background: rgba(46, 204, 113, 0.2);
        border-color: rgba(46, 204, 113, 0.55);
        color: #86efac;
        font-weight: 700;
      }

      > .folder-count {
        font-size: 11px;
        opacity: 0.75;
      }
    }
  }
}

.list-toolbar {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  > .toolbar-info {
    display: flex;
    flex-direction: column;
    gap: 2px;

    > .page-heading {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #f9fafb;
    }

    > .result-text {
      font-size: 13px;
      color: #9ca3af;
    }
  }

  > .view-switch {
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: 3px;
    border-radius: 10px;
    background: #1b2027;
    border: 1px solid rgba(255, 255, 255, 0.1);
    gap: 4px;

    > .view-btn {
      min-height: 32px;
      padding: 0 12px;
      border-radius: 7px;
      border: 0;
      background: transparent;
      color: #9ca3af;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;

      &.active {
        background: #2ecc71;
        color: #09140d;
        font-weight: 700;
      }
    }
  }
}

.gallery-grid {
  width: 100%;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 10px;

  @media (min-width: 768px) {
    gap: 14px;
  }

  > .gallery-card {
    width: calc((100% - 10px) / 2);
    background: #1b2027;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    transition: border-color 0.15s ease, transform 0.15s ease;

    @media (min-width: 640px) {
      width: calc((100% - 20px) / 3);
    }

    @media (min-width: 768px) {
      width: calc((100% - 28px) / 3);
    }

    @media (min-width: 980px) {
      width: calc((100% - 42px) / 4);
    }

    @media (min-width: 1240px) {
      width: calc((100% - 56px) / 5);
    }

    &:hover {
      border-color: rgba(46, 204, 113, 0.45);
    }

    > .card-cover-link {
      position: relative;
      width: 100%;
      aspect-ratio: 5 / 7;
      background: #0e1115;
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
        color: #6b7280;
        font-size: 12px;
      }

      > .cover-top-badges {
        position: absolute;
        top: 6px;
        left: 6px;
        right: 6px;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        pointer-events: none;
      }

      > .cover-bottom-badges {
        position: absolute;
        left: 6px;
        right: 6px;
        bottom: 6px;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        pointer-events: none;
      }

      .meta-pill,
      .rank-pill {
        padding: 2px 6px;
        border-radius: 6px;
        background: rgba(12, 15, 20, 0.78);
        backdrop-filter: blur(4px);
        color: #f3f4f6;
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
      }
    }

    > .card-body {
      flex: 1;
      padding: 9px 10px 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;

      > .card-title {
        font-size: 13px;
        font-weight: 600;
        line-height: 1.35;
        color: #f3f4f6;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;

        &:hover {
          color: #86efac;
        }
      }

      > .card-meta-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 6px;

        > .card-mini-actions {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 4px;
        }
      }

      > .card-sub-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        color: #9ca3af;
        min-height: 16px;

        > .uploader-link {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;

          &:hover {
            color: #f3f4f6;
            text-decoration: underline;
          }
        }
      }

      > .card-tags {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: auto;
      }
    }
  }
}

.gallery-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;

  > .gallery-row-card {
    background: #1b2027;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 10px;
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 12px;

    > .row-cover-link {
      width: 92px;
      height: 130px;
      flex-shrink: 0;
      border-radius: 8px;
      overflow: hidden;
      background: #0e1115;
      display: flex;
      flex-direction: column;

      @media (min-width: 768px) {
        width: 112px;
        height: 158px;
      }

      > .row-cover-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      > .row-cover-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        color: #6b7280;
        font-size: 11px;
      }
    }

    > .row-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 7px;

      > .row-top-line {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;

        > .inline-badge,
        > .rank-pill {
          padding: 2px 7px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.08);
          color: #d1d5db;
          font-size: 11px;
          font-weight: 600;
        }
      }

      > .row-title {
        font-size: 15px;
        font-weight: 700;
        line-height: 1.35;
        color: #f9fafb;

        &:hover {
          color: #86efac;
        }
      }

      > .row-meta-line {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        font-size: 12px;
        color: #9ca3af;

        > .uploader-link:hover {
          color: #f3f4f6;
          text-decoration: underline;
        }

        > .row-actions {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 6px;
        }
      }

      > .row-tags {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 5px;
      }
    }
  }
}

.star-rating {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  font-weight: 700;
  color: #fbbf24;
}

.mini-action-btn {
  min-width: 28px;
  height: 26px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #e5e7eb;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;

  &.favorited {
    border-color: rgba(244, 63, 94, 0.5);
    background: rgba(244, 63, 94, 0.18);
    color: #fda4af;
  }
}

.mini-tag {
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: #d1d5db;
  font-size: 11px;
  line-height: 1.3;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.gtl {
    border-style: dashed;
    opacity: 0.85;
  }

  &.gtw {
    border-style: dotted;
    opacity: 0.72;
  }

  &:hover {
    background: rgba(46, 204, 113, 0.18);
    border-color: rgba(46, 204, 113, 0.45);
    color: #ffffff;
  }
}

.toplist-boards {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 14px;

  > .toplist-card {
    width: 100%;
    background: #1b2027;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;

    @media (min-width: 768px) {
      width: calc((100% - 14px) / 2);
    }

    > .toplist-title {
      font-size: 15px;
      font-weight: 700;
      color: #86efac;
    }

    > .toplist-entries {
      display: flex;
      flex-direction: column;
      gap: 5px;

      > .toplist-entry {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        padding: 4px 6px;
        border-radius: 6px;
        font-size: 12px;

        &:hover {
          background: rgba(255, 255, 255, 0.06);
        }

        > .entry-rank {
          min-width: 30px;
          font-weight: 700;
          color: #fbbf24;
        }

        > .entry-name {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          color: #e5e7eb;
        }
      }
    }
  }
}

.empty-state {
  width: 100%;
  padding: 36px 16px;
  border-radius: 14px;
  background: #1b2027;
  border: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  > .empty-text {
    color: #9ca3af;
    font-size: 14px;
    text-align: center;
  }
}
</style>
