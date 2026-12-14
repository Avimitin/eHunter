<template>
  <div
    :class="['mj-root', 'eh-browse-root', 'eh-list-app', { 'is-inactive': !mojaveState.isWindowActive }]"
    :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
    :data-accent="mojaveState.accent"
    :data-hand="mojaveState.handedness"
    :data-section="data.sectionType || 'home'"
  >
    <EhBrowseHeader
      ref="headerRef"
      mode="list"
      :title-text="headerTitleText"
      :view-mode="viewMode"
      :show-view-switch="data.items.length > 0"
      :show-sidebar="showSidebar"
      :show-filter-bar="isMobileBrowse ? showMobileFilterSheet : showFilterBar"
      :sort-key="sortKey"
      :sort-dir="sortDir"
      :enabled-cat-count="enabledCategoryCount"
      :has-active-filter="hasAnyActiveFilter"
      :query="query"
      @update:query="query = $event"
      @close="$emit('close')"
      @set-view="setViewMode"
      @toggle-sidebar="toggleSidebarUser"
      @toggle-filter-bar="handleToggleFilterBar"
      @select-sort="selectMobileSort"
      @submit-search="submitSearch"
      @open-mobile-prefs="showMobilePrefsSheet = true"
    />

    <!-- Desktop Mojave Scope Bar (Categories & Advanced Search) -->
    <section
      v-if="!isMobileBrowse && (showFilterBar || data.favFolders.length > 0)"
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
          v-if="hasAnyActiveFilter"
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

    <!-- Mobile Active Filter Summary Bar -->
    <div v-if="isMobileBrowse && hasAnyActiveFilter" class="mob-active-filter-bar">
      <button type="button" class="mob-filter-summary-btn" @click="showMobileFilterSheet = true">
        <span>{{ mobileFilterSummary }}</span>
      </button>
      <button type="button" class="mj-tb-btn mob-filter-clear-btn" @click="clearAndResubmitFilters">
        {{ i18n.clearBtn }}
      </button>
    </div>

    <!-- Main Split Workspace: Source-List Sidebar + Dense Content + Inspector -->
    <div class="list-workspace">
      <!-- Desktop Mojave Translucent Source-List Sidebar -->
      <nav
        v-if="!isMobileBrowse && showSidebar && data.navLinks.length > 0"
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
                  class="desktop-row"
                  @click="handleCardBodyClick(item)"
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
                      <div v-if="showMatchedWatchedTagsSection && getMatchedWatchedTags(item).length > 0" class="matched-watched-tags table-matched-tags">
                        <a
                          v-for="tag in getMatchedWatchedTags(item)"
                          :key="tag.full"
                          :href="tag.url"
                          class="matched-tag-text"
                          :title="tag.full"
                          @click.stop
                        >
                          <span class="tag-accent-dot" aria-hidden="true"></span>
                          <span class="tag-label-span">{{ tag.label }}</span>
                        </a>
                      </div>
                      <div v-else-if="item.tags.length > 0" class="table-tag-strip">
                        <a
                          v-for="tag in item.tags.slice(0, 5)"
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
                  <td class="cell-num"><span class="mj-star">★</span>{{ item.rating.toFixed(1) }}</td>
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
                        :class="['row-mini-btn', { favorited: isItemFavorited(item) }]"
                        :title="getItemFavoriteTitle(item)"
                        @click.stop="openFavAction(item)"
                      >
                        {{ isItemFavorited(item) ? '♥' : '♡' }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Mobile Dense Finder List (1-Tap Open + Quick Peek + Fav) -->
          <div class="mobile-compact-list">
            <article
              v-for="item in sortedItems"
              :key="item.gid"
              class="gallery-row-card"
              @click="handleCardBodyClick(item)"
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

                <div v-if="showMatchedWatchedTagsSection && getMatchedWatchedTags(item).length > 0" class="matched-watched-tags">
                  <a
                    v-for="tag in getMatchedWatchedTags(item)"
                    :key="tag.full"
                    :href="tag.url"
                    class="matched-tag-text"
                    :title="tag.full"
                    @click.stop
                  >
                    <span class="tag-accent-dot" aria-hidden="true"></span>
                    <span class="tag-label-span">{{ tag.label }}</span>
                  </a>
                </div>

                <div class="row-dense-meta">
                  <span :class="['eh-cat-badge', item.categoryClass]">{{ item.category }}</span>
                  <span v-if="item.rankText" class="mono-meta">{{ item.rankText }}</span>
                  <span v-if="item.pageCount > 0" class="mono-meta">{{ item.pageCount }}p</span>
                  <span class="mono-meta"><span class="mj-star">★</span>{{ item.rating.toFixed(1) }}</span>
                  <span v-if="item.language" class="mono-meta">{{ item.language }}</span>
                  <span v-if="item.posted" class="mono-meta">{{ item.posted.slice(5, 10) }}</span>
                  <span v-if="item.uploader" class="uploader-inline">{{ item.uploader }}</span>
                </div>

                <div v-if="(!isWatchedOrPopularOnly && (data.sectionType !== 'favorites' || getMatchedWatchedTags(item).length === 0)) && item.tags.length > 0" class="row-dense-tags">
                  <a
                    v-for="tag in item.tags.slice(0, 4)"
                    :key="tag.full"
                    :href="tag.url"
                    :class="['mj-tag-chip', tag.weightClass]"
                    @click.stop
                  >
                    <span v-if="showMatchedWatchedTagsSection || tag.isWatched" class="tag-accent-dot" aria-hidden="true"></span>
                    <span>{{ tag.label }}</span>
                  </a>
                </div>
              </div>

              <div class="row-side-btns">
                <button
                  type="button"
                  :class="['row-mini-btn', 'mob-row-btn', { favorited: isItemFavorited(item) }]"
                  :aria-label="getItemFavoriteTitle(item)"
                  :title="getItemFavoriteTitle(item)"
                  @click.stop="openFavAction(item)"
                >
                  {{ isItemFavorited(item) ? '♥' : '♡' }}
                </button>
                <button
                  type="button"
                  class="row-mini-btn mob-row-btn"
                  :data-eh-peek="item.gid"
                  :aria-label="i18n.quickPeek"
                  :title="i18n.quickPeek"
                  @click.stop="peekItem = item"
                >
                  ⋯
                </button>
              </div>
            </article>
          </div>
        </template>

        <!-- View 2: High-Density Contact-Sheet Icon Grid (Rich Desktop Cards + 2-col Mobile Default) -->
        <section
          v-else-if="sortedItems.length > 0 && viewMode === 'grid'"
          :class="['gallery-grid', isMobileBrowse ? `mob-grid-cols-${mobileGridCols}` : 'desk-rich-grid']"
          data-eh-layout="grid"
        >
          <article
            v-for="item in sortedItems"
            :key="item.gid"
            class="gallery-card"
            @click="handleCardBodyClick(item)"
          >
            <div class="card-cover-frame">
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
              <span v-if="!isMobileBrowse && item.rankText" class="card-rank-badge">{{ item.rankText }}</span>
              <button
                v-if="isMobileBrowse"
                type="button"
                class="card-peek-btn"
                :data-eh-peek="item.gid"
                :aria-label="i18n.quickPeek"
                :title="i18n.quickPeek"
                @click.stop="peekItem = item"
              >
                ⋯
              </button>
            </div>

            <!-- Mobile compact card body (unchanged) -->
            <div v-if="isMobileBrowse" class="card-body">
              <a :href="item.url" class="card-title" :title="item.title" @click.stop>{{ item.title }}</a>

              <div v-if="showMatchedWatchedTagsSection && getMatchedWatchedTags(item).length > 0" class="matched-watched-tags">
                <a
                  v-for="tag in getMatchedWatchedTags(item)"
                  :key="tag.full"
                  :href="tag.url"
                  class="matched-tag-text"
                  :title="tag.full"
                  @click.stop
                >
                  <span class="tag-accent-dot" aria-hidden="true"></span>
                  <span class="tag-label-span">{{ tag.label }}</span>
                </a>
              </div>

              <div class="card-dense-line">
                <span class="cat-short">{{ item.rankText ? `${item.rankText} ` : '' }}{{ item.category }}</span>
                <span class="mono-num">{{ item.pageCount > 0 ? `${item.pageCount}p` : '' }} <span class="mj-star">★</span>{{ item.rating.toFixed(1) }}</span>
              </div>
            </div>

            <!-- Desktop rich at-a-glance card body -->
            <div v-else class="card-body desk-card-body">
              <div class="desk-card-meta-top">
                <span :class="['eh-cat-badge', item.categoryClass]">{{ item.category }}</span>
                <span v-if="item.language || item.isTranslated" class="desk-lang-pill">
                  {{ item.language ? (item.isTranslated ? `${item.language}·TR` : item.language) : 'TR' }}
                </span>
                <span class="desk-pages-rating">
                  <span v-if="item.pageCount > 0">{{ item.pageCount }}p</span>
                  <span><span class="mj-star">★</span>{{ item.rating.toFixed(1) }}</span>
                </span>
              </div>

              <a :href="item.url" class="card-title desk-card-title" :title="item.title" @click.stop>{{ item.title }}</a>

              <div v-if="getDesktopCardTags(item).visible.length > 0" class="desk-card-tags">
                <a
                  v-for="entry in getDesktopCardTags(item).visible"
                  :key="entry.tag.full"
                  :href="entry.tag.url"
                  :class="['mj-tag-chip', entry.tag.weightClass, { 'is-watched-chip': entry.watched }]"
                  :title="entry.tag.full"
                  @click.stop
                >
                  <span v-if="entry.watched" class="tag-accent-dot" aria-hidden="true"></span>
                  <span class="tag-chip-text">{{ entry.tag.label }}</span>
                </a>
                <span
                  v-if="getDesktopCardTags(item).extraCount > 0"
                  class="desk-tag-more"
                  :title="getDesktopCardTags(item).extraTitle"
                >
                  +{{ getDesktopCardTags(item).extraCount }}
                </span>
              </div>

              <div class="desk-card-footer">
                <div class="desk-footer-meta">
                  <span v-if="item.posted" class="desk-date">{{ item.posted.slice(0, 10) }}</span>
                  <a
                    v-if="item.uploader && item.uploaderUrl"
                    :href="item.uploaderUrl"
                    class="desk-uploader"
                    :title="item.uploader"
                    @click.stop
                  >
                    {{ item.uploader }}
                  </a>
                  <span v-else-if="item.uploader" class="desk-uploader" :title="item.uploader">{{ item.uploader }}</span>
                </div>

                <div class="desk-footer-acts">
                  <button
                    v-if="item.torrentPopupUrl"
                    type="button"
                    class="row-mini-btn"
                    :title="i18n.torrentsBtn"
                    @click.stop="openModal(i18n.torrentsBtn, item.torrentPopupUrl)"
                  >
                    T
                  </button>
                  <button
                    type="button"
                    :class="['row-mini-btn', { favorited: isItemFavorited(item) }]"
                    :title="getItemFavoriteTitle(item)"
                    @click.stop="openFavAction(item)"
                  >
                    {{ isItemFavorited(item) ? '♥' : '♡' }}
                  </button>
                </div>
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
    </div>

    <EhPaginationBar
      v-if="!isMobileBrowse"
      :cursor-nav="data.cursorNav"
      :numeric-pages="data.numericPages"
      :summary-text="statusSummaryText"
    />

    <!-- Mobile Sticky Bottom Chrome: Favorites Category Bar + Thumb-Zone Navigation Bar -->
    <div v-if="isMobileBrowse" class="mob-bottom-chrome">
      <div v-if="data.favFolders.length > 0" class="mob-fav-strip mj-mat mj-mat--titlebar" data-eh-fav-strip="1">
        <a
          v-for="folder in data.favFolders"
          :key="folder.favcat + folder.label"
          :href="folder.url"
          :aria-pressed="folder.active"
          class="mob-fav-chip"
        >
          <span>{{ folder.label }}</span>
          <span v-if="folder.count" class="folder-num">({{ folder.count }})</span>
        </a>
      </div>

      <nav
        :class="['mob-bottom-dock', 'mj-mat', 'mj-mat--titlebar', `hand-${mojaveState.handedness}`]"
        aria-label="Mobile browse bar"
      >
      <button
        type="button"
        class="dock-search-bar"
        data-eh-cat-toggle="1"
        data-eh-search-trigger="1"
        :aria-label="i18n.filtersTitle"
        @click="showMobileFilterSheet = true"
      >
        <svg class="dock-search-glass" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path fill="currentColor" d="M11.742 10.344a6.5 6.5 0 10-1.397 1.398h-.001l3.85 3.85a1 1 0 001.415-1.414l-3.85-3.85zm-5.242.656a5 5 0 110-10 5 5 0 010 10z" />
        </svg>
        <span :class="['dock-search-text', { placeholder: !query }]">{{ query || `${i18n.searchBtn}…` }}</span>
        <span v-if="enabledCategoryCount < 10" class="dock-filter-badge">{{ enabledCategoryCount }}/10</span>
        <span v-else-if="hasAnyActiveFilter" class="dock-filter-dot" aria-hidden="true"></span>
      </button>

      <button
        type="button"
        class="mj-tb-btn dock-btn dock-sections"
        data-eh-mobile-sections="1"
        @click="showMobileSectionsSheet = true"
      >
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path fill="currentColor" d="M2 3.5A1.5 1.5 0 013.5 2h3.172a1.5 1.5 0 011.06.44l.829.828a.5.5 0 00.353.146H12.5A1.5 1.5 0 0114 4.914V12.5A1.5 1.5 0 0112.5 14h-9A1.5 1.5 0 012 12.5v-9z" />
        </svg>
        <span class="dock-btn-text">{{ compactSectionLabel }}</span>
      </button>

      <div class="mj-seg dock-nav-seg" aria-label="Page navigation">
        <a
          v-if="effectivePrevUrl"
          :href="effectivePrevUrl"
          class="nav-seg-cell"
          aria-label="Previous page"
        >
          ‹
        </a>
        <span v-else class="nav-seg-cell disabled">‹</span>

        <button
          type="button"
          class="nav-seg-cell jump-icon-btn"
          data-eh-mobile-jump="1"
          :disabled="!hasMobilePagerOptions"
          :aria-label="i18n.jumpSeek"
          :title="i18n.jumpSeek"
          @click="showMobileJumpSheet = true"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path fill="currentColor" d="M4.5 1a.5.5 0 01.5.5V2h6v-.5a.5.5 0 011 0V2h1.5A1.5 1.5 0 0115 3.5v10a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 011 13.5v-10A1.5 1.5 0 012.5 2H4v-.5a.5.5 0 01.5-.5zM2.5 5v8.5a.5.5 0 00.5.5h10a.5.5 0 00.5-.5V5h-11zm2 2.5a.5.5 0 01.5-.5h2a.5.5 0 01.5.5v2a.5.5 0 01-.5.5H5a.5.5 0 01-.5-.5v-2z" />
          </svg>
        </button>

        <a
          v-if="effectiveNextUrl"
          :href="effectiveNextUrl"
          class="nav-seg-cell"
          aria-label="Next page"
        >
          ›
        </a>
        <span v-else class="nav-seg-cell disabled">›</span>
      </div>

      <button
        type="button"
        class="mj-tb-btn dock-btn dock-prefs"
        data-eh-mobile-prefs="1"
        :aria-label="i18n.prefsAndMenu"
        @click="showMobilePrefsSheet = true"
      >
        ⋯
      </button>
    </nav>
    </div>

    <!-- Sheet 1: Mobile Unified Filter & Search (Search Input at Bottom) -->
    <EhMobileSheet
      :visible="showMobileFilterSheet"
      :title="i18n.filtersTitle"
      @close="showMobileFilterSheet = false"
    >
      <div class="mob-sheet-section">
        <div class="mob-section-top">
          <span class="mob-sec-heading">{{ i18n.categories }} ({{ enabledCategoryCount }}/10)</span>
          <div class="mob-sec-mini-actions">
            <button type="button" class="mj-tb-btn" @click="selectAllCategories">{{ i18n.selectAll }}</button>
            <button type="button" class="mj-tb-btn" @click="invertCategories">{{ i18n.invertSelection }}</button>
          </div>
        </div>
        <div class="mob-cat-grid">
          <button
            v-for="cat in EH_CATEGORIES"
            :key="cat.bit"
            type="button"
            :data-eh-cat="cat.bit"
            :aria-pressed="isCategoryEnabled(cat.bit)"
            class="mob-cat-btn"
            @click="toggleCategory(cat.bit)"
          >
            <span :class="['cat-dot', cat.colorClass]"></span>
            <span class="cat-name">{{ cat.label }}</span>
          </button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.minRating }}</span>
        <div role="radiogroup" class="mj-seg mob-rating-seg">
          <button
            v-for="opt in ratingOptions"
            :key="opt.val"
            type="button"
            role="radio"
            :aria-checked="fSrdd === opt.val"
            @click="fSrdd = opt.val"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.pageRange }}</span>
        <div class="mob-range-row">
          <input
            v-model="fSpf"
            type="number"
            inputmode="numeric"
            min="1"
            placeholder="Min"
            class="mj-field mob-sheet-input"
          />
          <span class="range-dash">–</span>
          <input
            v-model="fSpt"
            type="number"
            inputmode="numeric"
            min="1"
            placeholder="Max"
            class="mj-field mob-sheet-input"
          />
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.advancedOptions }}</span>
        <div class="mob-check-list">
          <label class="mob-check-row">
            <span>{{ i18n.requireTorrent }}</span>
            <input v-model="fSto" type="checkbox" class="mob-checkbox" />
          </label>
          <label class="mob-check-row">
            <span>{{ i18n.browseExpunged }}</span>
            <input v-model="fSh" type="checkbox" class="mob-checkbox" />
          </label>
          <label class="mob-check-row">
            <span>{{ i18n.disableFilters }}: Lang</span>
            <input v-model="fSfl" type="checkbox" class="mob-checkbox" />
          </label>
          <label class="mob-check-row">
            <span>{{ i18n.disableFilters }}: Uploader</span>
            <input v-model="fSfu" type="checkbox" class="mob-checkbox" />
          </label>
          <label class="mob-check-row">
            <span>{{ i18n.disableFilters }}: Tags</span>
            <input v-model="fSft" type="checkbox" class="mob-checkbox" />
          </label>
        </div>
      </div>

      <template #footer>
        <div class="mob-filter-footer-stack">
          <div v-if="recentSearches.length > 0" class="mob-recent-searches" data-eh-recent-searches="1">
            <div class="recent-head">
              <span class="recent-title">{{ i18n.recentSearches }}</span>
              <button
                type="button"
                class="recent-clear-btn"
                data-eh-recent-clear="1"
                @click="clearRecentSearches"
              >
                {{ i18n.clearBtn }}
              </button>
            </div>
            <div class="mob-recent-chips">
              <div
                v-for="term in recentSearches"
                :key="term"
                class="recent-chip"
                data-eh-recent-chip="1"
              >
                <button
                  type="button"
                  class="recent-chip-btn"
                  @click="pickRecentSearch(term)"
                >
                  {{ term }}
                </button>
                <button
                  type="button"
                  class="recent-chip-del"
                  :aria-label="`Remove ${term}`"
                  @click.stop="removeRecentSearch(term)"
                >
                  ×
                </button>
              </div>
            </div>
          </div>
          <div class="mob-bottom-search-box">
            <svg class="search-glass" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path fill="currentColor" d="M11.742 10.344a6.5 6.5 0 10-1.397 1.398h-.001l3.85 3.85a1 1 0 001.415-1.414l-3.85-3.85zm-5.242.656a5 5 0 110-10 5 5 0 010 10z" />
            </svg>
            <input
              v-model="query"
              type="search"
              enterkeyhint="search"
              class="mj-field mob-bottom-search-input"
              :placeholder="i18n.searchPlaceholder"
              aria-label="Search galleries"
              @keydown.enter.prevent="applyMobileSearch"
            />
            <button
              v-if="query"
              type="button"
              class="search-clear"
              :aria-label="i18n.clearBtn"
              @click="query = ''"
            >
              ×
            </button>
          </div>
          <div class="mob-bottom-search-btns">
            <button type="button" class="mj-btn mob-footer-btn" @click="resetAllFilters">
              {{ i18n.clearBtn }}
            </button>
            <button type="button" class="mj-btn mj-btn--default mob-footer-primary" @click="applyMobileSearch">
              {{ i18n.searchBtn }}
            </button>
          </div>
        </div>
      </template>
    </EhMobileSheet>

    <!-- Sheet 2: Mobile Sections Navigation -->
    <EhMobileSheet
      :visible="showMobileSectionsSheet"
      :title="i18n.sectionsBtn"
      @close="showMobileSectionsSheet = false"
    >
      <div v-if="internalNavLinks.length > 0" class="mob-sheet-section">
        <span class="mob-sec-heading">Locations</span>
        <div class="mob-nav-list">
          <a
            v-for="link in internalNavLinks"
            :key="link.url + link.label"
            :href="link.url"
            :aria-current="link.active ? 'page' : undefined"
            :class="['mob-nav-row', { active: link.active }]"
            @click="showMobileSectionsSheet = false"
          >
            <span>{{ link.label }}</span>
            <span class="row-arrow">›</span>
          </a>
        </div>
      </div>

      <div v-if="externalNavLinks.length > 0" class="mob-sheet-section">
        <span class="mob-sec-heading">Community</span>
        <div class="mob-nav-list">
          <a
            v-for="link in externalNavLinks"
            :key="link.url + link.label"
            :href="link.url"
            target="_blank"
            rel="noopener noreferrer"
            class="mob-nav-row"
            @click="showMobileSectionsSheet = false"
          >
            <span>{{ link.label }}</span>
            <span class="row-arrow">↗</span>
          </a>
        </div>
      </div>
    </EhMobileSheet>

    <!-- Sheet 3: Mobile Jump / Seek & Pagination -->
    <EhMobileSheet
      :visible="showMobileJumpSheet"
      :title="i18n.jumpSeek"
      @close="showMobileJumpSheet = false"
    >
      <div class="mob-sheet-section">
        <div class="mob-pager-endpoints">
          <a v-if="data.cursorNav.firstUrl" :href="data.cursorNav.firstUrl" class="mj-btn mob-page-btn">« First</a>
          <a v-if="effectivePrevUrl" :href="effectivePrevUrl" class="mj-btn mob-page-btn">‹ Prev</a>
          <a v-if="effectiveNextUrl" :href="effectiveNextUrl" class="mj-btn mob-page-btn">Next ›</a>
          <a v-if="data.cursorNav.lastUrl" :href="data.cursorNav.lastUrl" class="mj-btn mob-page-btn">Last »</a>
        </div>
      </div>

      <div v-if="data.cursorNav.hasJumpSeek" class="mob-sheet-section">
        <span class="mob-sec-heading">Quick Jump</span>
        <div class="mob-jump-grid">
          <button
            v-for="off in quickOffsets"
            :key="off"
            type="button"
            class="mj-btn mob-jump-chip"
            @click="navigateJump(off)"
          >
            {{ off }}
          </button>
        </div>

        <div class="mob-seek-date-row">
          <input
            v-model="seekDate"
            type="date"
            class="mj-field mob-sheet-input"
            :min="data.cursorNav.minDate || '2007-03-20'"
            :max="data.cursorNav.maxDate"
          />
          <button
            type="button"
            class="mj-btn mj-btn--default mob-seek-apply"
            :disabled="!seekDate"
            @click="navigateSeek"
          >
            {{ i18n.applyBtn }}
          </button>
        </div>
      </div>

      <div v-if="data.numericPages.length > 0" class="mob-sheet-section">
        <span class="mob-sec-heading">Pages</span>
        <div class="mob-num-pages">
          <template v-for="pg in data.numericPages" :key="pg.label + (pg.url || '')">
            <a
              v-if="pg.url && !pg.active && !pg.disabled"
              :href="pg.url"
              class="mj-btn mob-num-btn"
            >
              {{ pg.label }}
            </a>
            <span
              v-else
              :class="['mj-btn', 'mob-num-btn', { 'mj-btn--default': pg.active, disabled: pg.disabled }]"
            >
              {{ pg.label }}
            </span>
          </template>
        </div>
      </div>
    </EhMobileSheet>

    <!-- Sheet 4: Mobile Quick-Peek Inspector -->
    <EhMobileSheet
      :visible="Boolean(peekItem)"
      :title="i18n.quickPeek"
      @close="peekItem = null"
    >
      <template v-if="peekItem">
        <div class="mob-peek-hero">
          <a :href="peekItem.url" class="peek-cover-box">
            <img v-if="peekItem.coverUrl" :src="peekItem.coverUrl" :alt="peekItem.title" class="peek-cover-img" />
          </a>
          <div class="peek-info-col">
            <div class="peek-badge-line">
              <span :class="['eh-cat-badge', peekItem.categoryClass]">{{ peekItem.category }}</span>
              <span v-if="peekItem.pageCount > 0" class="mono-meta">{{ peekItem.pageCount }}p</span>
              <span class="mono-meta"><span class="mj-star">★</span>{{ peekItem.rating.toFixed(1) }}</span>
            </div>
            <div class="peek-title">{{ peekItem.title }}</div>
            <div v-if="showMatchedWatchedTagsSection && getMatchedWatchedTags(peekItem).length > 0" class="matched-watched-tags">
              <a
                v-for="tag in getMatchedWatchedTags(peekItem)"
                :key="tag.full"
                :href="tag.url"
                class="matched-tag-text"
              >
                <span class="tag-accent-dot" aria-hidden="true"></span>
                <span class="tag-label-span">{{ tag.label }}</span>
              </a>
            </div>
            <div class="peek-submeta">
              <span v-if="peekItem.language">{{ peekItem.language }}</span>
              <span v-if="peekItem.posted">{{ peekItem.posted }}</span>
              <a v-if="peekItem.uploader && peekItem.uploaderUrl" :href="peekItem.uploaderUrl" class="peek-uploader">
                {{ peekItem.uploader }}
              </a>
              <span v-else-if="peekItem.uploader">{{ peekItem.uploader }}</span>
            </div>
          </div>
        </div>

        <div v-if="peekItem.tags.length > 0" class="mob-sheet-section">
          <span class="mob-sec-heading">{{ i18n.tagsTitle }} ({{ peekItem.tags.length }})</span>
          <div class="mob-peek-tags">
            <a
              v-for="tag in peekItem.tags"
              :key="tag.full"
              :href="tag.url"
              :class="['mob-peek-tag', tag.weightClass]"
            >
              {{ tag.full }}
            </a>
          </div>
        </div>
      </template>

      <template #footer v-if="peekItem">
        <button
          type="button"
          class="mj-btn mob-footer-btn"
          @click="openFavFromPeek(peekItem)"
        >
          {{ isItemFavorited(peekItem) ? '♥ ' : '♡ ' }}{{ i18n.favoritesBtn }}
        </button>
        <button
          v-if="peekItem.torrentPopupUrl"
          type="button"
          class="mj-btn mob-footer-btn"
          @click="openModalFromPeek(i18n.torrentsBtn, peekItem.torrentPopupUrl)"
        >
          {{ i18n.torrentsBtn }}
        </button>
        <a :href="peekItem.url" class="mj-btn mj-btn--default mob-footer-primary">
          {{ i18n.openGallery }}
        </a>
      </template>
    </EhMobileSheet>

    <!-- Sheet 5: Mobile Menu, View, Sort & Appearance -->
    <EhMobileSheet
      :visible="showMobilePrefsSheet"
      :title="i18n.prefsAndMenu"
      @close="showMobilePrefsSheet = false"
    >
      <div v-if="data.items.length > 0" class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.menuView }}</span>
        <div role="radiogroup" aria-label="View mode" class="mj-seg mob-full-seg">
          <button
            type="button"
            role="radio"
            data-eh-view="list"
            :aria-checked="viewMode === 'list'"
            @click="setViewMode('list')"
          >
            {{ i18n.tableView }}
          </button>
          <button
            type="button"
            role="radio"
            data-eh-view="grid"
            :aria-checked="viewMode === 'grid'"
            @click="setViewMode('grid')"
          >
            {{ i18n.iconView }}
          </button>
        </div>
      </div>

      <div v-if="data.items.length > 0" class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.gridColumns }}</span>
        <div role="radiogroup" :aria-label="i18n.gridColumns" class="mj-seg mob-full-seg">
          <button
            v-for="cols in gridColumnOptions"
            :key="cols"
            type="button"
            role="radio"
            :data-eh-grid-cols="cols"
            :aria-checked="mobileGridCols === cols"
            @click="setMobileGridCols(cols)"
          >
            {{ cols }}×
          </button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.sortBy }}</span>
        <div class="mob-sort-grid">
          <button
            v-for="opt in mobileSortOptions"
            :key="opt.key"
            type="button"
            :aria-pressed="sortKey === opt.key"
            :class="['mj-tb-btn', 'mob-sort-btn', { active: sortKey === opt.key }]"
            @click="selectMobileSort(opt.key)"
          >
            <span>{{ opt.label }}</span>
            <span v-if="sortKey === opt.key && opt.key !== 'none'" class="sort-dir">{{ sortDir === 'asc' ? '▲' : '▼' }}</span>
          </button>
        </div>
      </div>

      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.appearance }}</span>
        <div role="radiogroup" class="mj-seg mob-full-seg">
          <button
            type="button"
            role="radio"
            :aria-checked="mojaveState.appearance === 'auto'"
            @click="setMojaveAppearance('auto')"
          >
            {{ i18n.appearanceAuto }}
          </button>
          <button
            type="button"
            role="radio"
            :aria-checked="mojaveState.appearance === 'light'"
            @click="setMojaveAppearance('light')"
          >
            {{ i18n.appearanceLight }}
          </button>
          <button
            type="button"
            role="radio"
            :aria-checked="mojaveState.appearance === 'dark'"
            @click="setMojaveAppearance('dark')"
          >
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

    <EhFavSheet
      :visible="favSheetState.visible"
      :url="favSheetState.url"
      :is-test-mode="data.isTestMode"
      :initial-favorited="favSheetState.initialFavorited"
      :initial-title="favSheetState.title"
      @close="favSheetState.visible = false"
      @saved="handleFavSaved"
      @fallback-modal="(url) => openModal(i18n.favoritesBtn, url)"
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
import { EH_CATEGORIES, type EhGalleryCardItem, type EhGalleryTag, type EhListPageData } from '../../model/ehBrowse'
import { i18n, lang, setLang } from '../../store/i18n'
import {
  MOJAVE_ACCENTS,
  initMojaveTheme,
  mojaveState,
  setMojaveAccent,
  setMojaveAppearance,
  setMojaveHandedness
} from '../../store/mojaveTheme'
import { isPhoneViewport } from '../../utils/mobileViewport'
import { readCachedWatchedTags, syncWatchedTagsFromMyTagsIfNeeded } from '../../utils/watchedTagsCache'
import PlatformService from '../../../src/platform/base/service/PlatformService.js'
import EhBrowseHeader from './EhBrowseHeader.vue'
import EhPaginationBar from './EhPaginationBar.vue'
import EhActionModal from './EhActionModal.vue'
import EhMobileSheet from './EhMobileSheet.vue'
import EhFavSheet from './EhFavSheet.vue'

