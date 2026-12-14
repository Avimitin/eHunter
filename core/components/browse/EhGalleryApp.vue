<template>
  <div
    :class="['mj-root', 'eh-browse-root', 'eh-gallery-app', { 'is-inactive': !mojaveState.isWindowActive }]"
    :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
    :data-accent="mojaveState.accent"
    :data-hand="mojaveState.handedness"
  >
    <EhMojaveMenuBar
      mode="gallery"
      :show-inspector="showInspector"
      :can-back="true"
      :has-start-read="Boolean(data.firstReadUrl)"
      :has-fav="Boolean(data.favPopupUrl)"
      :has-torrents="Boolean(data.torrentPopupUrl)"
      :has-archive="Boolean(data.archivePopupUrl)"
      @close-original="$emit('close')"
      @toggle-inspector="showInspector = !showInspector"
      @go-back="handleBack"
      @start-reading="openFirstPage"
      @open-favorites="openModal(i18n.favoritesBtn, data.favPopupUrl)"
      @open-torrents="openModal(i18n.torrentsBtn, data.torrentPopupUrl)"
      @open-archive="openModal(i18n.archiveBtn, data.archivePopupUrl)"
    />

    <EhBrowseHeader
      mode="gallery"
      :title-text="data.title"
      :show-back="true"
      :show-inspector="showInspector"
      @close="$emit('close')"
      @toggle-inspector="showInspector = !showInspector"
      @open-mobile-prefs="showMobilePrefsSheet = true"
    />

    <!-- Desktop 2-Pane Split Workspace (>= 860px) -->
    <div v-if="!isMobileGallery" class="gallery-workspace">
      <aside v-if="showInspector" class="gallery-inspector">
        <div class="hero-summary-row">
          <a :href="data.firstReadUrl || data.url" class="hero-cover-link">
            <img v-if="data.coverUrl" :src="data.coverUrl" :alt="data.title" class="hero-cover-img" />
            <div v-else class="hero-cover-placeholder">No Cover</div>
          </a>

          <div class="hero-titles-col">
            <div class="badge-line">
              <a
                v-if="data.categoryUrl"
                :href="data.categoryUrl"
                :class="['eh-cat-badge', data.categoryClass]"
              >
                {{ data.category }}
              </a>
              <span v-else :class="['eh-cat-badge', data.categoryClass]">{{ data.category }}</span>
              <span v-if="data.lengthText" class="meta-badge">{{ data.lengthText }}</span>
              <span v-if="data.fileSize" class="meta-badge">{{ data.fileSize }}</span>
            </div>

            <h1 class="gallery-title">{{ data.title }}</h1>
            <div v-if="data.subtitle" class="gallery-subtitle">{{ data.subtitle }}</div>

            <div class="rating-strip">
              <span class="rating-score"><span class="mj-star">★</span> {{ displayRating }} ({{ data.ratingCount }})</span>
              <div v-if="data.canRate" class="rate-seg mj-seg">
                <button
                  v-for="star in [1, 2, 3, 4, 5]"
                  :key="star"
                  type="button"
                  :title="`Rate ${star} stars`"
                  @click="rateGallery(star)"
                >
                  {{ star }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="cta-row">
          <a
            v-if="data.firstReadUrl"
            :href="data.firstReadUrl"
            class="mj-btn mj-btn--default start-read-btn"
            data-eh-start-reading="1"
          >
            {{ i18n.startReading }}
          </a>

          <button
            v-if="data.favPopupUrl"
            type="button"
            class="mj-btn"
            data-eh-fav-btn="1"
            @click="openModal(i18n.favoritesBtn, data.favPopupUrl)"
          >
            {{ effectiveFavorited ? '♥ ' + effectiveFavoriteLabel : i18n.favoritesBtn + '…' }}
          </button>

          <button
            v-if="data.torrentPopupUrl"
            type="button"
            class="mj-btn"
            @click="openModal(i18n.torrentsBtn, data.torrentPopupUrl)"
          >
            {{ data.torrentLabel }}…
          </button>

          <button
            v-if="data.archivePopupUrl"
            type="button"
            class="mj-btn"
            data-eh-archive-btn="1"
            @click="openModal(i18n.archiveBtn, data.archivePopupUrl)"
          >
            {{ i18n.archiveBtn }}…
          </button>
        </div>

        <dl class="inspector-meta-list">
          <div v-if="data.uploader" class="meta-kv">
            <dt>{{ i18n.colUploader }}:</dt>
            <dd>
              <a v-if="data.uploaderUrl" :href="data.uploaderUrl" class="meta-link">{{ data.uploader }}</a>
              <span v-else>{{ data.uploader }}</span>
            </dd>
          </div>
          <div v-for="row in data.metaRows" :key="row.label" class="meta-kv">
            <dt>{{ row.label }}:</dt>
            <dd>
              <a v-if="row.href" :href="row.href" class="meta-link">{{ row.value }}</a>
              <span v-else>{{ row.value }}</span>
            </dd>
          </div>
        </dl>

        <fieldset v-if="data.tagGroups.length > 0" class="mj-box tags-box">
          <legend>{{ i18n.tagsTitle }} ({{ totalTagCount }})</legend>
          <div class="tags-header-actions" v-if="totalTagCount > 14">
            <button
              type="button"
              class="mj-btn"
              @click="tagsExpanded = !tagsExpanded"
            >
              {{ tagsExpanded ? i18n.collapseTags : i18n.showAllTags }}
            </button>
          </div>

          <div class="tag-groups">
            <div v-for="group in visibleTagGroups" :key="group.namespace" class="tag-group-row">
              <span class="tag-namespace">{{ group.namespace }}:</span>
              <div class="tag-pills">
                <a
                  v-for="tag in group.tags"
                  :key="tag.full"
                  :href="tag.url"
                  :class="['tag-pill', tag.weightClass]"
                  :title="tag.full"
                >
                  {{ tag.label }}
                </a>
              </div>
            </div>
          </div>
        </fieldset>
      </aside>

      <main class="gallery-content-well">
        <section v-if="data.thumbs.length > 0" class="previews-section">
          <div class="section-bar">
            <h2 class="section-title">{{ i18n.previewPages }}</h2>
            <span v-if="data.showingText" class="section-sub">{{ data.showingText }}</span>
          </div>

          <div class="preview-grid">
            <a
              v-for="thumb in data.thumbs"
              :key="thumb.readerUrl"
              :href="thumb.readerUrl"
              :title="thumb.title || `Page ${thumb.pageNumber}`"
              class="preview-tile"
            >
              <div class="preview-thumb-stage" :style="getThumbAspectStyle(thumb)">
                <div class="preview-thumb-inner">
                  <ThumbView :thumb-info="thumb.thumbInfo" :fallback-text="String(thumb.pageNumber)" />
                </div>
              </div>
              <div class="preview-caption">{{ thumb.pageNumber }}</div>
            </a>
          </div>

          <EhPaginationBar
            v-if="data.thumbPages.length > 1"
            :numeric-pages="data.thumbPages"
            :summary-text="data.showingText"
          />
        </section>

        <section class="comments-section">
          <div class="section-bar">
            <h2 class="section-title">{{ i18n.commentsTitle }} ({{ data.comments.length }})</h2>
          </div>

          <div v-if="data.comments.length === 0" class="comments-empty">
            {{ i18n.noComments }}
          </div>

          <div v-else class="comments-list">
            <article v-for="comment in data.comments" :key="comment.id" class="comment-item">
              <div class="comment-meta">
                <div class="comment-author-wrap">
                  <a v-if="comment.authorUrl" :href="comment.authorUrl" class="comment-author">
                    {{ comment.author }}
                  </a>
                  <span v-else class="comment-author">{{ comment.author }}</span>
                  <span v-if="comment.isUploader" class="uploader-badge">{{ i18n.uploaderComment }}</span>
                </div>
                <div class="comment-right-meta">
                  <span v-if="comment.scoreText" class="comment-score">{{ comment.scoreText }}</span>
                  <span v-if="comment.postedText" class="comment-date">{{ comment.postedText }}</span>
                </div>
              </div>
              <div class="comment-body" v-html="comment.bodyHtml"></div>
            </article>
          </div>
        </section>
      </main>
    </div>

    <!-- Phone Tabbed Workspace (< 860px) -->
    <template v-else>
      <div class="mob-gallery-body">
        <!-- Compact Hero Summary Card -->
        <section class="mob-gallery-hero">
          <div class="hero-top-split">
            <a :href="data.firstReadUrl || data.url" class="mob-hero-cover">
              <img v-if="data.coverUrl" :src="data.coverUrl" :alt="data.title" class="mob-hero-img" />
              <div v-else class="mob-hero-empty">No Cover</div>
            </a>

            <div class="mob-hero-info">
              <div class="badge-line">
                <a
                  v-if="data.categoryUrl"
                  :href="data.categoryUrl"
                  :class="['eh-cat-badge', data.categoryClass]"
                >
                  {{ data.category }}
                </a>
                <span v-else :class="['eh-cat-badge', data.categoryClass]">{{ data.category }}</span>
                <span v-if="data.lengthText" class="meta-badge">{{ data.lengthText }}</span>
                <span v-if="data.fileSize" class="meta-badge">{{ data.fileSize }}</span>
                <span v-if="languageMetaValue" class="meta-badge">{{ languageMetaValue }}</span>
              </div>

              <h1 class="mob-gallery-title">{{ data.title }}</h1>
              <div v-if="data.subtitle" class="mob-gallery-subtitle">{{ data.subtitle }}</div>

              <div class="mob-uploader-line">
                <a v-if="data.uploader && data.uploaderUrl" :href="data.uploaderUrl" class="meta-link">
                  {{ data.uploader }}
                </a>
                <span v-else-if="data.uploader">{{ data.uploader }}</span>
                <span v-if="postedMetaValue" class="mono-meta">{{ postedMetaValue }}</span>
              </div>

              <div class="mob-rating-row">
                <span class="rating-score"><span class="mj-star">★</span> {{ displayRating }} ({{ data.ratingCount }})</span>
                <button
                  v-if="data.canRate"
                  type="button"
                  class="mj-tb-btn rate-toggle-btn"
                  :aria-expanded="showMobileRateBar"
                  @click="showMobileRateBar = !showMobileRateBar"
                >
                  {{ i18n.rateBtn }} <span class="mj-star">★</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Expandable 36px-Tall 5-Star Touch Rating Bar -->
          <div v-if="data.canRate && showMobileRateBar" class="mj-seg mob-rate-seg">
            <button
              v-for="star in [1, 2, 3, 4, 5]"
              :key="star"
              type="button"
              @click="rateGalleryMobile(star)"
            >
              {{ star }}<span class="mj-star">★</span>
            </button>
          </div>

          <!-- Key Tags Strip -->
          <div v-if="keyMobileTags.length > 0" class="mob-key-tags">
            <a
              v-for="tag in keyMobileTags"
              :key="tag.full"
              :href="tag.url"
              :class="['mob-key-tag', tag.weightClass]"
            >
              {{ tag.label }}
            </a>
            <button
              v-if="totalTagCount > 8"
              type="button"
              class="mob-key-tag tag-more-chip"
              @click="showMobileTagsSheet = true"
            >
              +{{ totalTagCount - 8 }} {{ i18n.allTagsChip }} ›
            </button>
          </div>
        </section>

        <!-- Page Previews Directly on Mobile Scroll Area -->
        <section class="previews-section mob-tab-panel">
          <div class="section-bar">
            <h2 class="section-title">{{ i18n.previewPages }}</h2>
            <span class="section-sub">{{ data.showingText || `${data.thumbs.length}` }}</span>
          </div>

          <div :class="['preview-grid', `mob-cols-${mobilePreviewCols}`]">
            <a
              v-for="thumb in data.thumbs"
              :key="thumb.readerUrl"
              :href="thumb.readerUrl"
              :title="thumb.title || `Page ${thumb.pageNumber}`"
              class="preview-tile"
            >
              <div class="preview-thumb-stage" :style="getThumbAspectStyle(thumb)">
                <div class="preview-thumb-inner">
                  <ThumbView :thumb-info="thumb.thumbInfo" :fallback-text="String(thumb.pageNumber)" />
                </div>
              </div>
              <div class="preview-caption">{{ thumb.pageNumber }}</div>
            </a>
          </div>

          <EhPaginationBar
            v-if="data.thumbPages.length > 1"
            :numeric-pages="data.thumbPages"
            :summary-text="data.showingText"
          />
        </section>
      </div>

      <!-- Sticky Bottom Thumb-Zone Action Bar (Left: Back leftest | Right: Back rightest) -->
      <nav
        :class="['mob-gallery-dock', 'mj-mat', 'mj-mat--titlebar', `hand-${mojaveState.handedness}`]"
        aria-label="Gallery actions"
      >
        <button
          type="button"
          class="mj-tb-btn mob-dock-icon"
          data-eh-mobile-back="1"
          :aria-label="i18n.backToList"
          :title="i18n.backToList"
          @click="handleBack"
        >
          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
            <path fill="currentColor" d="M10.5 13L5.5 8l5-5 1.06 1.06L7.62 8l3.94 3.94z" />
          </svg>
        </button>

        <button
          v-if="data.favPopupUrl || data.isTestMode"
          type="button"
          :class="['mj-tb-btn', 'mob-dock-icon', { favorited: effectiveFavorited }]"
          data-eh-fav-btn="1"
          :aria-label="i18n.favoritesBtn"
          :title="effectiveFavorited ? effectiveFavoriteLabel : i18n.favoritesBtn"
          @click="openMobileFavSheet"
        >
          {{ effectiveFavorited ? '♥' : '♡' }}
        </button>

        <button
          type="button"
          class="mj-tb-btn mob-dock-tagged"
          data-eh-mobile-tags="1"
          :aria-label="i18n.tabInfoTags"
          :title="i18n.tabInfoTags"
          @click="showMobileTagsSheet = true"
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path fill="currentColor" d="M2 2.5A1.5 1.5 0 013.5 1h4.172a1.5 1.5 0 011.06.44l5.329 5.328a1.5 1.5 0 010 2.122l-4.171 4.171a1.5 1.5 0 01-2.122 0L2.44 7.732A1.5 1.5 0 012 6.672V2.5zm3 1.5a1 1 0 100 2 1 1 0 000-2z" />
          </svg>
          <span class="dock-mini-count">{{ totalTagCount }}</span>
        </button>

        <button
          type="button"
          class="mj-tb-btn mob-dock-tagged"
          data-eh-mobile-comments="1"
          :aria-label="i18n.tabComments"
          :title="i18n.tabComments"
          @click="showMobileCommentsSheet = true"
        >
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path fill="currentColor" d="M2.5 2A1.5 1.5 0 001 3.5v7A1.5 1.5 0 002.5 12H5v2.25a.25.25 0 00.427.177L7.854 12H13.5a1.5 1.5 0 001.5-1.5v-7A1.5 1.5 0 0013.5 2h-11z" />
          </svg>
          <span class="dock-mini-count">{{ data.comments.length }}</span>
        </button>

        <a
          v-if="data.firstReadUrl"
          :href="data.firstReadUrl"
          class="mj-btn mj-btn--default mob-dock-read"
          data-eh-start-reading="1"
        >
          {{ i18n.startReading }}
        </a>

        <button
          type="button"
          class="mj-tb-btn mob-dock-icon"
          data-eh-mobile-prefs="1"
          :aria-label="i18n.prefsAndMenu"
          @click="showMobilePrefsSheet = true"
        >
          ⋯
        </button>
      </nav>
    </template>

    <!-- Mobile Tags & Info Sheet -->
    <EhMobileSheet
      :visible="showMobileTagsSheet"
      :title="`${i18n.tabInfoTags} (${totalTagCount})`"
      @close="showMobileTagsSheet = false"
    >
      <div class="mob-info-tab sheet-flush">
        <div v-if="data.tagGroups.length > 0" class="mob-all-tags">
          <div v-for="group in data.tagGroups" :key="group.namespace" class="mob-tag-group">
            <div class="mob-tag-ns">{{ group.namespace }}</div>
            <div class="mob-tag-pills">
              <a
                v-for="tag in group.tags"
                :key="tag.full"
                :href="tag.url"
                :class="['mob-tag-pill', tag.weightClass]"
              >
                {{ tag.label }}
              </a>
            </div>
          </div>
        </div>

        <dl class="mob-kv-list">
          <div v-if="data.uploader" class="mob-kv-row">
            <dt>{{ i18n.colUploader }}</dt>
            <dd>
              <a v-if="data.uploaderUrl" :href="data.uploaderUrl" class="meta-link">{{ data.uploader }}</a>
              <span v-else>{{ data.uploader }}</span>
            </dd>
          </div>
          <div v-for="row in data.metaRows" :key="row.label" class="mob-kv-row">
            <dt>{{ row.label }}</dt>
            <dd>
              <a v-if="row.href" :href="row.href" class="meta-link">{{ row.value }}</a>
              <span v-else>{{ row.value }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </EhMobileSheet>

    <!-- Mobile Comments Sheet -->
    <EhMobileSheet
      :visible="showMobileCommentsSheet"
      :title="`${i18n.tabComments} (${data.comments.length})`"
      @close="showMobileCommentsSheet = false"
    >
      <div class="comments-section sheet-comments">
        <div v-if="data.comments.length === 0" class="comments-empty">
          {{ i18n.noComments }}
        </div>

        <div v-else class="comments-list">
          <article v-for="comment in data.comments" :key="comment.id" class="comment-item">
            <div class="comment-meta">
              <div class="comment-author-wrap">
                <a v-if="comment.authorUrl" :href="comment.authorUrl" class="comment-author">
                  {{ comment.author }}
                </a>
                <span v-else class="comment-author">{{ comment.author }}</span>
                <span v-if="comment.isUploader" class="uploader-badge">{{ i18n.uploaderComment }}</span>
              </div>
              <div class="comment-right-meta">
                <span v-if="comment.scoreText" class="comment-score">{{ comment.scoreText }}</span>
                <span v-if="comment.postedText" class="comment-date">{{ comment.postedText }}</span>
              </div>
            </div>
            <div class="comment-body" v-html="comment.bodyHtml"></div>
          </article>
        </div>
      </div>
    </EhMobileSheet>

    <!-- Mobile Actions, Preview Columns, Preferences & Original UI Sheet -->
    <EhMobileSheet
      :visible="showMobilePrefsSheet"
      :title="i18n.prefsAndMenu"
      @close="showMobilePrefsSheet = false"
    >
      <div class="mob-sheet-section">
        <span class="mob-sec-heading">{{ i18n.previewColumns }}</span>
        <div role="radiogroup" :aria-label="i18n.previewColumns" class="mj-seg mob-full-seg">
          <button
            v-for="cols in previewColumnOptions"
            :key="cols"
            type="button"
            role="radio"
            :data-eh-preview-cols="cols"
            :aria-checked="mobilePreviewCols === cols"
            @click="setMobilePreviewCols(cols)"
          >
            {{ cols }}×
          </button>
        </div>
      </div>

      <div v-if="data.torrentPopupUrl || data.archivePopupUrl || data.favPopupUrl || data.isTestMode" class="mob-sheet-section">
        <span class="mob-sec-heading">Actions</span>
        <div class="mob-gallery-actions-row">
          <button
            v-if="data.torrentPopupUrl"
            type="button"
            class="mj-btn mob-sheet-action-btn"
            data-eh-torrent-btn="1"
            @click="openModalFromPrefs(i18n.torrentsBtn, data.torrentPopupUrl)"
          >
            {{ data.torrentLabel }}
          </button>
          <button
            v-if="data.archivePopupUrl"
            type="button"
            class="mj-btn mob-sheet-action-btn"
            data-eh-archive-btn="1"
            @click="openModalFromPrefs(i18n.archiveBtn, data.archivePopupUrl)"
          >
            {{ i18n.archiveBtn }}
          </button>
          <button
            v-if="data.favPopupUrl || data.isTestMode"
            type="button"
            class="mj-btn mob-sheet-action-btn"
            @click="openFavFromPrefs"
          >
            {{ effectiveFavorited ? '♥ ' + effectiveFavoriteLabel : '♡ ' + i18n.favoritesBtn }}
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
      :visible="favSheetVisible"
      :url="data.favPopupUrl"
      :is-test-mode="data.isTestMode"
      :initial-favorited="effectiveFavorited"
      :initial-title="effectiveFavoriteLabel"
      @close="favSheetVisible = false"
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
import type { EhGalleryDetailData, EhGalleryTag, EhGalleryTagGroup } from '../../model/ehBrowse'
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
import PlatformService from '../../../src/platform/base/service/PlatformService.js'
import ThumbView from '../ThumbView.vue'
import EhMojaveMenuBar from './EhMojaveMenuBar.vue'
import EhBrowseHeader from './EhBrowseHeader.vue'
import EhPaginationBar from './EhPaginationBar.vue'
import EhActionModal from './EhActionModal.vue'
import EhMobileSheet from './EhMobileSheet.vue'
import EhFavSheet from './EhFavSheet.vue'

const MOBILE_PREVIEW_COLS_KEY = 'ehunter:browse:mobilePreviewCols'

const props = defineProps<{
  data: EhGalleryDetailData
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

initMojaveTheme()

function normalizePreviewCols(raw: unknown): 1 | 2 | 3 | 4 {
  const n = Number(raw)
  if (n === 1 || n === 2 || n === 3 || n === 4) {
    return n
  }
  return 2
}

const isWide = !isPhoneViewport()
const isMobileGallery = ref(isPhoneViewport())
const showInspector = ref(true)
const tagsExpanded = ref(isWide)
const ratingAverageOverride = ref<number | null>(null)

const previewColumnOptions = [1, 2, 3, 4] as const
const mobilePreviewCols = ref<1 | 2 | 3 | 4>(
  normalizePreviewCols(PlatformService.storageGet(MOBILE_PREVIEW_COLS_KEY, 2))
)
const showMobileRateBar = ref(false)
const showMobilePrefsSheet = ref(false)
const showMobileTagsSheet = ref(false)
const showMobileCommentsSheet = ref(false)
const favSheetVisible = ref(false)
const favOverride = ref<{ isFavorited: boolean; label: string } | null>(null)

const modalState = reactive({
  visible: false,
  title: '',
  url: ''
})

function syncMobileGallery() {
  isMobileGallery.value = isPhoneViewport()
}

function setMobilePreviewCols(cols: 1 | 2 | 3 | 4) {
  mobilePreviewCols.value = cols
  PlatformService.storageSet(MOBILE_PREVIEW_COLS_KEY, cols)
}

const effectiveFavorited = computed(() =>
  favOverride.value !== null ? favOverride.value.isFavorited : props.data.isFavorited
)
const effectiveFavoriteLabel = computed(() =>
  favOverride.value !== null ? favOverride.value.label : props.data.favoriteLabel
)

function openMobileFavSheet() {
  favSheetVisible.value = true
}

function openFavFromPrefs() {
  showMobilePrefsSheet.value = false
  favSheetVisible.value = true
}

function handleFavSaved(payload: { isFavorited: boolean; folderLabel: string }) {
  favOverride.value = {
    isFavorited: payload.isFavorited,
    label: payload.folderLabel
  }
}

const displayRating = computed(() => {
  const val = ratingAverageOverride.value !== null ? ratingAverageOverride.value : props.data.ratingAverage
  return val.toFixed(2)
})

const totalTagCount = computed(() => {
  return props.data.tagGroups.reduce((acc, g) => acc + g.tags.length, 0)
})

const keyMobileTags = computed<EhGalleryTag[]>(() => {
  const result: EhGalleryTag[] = []
  for (const group of props.data.tagGroups) {
    for (const tag of group.tags) {
      result.push(tag)
      if (result.length >= 8) {
        return result
      }
    }
  }
  return result
})

const languageMetaValue = computed(() => {
  const row = props.data.metaRows.find((r) => /language/i.test(r.label))
  return row ? row.value.split(' ')[0] : ''
})

const postedMetaValue = computed(() => {
  const row = props.data.metaRows.find((r) => /posted/i.test(r.label))
  return row ? row.value.slice(0, 16) : ''
})

const visibleTagGroups = computed<EhGalleryTagGroup[]>(() => {
  if (tagsExpanded.value || totalTagCount.value <= 14) {
    return props.data.tagGroups
  }
  const sliced: EhGalleryTagGroup[] = []
  let budget = 14
  for (const group of props.data.tagGroups) {
    if (budget <= 0) break
    const tags = group.tags.slice(0, budget)
    budget -= tags.length
    if (tags.length > 0) {
      sliced.push({ namespace: group.namespace, tags })
    }
  }
  return sliced
})

function getThumbAspectStyle(thumb: { thumbInfo: { width?: number; height?: number } }) {
  const w = thumb.thumbInfo?.width || 200
  const h = thumb.thumbInfo?.height || 283
  return {
    aspectRatio: `${w} / ${h}`
  }
}

function openModal(title: string, url?: string) {
  if (!url || props.data.isTestMode) {
    return
  }
  modalState.title = title
  modalState.url = url
  modalState.visible = true
}

function handleBack() {
  if (window.history.length > 1) {
    window.history.back()
  } else {
    window.location.href = '/'
  }
}

function openFirstPage() {
  if (props.data.firstReadUrl) {
    window.location.href = props.data.firstReadUrl
  }
}

function rateGallery(stars: number) {
  const idx = Math.max(0, Math.min(9, stars * 2 - 1))
  const area = document.querySelectorAll('map[name="rating"] area')[idx] as HTMLElement | undefined
  if (area) {
    area.click()
    ratingAverageOverride.value = stars
    window.setTimeout(() => {
      const label = document.getElementById('rating_label')?.textContent?.trim() || ''
      const m = label.match(/([0-9]+(?:\.[0-9]+)?)/)
      if (m) {
        ratingAverageOverride.value = parseFloat(m[1])
      }
    }, 350)
  }
}

function rateGalleryMobile(stars: number) {
  rateGallery(stars)
  showMobileRateBar.value = false
}

function triggerOriginalUi() {
  showMobilePrefsSheet.value = false
  emit('close')
}

function openModalFromPrefs(title: string, url?: string) {
  showMobilePrefsSheet.value = false
  openModal(title, url)
}

function handleKeyboardShortcuts(e: KeyboardEvent) {
  const mod = e.metaKey || e.ctrlKey
  if (!mod) return
  if (e.altKey && e.key.toLowerCase() === 'i') {
    e.preventDefault()
    showInspector.value = !showInspector.value
  } else if (e.key.toLowerCase() === 'w') {
    e.preventDefault()
    emit('close')
  }
}

onMounted(() => {
  syncMobileGallery()
  window.requestAnimationFrame(syncMobileGallery)
  window.addEventListener('keydown', handleKeyboardShortcuts)
  window.addEventListener('resize', syncMobileGallery)
  window.visualViewport?.addEventListener('resize', syncMobileGallery)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyboardShortcuts)
  window.removeEventListener('resize', syncMobileGallery)
  window.visualViewport?.removeEventListener('resize', syncMobileGallery)
})
</script>

<style lang="scss">
@use './ehCategoryStyles.scss';
</style>

<style lang="scss" scoped>
.gallery-workspace {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: row;
  align-items: stretch;
}

.gallery-inspector {
  width: 244px;
  flex-shrink: 0;
  background: var(--mj-window-bg);
  border-right: 1px solid var(--mj-separator);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  @media (min-width: 960px) {
    width: 276px;
    padding: 12px;
  }

  > .hero-summary-row {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 10px;

    > .hero-cover-link {
      width: 164px;
      margin: 0 auto;
      flex-shrink: 0;
      aspect-ratio: 5 / 7;
      border-radius: 3px;
      overflow: hidden;
      background: var(--mj-under-page-bg);
      border: 0.5px solid var(--mj-separator);
      display: flex;
      flex-direction: column;

      > .hero-cover-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      > .hero-cover-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        color: var(--mj-label-3);
      }
    }

    > .hero-titles-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;

      > .gallery-title {
        margin: 0;
        font: 700 13.5px/1.3 var(--mj-font);
        color: var(--mj-label);
        overflow-wrap: anywhere;
      }

      > .gallery-subtitle {
        font: 400 11.5px/1.3 var(--mj-font);
        color: var(--mj-label-2);
        overflow-wrap: anywhere;
        user-select: text;
      }

      > .rating-strip {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;

        > .rate-seg {
          height: 18px;

          > button {
            padding: 0 5px;
            font-size: 10.5px;
          }
        }
      }
    }
  }

  > .cta-row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 6px;

    > .start-read-btn {
      flex: 1 1 110px;
    }
  }

  > .inspector-meta-list {
    margin: 0;
    padding: 6px 0;
    border-top: 0.5px solid var(--mj-separator);
    border-bottom: 0.5px solid var(--mj-separator);
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 11px;

    > .meta-kv {
      display: flex;
      flex-direction: row;
      gap: 5px;

      > dt {
        width: 70px;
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

        > .meta-link:hover {
          text-decoration: underline;
        }
      }
    }
  }

  > .tags-box {
    display: flex;
    flex-direction: column;
    gap: 6px;

    > .tags-header-actions {
      display: flex;
      flex-direction: row;
      justify-content: flex-end;
    }

    > .tag-groups {
      display: flex;
      flex-direction: column;
      gap: 4px;

      > .tag-group-row {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: 6px;

        > .tag-namespace {
          width: 66px;
          flex-shrink: 0;
          text-align: right;
          font: 600 10.5px/1.4 var(--mj-font);
          color: var(--mj-label-2);
          text-transform: capitalize;
        }

        > .tag-pills {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: row;
          flex-wrap: wrap;
          gap: 3px;

          > .tag-pill {
            padding: 1px 5px;
            border-radius: 3px;
            border: 0.5px solid var(--mj-separator);
            background: var(--mj-row-bg);
            color: var(--mj-label);
            font-size: 10.5px;
            line-height: 1.35;

            &.gtl {
              border-style: dashed;
              opacity: 0.85;
            }

            &.gtw {
              border-style: dotted;
              opacity: 0.7;
            }

            &:hover {
              background: var(--mj-fill-strong);
            }
          }
        }
      }
    }
  }
}

