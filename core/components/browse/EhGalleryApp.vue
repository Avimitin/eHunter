<template>
  <div class="eh-browse-root eh-gallery-app">
    <EhBrowseHeader
      :site-name="data.siteName"
      :nav-links="data.navLinks"
      :show-back="true"
      @close="$emit('close')"
    />

    <main class="gallery-main">
      <!-- Hero Section -->
      <section class="hero-card">
        <div class="cover-column">
          <a
            :href="data.firstReadUrl || data.url"
            class="hero-cover-link"
          >
            <img
              v-if="data.coverUrl"
              :src="data.coverUrl"
              :alt="data.title"
              class="hero-cover-img"
            />
            <div v-else class="hero-cover-placeholder">No Cover</div>
          </a>
        </div>

        <div class="info-column">
          <div class="top-badges">
            <a
              v-if="data.categoryUrl"
              :href="data.categoryUrl"
              :class="['eh-cat-badge', data.categoryClass]"
            >
              {{ data.category }}
            </a>
            <span v-else :class="['eh-cat-badge', data.categoryClass]">{{ data.category }}</span>

            <span v-if="data.language" class="info-pill">{{ data.language }}</span>
            <span v-if="data.lengthText" class="info-pill">{{ data.lengthText }}</span>
            <span v-if="data.fileSize" class="info-pill">{{ data.fileSize }}</span>
          </div>

          <h1 class="gallery-title">{{ data.title }}</h1>
          <div v-if="data.subtitle" class="gallery-subtitle">{{ data.subtitle }}</div>

          <!-- Rating Bar -->
          <div class="rating-row">
            <div class="rating-summary">
              <span class="star-icon">★</span>
              <span class="rating-value">{{ displayRating }}</span>
              <span class="rating-count">({{ data.ratingCount }})</span>
            </div>

            <div v-if="data.canRate" class="rating-buttons" aria-label="Rate gallery">
              <button
                v-for="star in [1, 2, 3, 4, 5]"
                :key="star"
                type="button"
                class="rate-star-btn"
                :title="`Rate ${star} stars`"
                @click="rateGallery(star)"
              >
                {{ star }}★
              </button>
            </div>
          </div>

          <!-- Primary CTA Buttons -->
          <div class="cta-row">
            <a
              v-if="data.firstReadUrl"
              :href="data.firstReadUrl"
              class="cta-btn primary"
              data-eh-start-reading="1"
            >
              {{ i18n.startReading }}
            </a>

            <button
              v-if="data.favPopupUrl"
              type="button"
              :class="['cta-btn', 'secondary', { active: data.isFavorited }]"
              data-eh-fav-btn="1"
              @click="openModal(i18n.favoritesBtn, data.favPopupUrl)"
            >
              {{ data.isFavorited ? '♥ ' + data.favoriteLabel : '♡ ' + i18n.favoritesBtn }}
            </button>

            <button
              v-if="data.torrentPopupUrl"
              type="button"
              class="cta-btn secondary"
              @click="openModal(i18n.torrentsBtn, data.torrentPopupUrl)"
            >
              {{ data.torrentLabel }}
            </button>

            <button
              v-if="data.archivePopupUrl"
              type="button"
              class="cta-btn secondary"
              data-eh-archive-btn="1"
              @click="openModal(i18n.archiveBtn, data.archivePopupUrl)"
            >
              {{ i18n.archiveBtn }}
            </button>
          </div>

          <!-- Compact Metadata Table -->
          <div class="meta-grid">
            <div v-if="data.uploader" class="meta-item">
              <span class="meta-key">Uploader</span>
              <a v-if="data.uploaderUrl" :href="data.uploaderUrl" class="meta-val link">
                {{ data.uploader }}
              </a>
              <span v-else class="meta-val">{{ data.uploader }}</span>
            </div>

            <div
              v-for="row in data.metaRows"
              :key="row.label"
              class="meta-item"
            >
              <span class="meta-key">{{ row.label }}</span>
              <a v-if="row.href" :href="row.href" class="meta-val link">{{ row.value }}</a>
              <span v-else class="meta-val">{{ row.value }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Tags Section -->
      <section v-if="data.tagGroups.length > 0" class="section-card">
        <div class="section-header">
          <h2 class="section-title">{{ i18n.tagsTitle }} ({{ totalTagCount }})</h2>
          <button
            v-if="totalTagCount > 18"
            type="button"
            class="section-toggle-btn"
            @click="tagsExpanded = !tagsExpanded"
          >
            {{ tagsExpanded ? i18n.collapseTags : i18n.showAllTags }}
          </button>
        </div>

        <div class="tag-groups">
          <div
            v-for="group in visibleTagGroups"
            :key="group.namespace"
            class="tag-group-row"
          >
            <div class="tag-namespace">{{ group.namespace }}</div>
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
      </section>

      <!-- Page Previews Grid -->
      <section v-if="data.thumbs.length > 0" class="section-card">
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">{{ i18n.previewPages }}</h2>
            <span v-if="data.showingText" class="section-sub">{{ data.showingText }}</span>
          </div>
        </div>

        <EhPaginationBar
          v-if="data.thumbPages.length > 1"
          :numeric-pages="data.thumbPages"
        />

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
              <span class="preview-page-badge">{{ thumb.pageNumber }}</span>
            </div>
          </a>
        </div>

        <EhPaginationBar
          v-if="data.thumbPages.length > 1"
          :numeric-pages="data.thumbPages"
        />
      </section>

      <!-- Comments Section -->
      <section class="section-card">
        <div class="section-header">
          <h2 class="section-title">{{ i18n.commentsTitle }} ({{ data.comments.length }})</h2>
        </div>

        <div v-if="data.comments.length === 0" class="comments-empty">
          {{ i18n.noComments }}
        </div>

        <div v-else class="comments-list">
          <article
            v-for="comment in data.comments"
            :key="comment.id"
            class="comment-item"
          >
            <div class="comment-meta">
              <div class="comment-author-wrap">
                <a
                  v-if="comment.authorUrl"
                  :href="comment.authorUrl"
                  class="comment-author"
                >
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
import type { EhGalleryDetailData, EhGalleryTagGroup } from '../../model/ehBrowse'
import { i18n } from '../../store/i18n'
import ThumbView from '../ThumbView.vue'
import EhBrowseHeader from './EhBrowseHeader.vue'
import EhPaginationBar from './EhPaginationBar.vue'
import EhActionModal from './EhActionModal.vue'

const props = defineProps<{
  data: EhGalleryDetailData
}>()

defineEmits<{
  (e: 'close'): void
}>()

const isWide = typeof window !== 'undefined' ? window.innerWidth >= 768 : true
const tagsExpanded = ref(isWide)
const ratingAverageOverride = ref<number | null>(null)

const displayRating = computed(() => {
  const val = ratingAverageOverride.value !== null ? ratingAverageOverride.value : props.data.ratingAverage
  return val.toFixed(2)
})

const modalState = reactive({
  visible: false,
  title: '',
  url: ''
})

const totalTagCount = computed(() => {
  return props.data.tagGroups.reduce((acc, g) => acc + g.tags.length, 0)
})

const visibleTagGroups = computed<EhGalleryTagGroup[]>(() => {
  if (tagsExpanded.value || totalTagCount.value <= 18) {
    return props.data.tagGroups
  }
  const sliced: EhGalleryTagGroup[] = []
  let budget = 18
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
</script>

<style lang="scss">
@use './ehCategoryStyles.scss';
</style>

<style lang="scss" scoped>
.gallery-main {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 12px 12px 40px;
  display: flex;
  flex-direction: column;
  gap: 14px;

  @media (min-width: 768px) {
    padding: 18px 20px 48px;
    gap: 16px;
  }
}

.hero-card {
  width: 100%;
  background: #1b2027;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (min-width: 768px) {
    padding: 20px;
    flex-direction: row;
    align-items: flex-start;
    gap: 22px;
  }

  > .cover-column {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;

    @media (min-width: 768px) {
      width: 220px;
      flex-shrink: 0;
    }

    > .hero-cover-link {
      width: 185px;
      aspect-ratio: 5 / 7;
      border-radius: 12px;
      overflow: hidden;
      background: #0e1115;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;

      @media (min-width: 768px) {
        width: 100%;
      }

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
        color: #6b7280;
      }
    }
  }

  > .info-column {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;

    > .top-badges {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;

      > .info-pill {
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        color: #d1d5db;
        font-size: 11px;
        font-weight: 600;
      }
    }

    > .gallery-title {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      line-height: 1.3;
      color: #f9fafb;
      overflow-wrap: anywhere;

      @media (min-width: 768px) {
        font-size: 21px;
      }
    }

    > .gallery-subtitle {
      font-size: 13px;
      color: #9ca3af;
      overflow-wrap: anywhere;
      user-select: text;
    }

    > .rating-row {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;

      > .rating-summary {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 5px;
        font-size: 14px;
        font-weight: 700;
        color: #fbbf24;

        > .rating-count {
          color: #9ca3af;
          font-weight: 500;
          font-size: 12px;
        }
      }

      > .rating-buttons {
        display: flex;
        flex-direction: row;
        gap: 4px;

        > .rate-star-btn {
          min-height: 28px;
          padding: 0 7px;
          border-radius: 6px;
          border: 1px solid rgba(251, 191, 36, 0.25);
          background: rgba(251, 191, 36, 0.08);
          color: #fde68a;
          font-size: 11px;
          cursor: pointer;

          &:hover {
            background: rgba(251, 191, 36, 0.22);
          }
        }
      }
    }

    > .cta-row {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 8px;
      padding: 4px 0;

      > .cta-btn {
        min-height: 42px;
        padding: 0 16px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;
        touch-action: manipulation;
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        gap: 6px;

        &.primary {
          flex: 1 1 160px;
          border: 0;
          background: #2ecc71;
          color: #09140d;

          &:hover {
            background: #27ae60;
          }
        }

        &.secondary {
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: #232a33;
          color: #f3f4f6;

          &:hover {
            background: #2b333e;
          }

          &.active {
            border-color: rgba(244, 63, 94, 0.5);
            background: rgba(244, 63, 94, 0.16);
            color: #fda4af;
          }
        }
      }
    }

    > .meta-grid {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);

      > .meta-item {
        min-width: 135px;
        display: flex;
        flex-direction: column;
        gap: 2px;

        > .meta-key {
          font-size: 11px;
          color: #9ca3af;
        }

        > .meta-val {
          font-size: 13px;
          color: #f3f4f6;
          font-weight: 500;
          overflow-wrap: anywhere;

          &.link {
            color: #86efac;

            &:hover {
              text-decoration: underline;
            }
          }
        }
      }
    }
  }
}