const VIEW_MODE_STORAGE_KEY = 'ehunter:browse:viewMode'
const MOBILE_GRID_COLS_KEY = 'ehunter:browse:mobileGridCols'
const RECENT_SEARCHES_KEY = 'ehunter:browse:recentSearches'
const MAX_RECENT_SEARCHES = 10

const props = defineProps<{
  data: EhListPageData
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

initMojaveTheme()

function normalizeGridCols(raw: unknown): 1 | 2 | 3 | 4 {
  const n = Number(raw)
  if (n === 1 || n === 2 || n === 3 || n === 4) {
    return n
  }
  return 2
}

const isMobileBrowse = ref(isPhoneViewport())
const savedMode = PlatformService.storageGet(VIEW_MODE_STORAGE_KEY, null)
const viewMode = ref<'grid' | 'list'>(
  savedMode === 'list' || savedMode === 'grid' ? savedMode : 'grid'
)
const gridColumnOptions = [1, 2, 3, 4] as const
const mobileGridCols = ref<1 | 2 | 3 | 4>(
  normalizeGridCols(PlatformService.storageGet(MOBILE_GRID_COLS_KEY, 2))
)

const userToggledSidebar = ref(false)

const showSidebar = ref(typeof window !== 'undefined' ? window.innerWidth >= 860 : false)
const showFilterBar = ref(props.data.search.hasSearchBox && (typeof window !== 'undefined' ? window.innerWidth >= 900 : false))
const showAdvanced = ref(props.data.search.advSearch)

const showMobileFilterSheet = ref(false)
const showMobileSectionsSheet = ref(false)
const showMobileJumpSheet = ref(false)
const showMobilePrefsSheet = ref(false)
const peekItem = ref<EhGalleryCardItem | null>(null)
const seekDate = ref(props.data.cursorNav.maxDate || '')
const quickOffsets = ['1d', '3d', '1w', '2w', '1m', '6m', '1y', '2y']

function toggleSidebarUser() {
  userToggledSidebar.value = true
  showSidebar.value = !showSidebar.value
}

function handleToggleFilterBar() {
  if (isMobileBrowse.value) {
    showMobileFilterSheet.value = !showMobileFilterSheet.value
  } else {
    showFilterBar.value = !showFilterBar.value
  }
}

function readRecentSearchesFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, MAX_RECENT_SEARCHES)
  } catch {
    return []
  }
}