.badge-line {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;

  > .meta-badge {
    font: 400 10.5px/1.3 var(--mj-font-mono);
    color: var(--mj-label-2);
    padding: 1px 4px;
    border-radius: 3px;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-fill);
  }
}

.rating-score {
  font: 600 11.5px/1.2 var(--mj-font-mono);
  color: var(--mj-label-2);
}

.meta-link:hover {
  text-decoration: underline;
}

.gallery-content-well {
  flex: 1;
  min-width: 0;
  background: var(--mj-content-bg);
  display: flex;
  flex-direction: column;
}

/* Mobile Compact Gallery Layout */
.mob-gallery-body {
  flex: 1;
  min-height: 0;
  background: var(--mj-content-bg);
  display: flex;
  flex-direction: column;
}

.mob-gallery-hero {
  background: var(--mj-window-bg);
  border-bottom: 1px solid var(--mj-separator);
  padding: calc(10px + env(safe-area-inset-top, 0px)) 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  > .hero-top-split {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 10px;

    > .mob-hero-cover {
      width: 84px;
      flex-shrink: 0;
      aspect-ratio: 5 / 7;
      border-radius: 3px;
      overflow: hidden;
      border: 0.5px solid var(--mj-separator);
      background: var(--mj-under-page-bg);
      display: flex;
      flex-direction: column;

      > .mob-hero-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      > .mob-hero-empty {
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

    > .mob-hero-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;

      > .mob-gallery-title {
        margin: 0;
        font: 700 14px/1.28 var(--mj-font);
        color: var(--mj-label);
        overflow-wrap: anywhere;
      }

      > .mob-gallery-subtitle {
        font: 400 11.5px/1.3 var(--mj-font);
        color: var(--mj-label-2);
        overflow-wrap: anywhere;
        user-select: text;
      }

      > .mob-uploader-line {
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

      > .mob-rating-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 2px;

        > .rate-toggle-btn {
          height: 26px;
          padding: 0 8px;
          font-size: 11px;
        }
      }
    }
  }

  > .mob-rate-seg {
    width: 100%;
    height: 36px;

    > button {
      flex: 1;
      font-size: 12.5px;
      font-weight: 500;
    }
  }

  > .mob-key-tags {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 4px;

    > .mob-key-tag {
      min-height: 24px;
      padding: 2px 7px;
      border-radius: 4px;
      border: 0.5px solid var(--mj-separator);
      background: var(--mj-row-bg);
      color: var(--mj-label);
      font-size: 11px;
      line-height: 1.25;
      display: inline-flex;
      flex-direction: row;
      align-items: center;

      &.gtl {
        border-style: dashed;
        opacity: 0.88;
      }

      &.gtw {
        border-style: dotted;
        opacity: 0.72;
      }

      &.tag-more-chip {
        background: var(--mj-fill-strong);
        border-color: var(--mj-control-border);
        font-weight: 600;
        cursor: pointer;
      }
    }
  }
}

.mob-gallery-tabs {
  position: sticky;
  top: 0;
  z-index: 35;
  padding: calc(6px + env(safe-area-inset-top, 0px)) 8px 6px;
  border-bottom: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: row;

  > .mob-tab-seg {
    width: 100%;
    height: 34px;

    > button {
      flex: 1;
      padding: 0 6px;
      font-size: 11.5px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.mob-tab-panel {
  flex: 1;
  min-height: 0;
}

.mob-col-seg {
  height: 24px;

  > button {
    padding: 0 8px;
    font-size: 11px;
    font-family: var(--mj-font-mono);
  }
}

.mob-info-tab {
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  &.sheet-flush {
    padding: 0;
  }

  > .mob-all-tags {
    display: flex;
    flex-direction: column;
    gap: 8px;

    > .mob-tag-group {
      display: flex;
      flex-direction: column;
      gap: 4px;

      > .mob-tag-ns {
        font: 700 11px/1.2 var(--mj-font);
        color: var(--mj-label-2);
        text-transform: capitalize;
      }

      > .mob-tag-pills {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 5px;

        > .mob-tag-pill {
          min-height: 28px;
          padding: 4px 9px;
          border-radius: 4px;
          border: 0.5px solid var(--mj-separator);
          background: var(--mj-row-alt-bg);
          color: var(--mj-label);
          font-size: 12px;
          display: inline-flex;
          flex-direction: row;
          align-items: center;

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
    }
  }

  > .mob-kv-list {
    margin: 0;
    border: 0.5px solid var(--mj-separator);
    border-radius: 5px;
    background: var(--mj-row-alt-bg);
    overflow: hidden;
    display: flex;
    flex-direction: column;

    > .mob-kv-row {
      padding: 8px 10px;
      border-bottom: 0.5px solid var(--mj-separator);
      display: flex;
      flex-direction: row;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;

      &:last-child {
        border-bottom: 0;
      }

      > dt {
        color: var(--mj-label-2);
        flex-shrink: 0;
      }

      > dd {
        margin: 0;
        color: var(--mj-label);
        text-align: right;
        overflow-wrap: anywhere;
      }
    }
  }
}

.mob-gallery-dock {
  position: sticky;
  bottom: 0;
  z-index: 42;
  width: 100%;
  padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 5px;

  > .mob-dock-icon {
    width: 34px;
    height: 38px;
    padding: 0;
    font-size: 16px;
    flex-shrink: 0;

    &.favorited {
      color: var(--mj-red);
    }
  }

  > .mob-dock-tagged {
    height: 38px;
    padding: 0 7px;
    gap: 3px;
    flex-shrink: 0;

    > .dock-mini-count {
      font: 600 10.5px/1 var(--mj-font-mono);
      color: var(--mj-label-2);
    }
  }

  > .mob-dock-read {
    flex: 1 1 auto;
    min-width: 0;
    height: 38px;
    padding: 0 10px;
    font-size: 12.5px;
    font-weight: 600;
  }

  &.hand-right {
    > [data-eh-mobile-back] {
      order: 10;
    }
  }
}

.mob-gallery-actions-row {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  > .mob-sheet-action-btn {
    flex: 1 0 auto;
    height: 36px;
    padding: 0 12px;
    font-size: 12.5px;
  }
}

.section-bar {
  padding: 5px 10px;
  border-bottom: 1px solid var(--mj-separator);
  background: var(--mj-header-bg);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  > .section-title {
    margin: 0;
    font: 700 11.5px/1.3 var(--mj-font);
    color: var(--mj-label);
  }

  > .section-sub {
    font: 400 11px/1.3 var(--mj-font);
    color: var(--mj-label-2);
  }
}

.previews-section {
  display: flex;
  flex-direction: column;
}

.preview-grid {
  width: 100%;
  padding: 6px;
  scroll-margin-top: 96px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 6px;

  @media (min-width: 768px) {
    padding: 10px;
    gap: 8px;
  }

  > .preview-tile {
    width: calc((100% - 8px) / 2);
    border-radius: 3px;
    overflow: hidden;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-row-bg);
    display: flex;
    flex-direction: column;

    @media (min-width: 768px) {
      width: calc((100% - 24px) / 5);
    }

    @media (min-width: 900px) {
      width: calc((100% - 40px) / 6);
    }

    @media (min-width: 1180px) {
      width: calc((100% - 48px) / 7);
    }

    &:hover {
      border-color: var(--mj-accent);
    }

    > .preview-thumb-stage {
      position: relative;
      width: 100%;
      aspect-ratio: 5 / 7;
      overflow: hidden;
      background: var(--mj-under-page-bg);
      display: flex;
      flex-direction: column;

      > .preview-thumb-inner {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
      }
    }

    > .preview-caption {
      padding: 2px 4px;
      text-align: center;
      font: 500 10px/1.2 var(--mj-font-mono);
      color: var(--mj-label-2);
      border-top: 0.5px solid var(--mj-separator);
      background: var(--mj-row-alt-bg);
    }
  }

  &.mob-cols-1 > .preview-tile {
    width: 100%;
  }

  &.mob-cols-2 > .preview-tile {
    width: calc((100% - 6px) / 2);
  }

  &.mob-cols-3 > .preview-tile {
    width: calc((100% - 12px) / 3);
  }

  &.mob-cols-4 > .preview-tile {
    width: calc((100% - 18px) / 4);
  }
}

.mj-star {
  color: var(--mj-star-yellow);
}

.comments-section.sheet-comments {
  border-top: 0;
}

.comments-section {
  border-top: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: column;

  > .comments-empty {
    padding: 16px 12px;
    font-size: 12.5px;
    color: var(--mj-label-2);
  }

  > .comments-list {
    display: flex;
    flex-direction: column;

    > .comment-item {
      padding: 8px 10px;
      border-bottom: 0.5px solid var(--mj-separator);
      display: flex;
      flex-direction: column;
      gap: 4px;

      &:nth-child(even) {
        background: var(--mj-row-alt-bg);
      }

      > .comment-meta {
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 11px;

        > .comment-author-wrap {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 6px;

          > .comment-author {
            font-weight: 600;
            color: var(--mj-label);
          }

          > .uploader-badge {
            padding: 0 5px;
            border-radius: 3px;
            border: 0.5px solid var(--mj-separator);
            background: var(--mj-fill);
            color: var(--mj-label-2);
            font-size: 10px;
          }
        }

        > .comment-right-meta {
          display: flex;
          flex-direction: row;
          gap: 8px;
          color: var(--mj-label-2);
          font-family: var(--mj-font-mono);
          font-size: 10.5px;
        }
      }

      > .comment-body {
        font: 400 12.5px/1.45 var(--mj-font);
        color: var(--mj-label);
        overflow-wrap: anywhere;

        :deep(a) {
          text-decoration: underline;
        }
      }
    }
  }
}

/* Shared Sheet Prefs Styles */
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

.mob-original-btn {
  width: 100%;
  height: 38px;
  font-size: 13px;
  font-weight: 500;
}
</style>