.section-card {
  width: 100%;
  background: #1b2027;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 14px;
  padding: 14px;
  scroll-margin-top: 96px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  @media (min-width: 768px) {
    padding: 18px;
  }

  > .section-header {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    > .section-title-group {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 8px;
    }

    .section-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #f9fafb;
    }

    .section-sub {
      font-size: 12px;
      color: #9ca3af;
    }

    > .section-toggle-btn {
      min-height: 30px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: #232a33;
      color: #d1d5db;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
  }
}

.tag-groups {
  display: flex;
  flex-direction: column;
  gap: 8px;

  > .tag-group-row {
    display: flex;
    flex-direction: column;
    gap: 6px;

    @media (min-width: 640px) {
      flex-direction: row;
      align-items: flex-start;
      gap: 12px;
    }

    > .tag-namespace {
      font-size: 12px;
      font-weight: 700;
      color: #9ca3af;
      text-transform: capitalize;

      @media (min-width: 640px) {
        width: 96px;
        flex-shrink: 0;
        padding-top: 4px;
        text-align: right;
      }
    }

    > .tag-pills {
      flex: 1;
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 6px;

      > .tag-pill {
        min-height: 28px;
        padding: 3px 10px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: #232a33;
        color: #e5e7eb;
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

        &:hover {
          background: rgba(46, 204, 113, 0.2);
          border-color: rgba(46, 204, 113, 0.5);
          color: #ffffff;
        }
      }
    }
  }
}