const recentSearches = ref<string[]>(readRecentSearchesFromStorage())
const cachedWatchedSet = ref<Set<string>>(readCachedWatchedTags())
const favOverrides = reactive<Record<string, { isFavorited: boolean; title: string }>>({})
const favSheetState = reactive({
  visible: false,
  gid: '',
  url: '',
  initialFavorited: false,
  title: ''
})

const isWatchedOrPopularOnly = computed(
  () => props.data.sectionType === 'watched' || props.data.sectionType === 'popular'
)
const showMatchedWatchedTagsSection = computed(
  () =>
    props.data.sectionType === 'watched' ||
    props.data.sectionType === 'popular' ||
    props.data.sectionType === 'favorites'
)

function saveRecentSearch(raw: string) {
  const cleaned = raw.trim()
  if (!cleaned) return
  const lower = cleaned.toLowerCase()
  const next = [cleaned, ...recentSearches.value.filter((item) => item.toLowerCase() !== lower)].slice(
    0,
    MAX_RECENT_SEARCHES
  )
  recentSearches.value = next
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

function removeRecentSearch(term: string) {
  const lower = term.toLowerCase()
  const next = recentSearches.value.filter((item) => item.toLowerCase() !== lower)
  recentSearches.value = next
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next))
  } catch {
    // Ignore
  }
}

