<template>
  <div
    :class="['mj-root', 'eh-browse-root', 'eh-gallery-app', { 'is-inactive': !mojaveState.isWindowActive }]"
    :data-theme="mojaveState.appearance === 'auto' ? undefined : mojaveState.appearance"
    :data-accent="mojaveState.accent"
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
    />

    <div class="gallery-workspace">
      <!-- Mojave Inspector Column (Left on Desktop, Compact Top Summary on Mobile) -->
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
              <span class="rating-score">★ {{ displayRating }} ({{ data.ratingCount }})</span>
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

        <!-- Primary Action Buttons (exactly ONE default accent button per HIG F1) -->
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
            {{ data.isFavorited ? '♥ ' + data.favoriteLabel : i18n.favoritesBtn + '…' }}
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

        <!-- Dense Right-Aligned Inspector Metadata -->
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

        <!-- Tags Group Box -->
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

      <!-- Main Content Well: Contact-Sheet Page Previews + Comments -->
      <main class="gallery-content-well">
        <!-- Page Previews Contact Sheet -->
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

        <!-- Comments Section -->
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
import type { EhGalleryDetailData, EhGalleryTagGroup } from '../../model/ehBrowse'
import { i18n } from '../../store/i18n'
import { initMojaveTheme, mojaveState } from '../../store/mojaveTheme'
import ThumbView from '../ThumbView.vue'
import EhMojaveMenuBar from './EhMojaveMenuBar.vue'
import EhBrowseHeader from './EhBrowseHeader.vue'
import EhPaginationBar from './EhPaginationBar.vue'
import EhActionModal from './EhActionModal.vue'

const props = defineProps<{
  data: EhGalleryDetailData
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

initMojaveTheme()

const isWide = typeof window !== 'undefined' ? window.innerWidth >= 860 : true
const showInspector = ref(true)
const tagsExpanded = ref(isWide)
const ratingAverageOverride = ref<number | null>(null)

const modalState = reactive({
  visible: false,
  title: '',
  url: ''
})

const displayRating = computed(() => {
  const val = ratingAverageOverride.value !== null ? ratingAverageOverride.value : props.data.ratingAverage
  return val.toFixed(2)
})

const totalTagCount = computed(() => {
  return props.data.tagGroups.reduce((acc, g) => acc + g.tags.length, 0)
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
  window.addEventListener('keydown', handleKeyboardShortcuts)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyboardShortcuts)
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
  flex-direction: column;

  @media (min-width: 860px) {
    flex-direction: row;
    align-items: stretch;
  }
}

.gallery-inspector {
  width: 100%;
  background: var(--mj-window-bg);
  border-bottom: 1px solid var(--mj-separator);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  @media (min-width: 860px) {
    width: 276px;
    flex-shrink: 0;
    border-bottom: 0;
    border-right: 1px solid var(--mj-separator);
    padding: 12px;
  }

  > .hero-summary-row {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 10px;

    @media (min-width: 860px) {
      flex-direction: column;
      align-items: stretch;
    }

    > .hero-cover-link {
      width: 78px;
      flex-shrink: 0;
      aspect-ratio: 5 / 7;
      border-radius: 3px;
      overflow: hidden;
      background: var(--mj-under-page-bg);
      border: 0.5px solid var(--mj-separator);
      display: flex;
      flex-direction: column;

      @media (min-width: 860px) {
        width: 164px;
        margin: 0 auto;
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
        color: var(--mj-label-3);
      }
    }

    > .hero-titles-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;

      > .badge-line {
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

        > .rating-score {
          font: 600 11.5px/1.2 var(--mj-font-mono);
          color: var(--mj-label-2);
        }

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
    flex-direction: row;
    flex-wrap: wrap;
    gap: 4px 10px;
    font-size: 11px;

    @media (min-width: 860px) {
      flex-direction: column;
      gap: 3px;
    }

    > .meta-kv {
      min-width: 46%;
      display: flex;
      flex-direction: row;
      gap: 5px;

      > dt {
        width: 58px;
        flex-shrink: 0;
        text-align: right;
        color: var(--mj-label-2);

        @media (min-width: 860px) {
          width: 70px;
        }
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

.gallery-content-well {
  flex: 1;
  min-width: 0;
  background: var(--mj-content-bg);
  display: flex;
  flex-direction: column;
}

.section-bar {
  padding: 5px 10px;
  border-bottom: 1px solid var(--mj-separator);
  background: var(--mj-header-bg);
  display: flex;
  flex-direction: row;
  align-items: baseline;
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
  padding: 8px;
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
    width: calc((100% - 18px) / 4);
    border-radius: 3px;
    overflow: hidden;
    border: 0.5px solid var(--mj-separator);
    background: var(--mj-row-bg);
    display: flex;
    flex-direction: column;

    @media (min-width: 600px) {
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
}

.comments-section {
  border-top: 1px solid var(--mj-separator);
  display: flex;
  flex-direction: column;

  > .comments-empty {
    padding: 12px 10px;
    font-size: 12px;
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
</style>