.preview-grid {
  width: 100%;
  scroll-margin-top: 96px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px;

  @media (min-width: 768px) {
    gap: 12px;
  }

  > .preview-tile {
    width: calc((100% - 16px) / 3);
    border-radius: 10px;
    overflow: hidden;
    background: #121519;
    border: 1px solid rgba(255, 255, 255, 0.1);
    display: flex;
    flex-direction: column;
    transition: border-color 0.15s ease;

    @media (min-width: 640px) {
      width: calc((100% - 24px) / 4);
    }

    @media (min-width: 768px) {
      width: calc((100% - 48px) / 5);
    }

    @media (min-width: 1080px) {
      width: calc((100% - 60px) / 6);
    }

    &:hover {
      border-color: rgba(46, 204, 113, 0.6);
    }

    > .preview-thumb-stage {
      position: relative;
      width: 100%;
      aspect-ratio: 5 / 7;
      overflow: hidden;
      display: flex;
      flex-direction: column;

      > .preview-thumb-inner {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
      }

      > .preview-page-badge {
        position: absolute;
        right: 6px;
        bottom: 6px;
        padding: 2px 6px;
        border-radius: 6px;
        background: rgba(0, 0, 0, 0.72);
        color: #f9fafb;
        font-size: 11px;
        font-weight: 700;
        pointer-events: none;
      }
    }
  }
}

.comments-empty {
  color: #9ca3af;
  font-size: 13px;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 10px;

  > .comment-item {
    padding: 12px;
    border-radius: 10px;
    background: #121519;
    border: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    gap: 8px;

    > .comment-meta {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 12px;

      > .comment-author-wrap {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;

        > .comment-author {
          font-weight: 700;
          color: #86efac;
        }

        > .uploader-badge {
          padding: 1px 7px;
          border-radius: 999px;
          background: rgba(46, 204, 113, 0.18);
          color: #86efac;
          font-size: 11px;
          font-weight: 600;
        }
      }

      > .comment-right-meta {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        color: #9ca3af;

        > .comment-score {
          font-weight: 700;
          color: #fbbf24;
        }
      }
    }

    > .comment-body {
      font-size: 13px;
      line-height: 1.55;
      color: #e5e7eb;
      overflow-wrap: anywhere;

      :deep(a) {
        color: #60a5fa;
        text-decoration: underline;
      }

      :deep(img) {
        max-width: 100%;
        height: auto;
      }
    }
  }
}
</style>