function clearRecentSearches() {
  recentSearches.value = []
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {
    // Ignore
  }
}

function pickRecentSearch(term: string) {
  if (query.value.trim() === term.trim()) {
    applyMobileSearch()
  } else {
    query.value = term
  }
}

function setMobileGridCols(cols: 1 | 2 | 3 | 4) {
  mobileGridCols.value = cols
  PlatformService.storageSet(MOBILE_GRID_COLS_KEY, cols)
}

function isItemFavorited(item: EhGalleryCardItem): boolean {
  if (Object.prototype.hasOwnProperty.call(favOverrides, item.gid)) {
    return favOverrides[item.gid].isFavorited
  }
  return item.isFavorited
}

function getItemFavoriteTitle(item: EhGalleryCardItem): string {
  if (Object.prototype.hasOwnProperty.call(favOverrides, item.gid)) {
    return favOverrides[item.gid].title || i18n.value.favoritesBtn
  }
  return item.favoriteTitle || i18n.value.favoritesBtn
}

function getMatchedWatchedTags(item: EhGalleryCardItem): EhGalleryTag[] {
  const watchedSet = cachedWatchedSet.value
  const matched: EhGalleryTag[] = []
  const seen = new Set<string>()
  const pushUnique = (tag: EhGalleryTag) => {
    const key = tag.full.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    matched.push(tag)
  }
  if (item.watchedTags && item.watchedTags.length > 0) {
    item.watchedTags.forEach(pushUnique)
  }
  for (const tag of item.tags) {
    const fullLower = tag.full.toLowerCase()
    const labelLower = tag.label.toLowerCase()
    if (tag.isWatched || watchedSet.has(fullLower) || watchedSet.has(labelLower)) {
      pushUnique(tag)
    }
  }
  return matched
}

function getDesktopCardTags(item: EhGalleryCardItem): {
  visible: Array<{ tag: EhGalleryTag; watched: boolean }>
  extraCount: number
  extraTitle: string
} {
  const watchedList = getMatchedWatchedTags(item)
  const watchedKeys = new Set(watchedList.map((t) => t.full.toLowerCase()))
  const merged: Array<{ tag: EhGalleryTag; watched: boolean }> = []
  const seen = new Set<string>()

  for (const tag of watchedList) {
    const k = tag.full.toLowerCase()
    if (!seen.has(k)) {
      seen.add(k)
      merged.push({ tag, watched: true })
    }
  }
  for (const tag of item.tags) {
    const k = tag.full.toLowerCase()
    if (seen.has(k)) continue
    if (tag.namespace === 'language' && !watchedKeys.has(k)) continue
    seen.add(k)
    merged.push({ tag, watched: watchedKeys.has(k) })
  }

  const MAX_TAGS = 8
  const visible = merged.slice(0, MAX_TAGS)
  const rest = merged.slice(MAX_TAGS)
  return {
    visible,
    extraCount: rest.length,
    extraTitle: rest.map((entry) => entry.tag.full).join(', ')
  }
}

function syncResponsivePanes() {
  isMobileBrowse.value = isPhoneViewport()
  if (!userToggledSidebar.value) {
    showSidebar.value = window.innerWidth >= 860
  }
}

const headerRef = ref<InstanceType<typeof EhBrowseHeader> | null>(null)

type SortKey = 'none' | 'title' | 'category' | 'pages' | 'rating' | 'posted'
const sortKey = ref<SortKey>('none')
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

const ratingOptions = computed(() => [
  { val: '0', label: i18n.value.anyRating },
  { val: '2', label: '2+★' },
  { val: '3', label: '3+★' },
  { val: '4', label: '4+★' },
  { val: '5', label: '5★' }
])

const mobileSortOptions = computed<Array<{ key: SortKey; label: string }>>(() => [
  { key: 'none', label: i18n.value.sortDefault },
  { key: 'rating', label: i18n.value.colRating },
  { key: 'pages', label: i18n.value.colPages },
  { key: 'posted', label: i18n.value.colPublished },
  { key: 'title', label: i18n.value.colTitle }
])

const modalState = reactive({
  visible: false,
  title: '',
  url: ''
})

const internalNavLinks = computed(() => props.data.navLinks.filter((l) => !l.isExternal))
const externalNavLinks = computed(() => props.data.navLinks.filter((l) => l.isExternal))

const activeSectionLabel = computed(() => {
  const active = props.data.navLinks.find((l) => l.active)
  return active?.label || i18n.value.sectionsBtn
})

const compactSectionLabel = computed(() => {
  const label = activeSectionLabel.value
  if (/^front\s*page$/i.test(label)) {
    return 'Home'
  }
  return label
})

const enabledCategoryCount = computed(() => {
  return EH_CATEGORIES.filter((cat) => (fCats.value & cat.bit) === 0).length
})

const hasAnyActiveFilter = computed(() => {
  return Boolean(
    query.value ||
      fCats.value !== 0 ||
      fSto.value ||
      fSh.value ||
      Number(fSrdd.value) > 0 ||
      fSpf.value ||
      fSpt.value
  )
})

const mobileFilterSummary = computed(() => {
  const parts: string[] = []
  if (query.value) {
    parts.push(`"${query.value}"`)
  }
  if (enabledCategoryCount.value < 10) {
    parts.push(`${enabledCategoryCount.value}/10 ${i18n.value.categories}`)
  }
  if (Number(fSrdd.value) > 0) {
    parts.push(`★${fSrdd.value}+`)
  }
  if (fSpf.value || fSpt.value) {
    parts.push(`${fSpf.value || 1}–${fSpt.value || '∞'}p`)
  }
  if (fSto.value) {
    parts.push('Torrent')
  }
  if (fSh.value) {
    parts.push('Expunged')
  }
  return parts.join(' · ')
})

const effectivePrevUrl = computed(() => {
  if (props.data.cursorNav.prevUrl) {
    return props.data.cursorNav.prevUrl
  }
  const activeIdx = props.data.numericPages.findIndex((p) => p.active)
  if (activeIdx > 0) {
    return props.data.numericPages[activeIdx - 1]?.url || ''
  }
  return ''
})

const effectiveNextUrl = computed(() => {
  if (props.data.cursorNav.nextUrl) {
    return props.data.cursorNav.nextUrl
  }
  const activeIdx = props.data.numericPages.findIndex((p) => p.active)
  if (activeIdx >= 0 && activeIdx < props.data.numericPages.length - 1) {
    return props.data.numericPages[activeIdx + 1]?.url || ''
  }
  return ''
})

const mobilePageButtonLabel = computed(() => {
  const active = props.data.numericPages.find((p) => p.active)
  if (active) {
    return `Pg ${active.label}`
  }
  if (props.data.cursorNav.hasJumpSeek) {
    return i18n.value.jumpSeek
  }
  return `${props.data.items.length} ${i18n.value.itemsCount}`
})

const hasMobilePagerOptions = computed(() => {
  const c = props.data.cursorNav
  return Boolean(
    c.firstUrl ||
      c.prevUrl ||
      c.nextUrl ||
      c.lastUrl ||
      c.hasJumpSeek ||
      props.data.numericPages.length > 0
  )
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

function handleCardBodyClick(item: EhGalleryCardItem) {
  if (!props.data.isTestMode && item.url) {
    window.location.href = item.url
  }
}

function toggleSort(key: Exclude<SortKey, 'none'>) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = key === 'pages' || key === 'rating' || key === 'posted' ? 'desc' : 'asc'
  }
}

function selectMobileSort(key: SortKey) {
  if (key === 'none') {
    sortKey.value = 'none'
    return
  }
  toggleSort(key)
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

function clearAndResubmitFilters() {
  resetAllFilters()
  submitSearch()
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

function buildSeekOrJumpUrl(paramName: 'seek' | 'jump', value: string): string {
  const base =
    props.data.cursorNav.nextUrl ||
    props.data.cursorNav.prevUrl ||
    props.data.cursorNav.rangeBaseUrl ||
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

function applyMobileSearch() {
  showMobileFilterSheet.value = false
  submitSearch()
}

function submitSearch() {
  const trimmed = query.value.trim()
  if (trimmed) {
    saveRecentSearch(trimmed)
  }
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
  if (trimmed) {
    baseUrl.searchParams.set('f_search', trimmed)
  }

  const hasAdv =
    (isMobileBrowse.value || showAdvanced.value) &&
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

function openFavAction(item: EhGalleryCardItem) {
  if (isMobileBrowse.value) {
    favSheetState.gid = item.gid
    favSheetState.url = item.favPopupUrl
    favSheetState.initialFavorited = isItemFavorited(item)
    favSheetState.title = getItemFavoriteTitle(item)
    favSheetState.visible = true
    return
  }
  openModal(i18n.value.favoritesBtn, item.favPopupUrl)
}

function openFavFromPeek(item: EhGalleryCardItem) {
  peekItem.value = null
  openFavAction(item)
}

function handleFavSaved(payload: { isFavorited: boolean; folderLabel: string }) {
  if (favSheetState.gid) {
    favOverrides[favSheetState.gid] = {
      isFavorited: payload.isFavorited,
      title: payload.folderLabel
    }
  }
}

function openModal(title: string, url: string) {
  if (!url || props.data.isTestMode) {
    return
  }
  modalState.title = title
  modalState.url = url
  modalState.visible = true
}

function openModalFromPeek(title: string, url: string) {
  peekItem.value = null
  openModal(title, url)
}

function triggerOriginalUi() {
  showMobilePrefsSheet.value = false
  emit('close')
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
    handleToggleFilterBar()
  } else if (e.key === '[') {
    navigateTo(effectivePrevUrl.value)
  } else if (e.key === ']') {
    navigateTo(effectiveNextUrl.value)
  }
}

onMounted(() => {
  syncResponsivePanes()
  window.requestAnimationFrame(syncResponsivePanes)
  if (props.data.search.query.trim()) {
    saveRecentSearch(props.data.search.query)
  }
  if (showMatchedWatchedTagsSection.value && !props.data.isTestMode) {
    void syncWatchedTagsFromMyTagsIfNeeded().then((s) => {
      if (s.size > 0) {
        cachedWatchedSet.value = s
      }
    })
  }
  window.addEventListener('keydown', handleKeyboardShortcuts)
  window.addEventListener('resize', syncResponsivePanes)
  window.visualViewport?.addEventListener('resize', syncResponsivePanes)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyboardShortcuts)
  window.removeEventListener('resize', syncResponsivePanes)
  window.visualViewport?.removeEventListener('resize', syncResponsivePanes)
})
</script>

<style lang="scss">
@use './ehCategoryStyles.scss';
</style>

<style lang="scss" scoped>
.eh-list-app {
  @media (max-width: 767px) {
    padding-top: env(safe-area-inset-top, 0px);
  }
}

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

.cat-dot {
  width: 6px;
  height: 6px;
  border-radius: 1.5px;
  flex-shrink: 0;
  background: var(--mj-gray);

  &.ct2 { background: var(--mj-red); opacity: 0.78; }
  &.ct3 { background: var(--mj-orange); opacity: 0.8; }
  &.ct4 { background: var(--mj-yellow); opacity: 0.82; }
  &.ct5 { background: var(--mj-green); opacity: 0.78; }
  &.ct6 { background: var(--mj-blue); opacity: 0.78; }
  &.ct7 { background: var(--mj-purple); opacity: 0.78; }
  &.ct8 { background: var(--mj-pink); opacity: 0.78; }
  &.ct9 { background: var(--mj-gray); opacity: 0.9; }
  &.cta { background: var(--mj-brown); opacity: 0.88; }
}

.mob-fav-strip {
  width: 100%;
  height: 36px;
  padding: 0 8px;
  border-top: 1px solid var(--mj-separator);
  background: var(--mj-mat-titlebar);
  overflow-x: auto;
  scrollbar-width: none;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px;

  &::-webkit-scrollbar {
    display: none;
  }

  > .mob-fav-chip {
    flex-shrink: 0;
    height: 24px;
    padding: 0 8px;
    border-radius: 4px;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-fill);
    color: var(--mj-label);
    font-size: 11px;
    white-space: nowrap;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;

    &[aria-pressed="true"] {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);
      border-color: transparent;
      font-weight: 600;
    }

    > .folder-num {
      font-family: var(--mj-font-mono);
      font-size: 10px;
      opacity: 0.8;
    }
  }
}

.mob-active-filter-bar {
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

  > .mob-filter-summary-btn {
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

  > .mob-filter-clear-btn {
    height: 24px;
    padding: 0 8px;
    font-size: 11px;
    flex-shrink: 0;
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
    padding: 4px 10px;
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
      font: 600 12px/1.3 var(--mj-font);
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
    height: 36px;
    background: var(--mj-row-bg);
    cursor: pointer;

    &:nth-child(even) {
      background: var(--mj-row-alt-bg);
    }

    &:hover {
      background: var(--mj-fill);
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
    width: 24px;
    height: 34px;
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
    max-width: 340px;
    overflow: hidden;

    @media (max-width: 1120px) {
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

  &.mob-row-btn {
    min-width: 30px;
    height: 30px;
    font-size: 14px;
    border-radius: 5px;
  }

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
    padding: 6px 8px;
    border-bottom: 0.5px solid var(--mj-separator);
    background: var(--mj-row-bg);
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;

    &:nth-child(even) {
      background: var(--mj-row-alt-bg);
    }

    &:active {
      background: var(--mj-fill);
    }

    > .row-cover-link {
      width: 42px;
      height: 58px;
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
      gap: 4px;
    }
  }
}

/* View 2: Rich Desktop Cards + High-Density Mobile Contact-Sheet Grid */
.gallery-grid {
  width: 100%;
  padding: 6px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  @media (min-width: 768px) {
    padding: 12px;
    gap: 10px;
    align-items: stretch;
  }

  > .gallery-card {
    width: calc((100% - 8px) / 2);
    background: var(--mj-row-bg);
    border: 0.5px solid var(--mj-separator);
    border-radius: 4px;
    overflow: hidden;
    cursor: pointer;
    display: flex;
    flex-direction: column;

    @media (min-width: 768px) {
      width: calc((100% - 20px) / 3);
      border-radius: 5px;
      transition: border-color 120ms ease;

      &:hover {
        border-color: var(--mj-accent);
      }
    }

    @media (min-width: 1040px) {
      width: calc((100% - 30px) / 4);
    }

    @media (min-width: 1400px) {
      width: calc((100% - 40px) / 5);
    }

    > .card-cover-frame {
      position: relative;
      width: 100%;
      aspect-ratio: 5 / 7;
      background: var(--mj-under-page-bg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;

      > .card-cover-link {
        width: 100%;
        height: 100%;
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

      > .card-rank-badge {
        position: absolute;
        top: 6px;
        left: 6px;
        padding: 2px 6px;
        border-radius: 4px;
        background: rgba(20, 20, 22, 0.78);
        border: 0.5px solid rgba(255, 255, 255, 0.22);
        color: #ffffff;
        font: 700 10.5px/1.2 var(--mj-font-mono);
      }

      > .card-peek-btn {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 26px;
        height: 24px;
        border: 0.5px solid rgba(255, 255, 255, 0.22);
        border-radius: 4px;
        background: rgba(30, 30, 30, 0.72);
        color: rgba(255, 255, 255, 0.92);
        font-size: 13px;
        font-weight: 700;
        line-height: 1;
        padding: 0;
        cursor: pointer;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
      }
    }

    > .card-body {
      padding: 5px 6px;
      display: flex;
      flex-direction: column;
      gap: 3px;

      &.desk-card-body {
        flex: 1 1 auto;
        padding: 8px 9px;
        gap: 6px;

        > .desk-card-meta-top {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 5px;
          min-width: 0;

          > .desk-lang-pill {
            padding: 1px 5px;
            border-radius: 3px;
            border: 0.5px solid var(--mj-separator);
            background: var(--mj-fill);
            color: var(--mj-label-2);
            font: 600 10px/1.3 var(--mj-font);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          > .desk-pages-rating {
            margin-left: auto;
            flex-shrink: 0;
            display: inline-flex;
            flex-direction: row;
            align-items: center;
            gap: 6px;
            font: 600 11px/1.2 var(--mj-font-mono);
            color: var(--mj-label-2);
          }
        }

        > .desk-card-title {
          font: 600 12.5px/1.32 var(--mj-font);
          color: var(--mj-label);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        > .desk-card-tags {
          display: flex;
          flex-direction: row;
          flex-wrap: wrap;
          align-items: center;
          gap: 3.5px;

          > .mj-tag-chip {
            max-width: 100%;

            > .tag-chip-text {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            &.is-watched-chip {
              color: var(--mj-tag-prominent);
              border-color: var(--mj-control-border);
              opacity: 1;
              font-weight: 500;
            }
          }

          > .desk-tag-more {
            padding: 0 5px;
            border-radius: 3px;
            background: var(--mj-fill);
            color: var(--mj-label-2);
            font: 600 10px/1.45 var(--mj-font-mono);
            cursor: default;
          }
        }

        > .desk-card-footer {
          margin-top: auto;
          padding-top: 6px;
          border-top: 0.5px solid var(--mj-separator);
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 6px;

          > .desk-footer-meta {
            flex: 1 1 auto;
            min-width: 0;
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 6px;
            font-size: 10.5px;
            color: var(--mj-label-2);

            > .desk-date {
              flex-shrink: 0;
              font-family: var(--mj-font-mono);
            }

            > .desk-uploader {
              min-width: 0;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              color: var(--mj-label-2);

              &:hover {
                color: var(--mj-label);
                text-decoration: underline;
              }
            }
          }

          > .desk-footer-acts {
            flex-shrink: 0;
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 4px;
          }
        }
      }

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

  @media (max-width: 767px) {
    gap: 8px;

    &.mob-grid-cols-1 > .gallery-card {
      width: 100%;
    }

    &.mob-grid-cols-2 > .gallery-card {
      width: calc((100% - 8px) / 2);
    }

    &.mob-grid-cols-3 > .gallery-card {
      width: calc((100% - 16px) / 3);
    }

    &.mob-grid-cols-4 > .gallery-card {
      width: calc((100% - 24px) / 4);
    }
  }
}

.mj-star {
  color: var(--mj-star-yellow);
}

.tag-accent-dot {
  width: 5.5px;
  height: 5.5px;
  border-radius: 50%;
  background: var(--mj-tag-accent-dot);
  flex-shrink: 0;
}

.matched-watched-tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 5px;
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--mj-tag-prominent);

  &.table-matched-tags {
    max-width: 240px;
    overflow: hidden;
    flex-wrap: nowrap;
  }

  > .matched-tag-text {
    max-width: 100%;
    padding: 1px 5px;
    border-radius: 3px;
    background: var(--mj-fill);
    color: var(--mj-tag-prominent);
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;

    > .tag-label-span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &:hover {
      background: var(--mj-fill-strong);
    }
  }
}

.eh-list-app[data-section="watched"],
.eh-list-app[data-section="popular"],
.eh-list-app[data-section="favorites"] {
  .mj-tag-chip {
    color: var(--mj-tag-prominent);
    border-color: var(--mj-control-border);
    opacity: 1;
  }

  .mob-peek-tag {
    color: var(--mj-tag-prominent);
    opacity: 1;
  }
}

.mj-tag-chip {
  padding: 0 5px;
  border-radius: 3px;
  border: 0.5px solid var(--mj-separator);
  background: var(--mj-fill);
  color: var(--mj-label-2);
  font-size: 10px;
  line-height: 1.45;
  white-space: nowrap;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 3.5px;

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

/* Mobile Sticky Bottom Chrome (Favorites Strip + Dock) */
.mob-bottom-chrome {
  position: sticky;
  bottom: 0;
  z-index: 42;
  width: 100%;
  display: flex;
  flex-direction: column;
}

/* Mobile Thumb-Zone Sticky Bottom Dock */
.mob-bottom-dock {
  width: 100%;
  padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 5px;

  > .dock-search-bar {
    flex: 1 1 auto;
    min-width: 0;
    height: 36px;
    padding: 0 8px;
    border-radius: 6px;
    border: 0.5px solid var(--mj-field-border);
    background: var(--mj-field-bg);
    color: var(--mj-label);
    font: 400 13px/1 var(--mj-font);
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 5px;

    > .dock-search-glass {
      flex-shrink: 0;
      color: var(--mj-label-2);
    }

    > .dock-search-text {
      flex: 1;
      min-width: 0;
      text-align: left;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      &.placeholder {
        color: var(--mj-placeholder);
      }
    }

    > .dock-filter-badge {
      flex-shrink: 0;
      padding: 1px 4px;
      border-radius: 3px;
      border: 0.5px solid var(--mj-separator);
      background: var(--mj-fill);
      color: var(--mj-label-2);
      font: 600 10px/1.2 var(--mj-font-mono);
    }

    > .dock-filter-dot {
      flex-shrink: 0;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--mj-accent);
    }
  }

  > .dock-btn {
    height: 36px;
    padding: 0 8px;
    flex-shrink: 0;

    &.dock-sections {
      max-width: 84px;
      font-size: 12px;

      > .dock-btn-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    &.dock-prefs {
      width: 36px;
      padding: 0;
      font-size: 16px;
    }
  }

  > .dock-nav-seg {
    height: 36px;
    flex-shrink: 0;

    > .nav-seg-cell {
      width: 31px;
      height: 100%;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--mj-label);
      font: 600 15px/1 var(--mj-font);
      cursor: pointer;
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;

      &.jump-icon-btn {
        width: 34px;
      }

      & + .nav-seg-cell {
        border-inline-start: 1px solid var(--mj-separator);
      }

      &.disabled,
      &:disabled {
        opacity: 0.35;
        pointer-events: none;
      }
    }
  }

  &.hand-left {
    > .dock-nav-seg {
      order: -1;
    }
  }
}

.mob-filter-footer-stack {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;

  > .mob-recent-searches {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 5px;

    > .recent-head {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      > .recent-title {
        font: 700 10.5px/1.2 var(--mj-font);
        color: var(--mj-label-2);
        text-transform: uppercase;
        letter-spacing: 0.02em;
      }

      > .recent-clear-btn {
        border: 0;
        padding: 0;
        background: transparent;
        color: var(--mj-label-2);
        font: 500 11px/1.2 var(--mj-font);
        cursor: pointer;

        &:hover {
          color: var(--mj-label);
        }
      }
    }

    > .mob-recent-chips {
      width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
      display: flex;
      flex-direction: row;
      flex-wrap: nowrap;
      align-items: center;
      gap: 5px;

      &::-webkit-scrollbar {
        display: none;
      }

      > .recent-chip {
        flex-shrink: 0;
        height: 24px;
        border-radius: 4px;
        border: 0.5px solid var(--mj-separator);
        background: var(--mj-fill);
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        overflow: hidden;

        > .recent-chip-btn {
          height: 100%;
          max-width: 160px;
          padding: 0 7px;
          border: 0;
          background: transparent;
          color: var(--mj-label);
          font: 500 11px/1 var(--mj-font);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          cursor: pointer;
        }

        > .recent-chip-del {
          height: 100%;
          width: 20px;
          padding: 0;
          border: 0;
          border-left: 0.5px solid var(--mj-separator);
          background: transparent;
          color: var(--mj-label-2);
          font-size: 12px;
          line-height: 1;
          cursor: pointer;
          display: inline-flex;
          flex-direction: row;
          align-items: center;
          justify-content: center;
        }
      }
    }
  }

  > .mob-bottom-search-box {
    position: relative;
    width: 100%;
    display: flex;
    flex-direction: row;
    align-items: center;

    > .search-glass {
      position: absolute;
      left: 10px;
      color: var(--mj-label-2);
      pointer-events: none;
    }

    > .mob-bottom-search-input {
      width: 100%;
      height: 38px;
      border-radius: 6px;
      padding: 0 30px 0 30px;
      font-size: 16px;
      -webkit-appearance: none;
    }

    > .search-clear {
      position: absolute;
      right: 7px;
      width: 22px;
      height: 22px;
      border: 0;
      border-radius: 50%;
      background: var(--mj-label-3);
      color: var(--mj-window-bg);
      font-size: 13px;
      line-height: 1;
      padding: 0;
      cursor: pointer;
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
    }
  }

  > .mob-bottom-search-btns {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }
}

/* Mobile Sheets Content */
.mob-sheet-section {
  display: flex;
  flex-direction: column;
  gap: 8px;

  > .mob-section-top {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    > .mob-sec-mini-actions {
      display: flex;
      flex-direction: row;
      gap: 6px;
    }
  }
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

.mob-cat-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  > .mob-cat-btn {
    width: calc((100% - 6px) / 2);
    height: 36px;
    padding: 0 10px;
    border-radius: 5px;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-row-alt-bg);
    color: var(--mj-label-2);
    font: 500 12.5px/1 var(--mj-font);
    cursor: pointer;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 7px;

    &[aria-pressed="true"] {
      background: var(--mj-fill-strong);
      border-color: var(--mj-control-border);
      color: var(--mj-label);
      font-weight: 600;
    }

    > .cat-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.mob-rating-seg,
.mob-full-seg {
  width: 100%;
  height: 34px;

  > button {
    flex: 1;
    font-size: 12px;
  }
}

.mob-range-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;

  > .mob-sheet-input {
    flex: 1;
    min-width: 0;
  }

  > .range-dash {
    color: var(--mj-label-2);
  }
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
    gap: 10px;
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

.mob-footer-btn {
  height: 38px;
  padding: 0 12px;
  font-size: 13px;
}

.mob-footer-primary {
  flex: 1;
  height: 38px;
  font-size: 13px;
  font-weight: 600;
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

.mob-pager-endpoints {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  > .mob-page-btn {
    flex: 1 0 22%;
    height: 36px;
  }
}

.mob-jump-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  > .mob-jump-chip {
    width: calc((100% - 18px) / 4);
    height: 36px;
  }
}

.mob-seek-date-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;

  > .mob-sheet-input {
    flex: 1;
    min-width: 0;
  }

  > .mob-seek-apply {
    height: 36px;
    padding: 0 14px;
    flex-shrink: 0;
  }
}

.mob-num-pages {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  > .mob-num-btn {
    min-width: 40px;
    height: 34px;
    flex: 1 0 auto;

    &.disabled {
      opacity: 0.4;
      pointer-events: none;
    }
  }
}

.mob-peek-hero {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 10px;

  > .peek-cover-box {
    width: 82px;
    flex-shrink: 0;
    aspect-ratio: 5 / 7;
    border-radius: 3px;
    overflow: hidden;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-under-page-bg);
    display: flex;
    flex-direction: column;

    > .peek-cover-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  }

  > .peek-info-col {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;

    > .peek-badge-line {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: var(--mj-label-2);

      > .mono-meta {
        font-family: var(--mj-font-mono);
      }
    }

    > .peek-title {
      font: 700 13.5px/1.3 var(--mj-font);
      color: var(--mj-label);
      overflow-wrap: anywhere;
    }

    > .peek-submeta {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 4px 8px;
      font-size: 11.5px;
      color: var(--mj-label-2);

      > .peek-uploader {
        text-decoration: underline;
      }
    }
  }
}

.mob-peek-tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 5px;

  > .mob-peek-tag {
    padding: 4px 8px;
    border-radius: 4px;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-fill);
    color: var(--mj-label);
    font-size: 11.5px;
    line-height: 1.25;

    &.gtl {
      border-style: dashed;
      opacity: 0.88;
    }

    &.gtw {
      border-style: dotted;
      opacity: 0.72;
    }
  }
}

.mob-sort-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  > .mob-sort-btn {
    flex: 1 0 30%;
    height: 36px;
    gap: 4px;

    &.active {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);
      border-color: transparent;
      font-weight: 600;
    }

    > .sort-dir {
      font-size: 10px;
    }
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

.mob-original-btn {
  width: 100%;
  height: 38px;
  font-size: 13px;
  font-weight: 500;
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
