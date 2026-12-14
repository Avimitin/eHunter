<template>
    <aside :class="['mobile-reader-bar', { hide: !visible }]" @click.stop @touchstart.stop @touchend.stop>
        <div class="header-row">
            <button
                type="button"
                class="bar-mini-btn exit-btn"
                data-eh-reader-exit="1"
                :aria-label="i18n.backToDetail"
                :title="i18n.backToDetail"
                @click="$emit('close-reader')">
                ‹ {{ i18n.exitReader }}
            </button>
            <span class="bar-album-title" :title="store.albumTitle">{{ store.albumTitle || 'eHunter' }}</span>
            <button
                type="button"
                class="bar-mini-btn icon-only"
                data-eh-reader-download="1"
                :aria-label="i18n.download"
                :title="i18n.download"
                @click="storeAction.openDownloadConfirmDialog()">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path fill="currentColor" d="M8 1.5a.5.5 0 01.5.5v6.793l2.146-2.147a.5.5 0 01.708.708l-3 3a.5.5 0 01-.708 0l-3-3a.5.5 0 11.708-.708L7.5 8.793V2a.5.5 0 01.5-.5zM2.5 11.5a.5.5 0 01.5.5v1.5h10V12a.5.5 0 011 0v1.5A1.5 1.5 0 0112.5 15h-9A1.5 1.5 0 012 13.5V12a.5.5 0 01.5-.5z" />
                </svg>
            </button>
            <button
                type="button"
                class="bar-mini-btn icon-only"
                data-eh-reader-settings="1"
                :aria-label="i18n.moreSettings"
                :title="i18n.moreSettings"
                @click="storeAction.openMoreSettingsDialog()">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path fill="currentColor" d="M2 4.5a.5.5 0 01.5-.5h6.086a1.5 1.5 0 012.828 0H13.5a.5.5 0 010 1h-2.086a1.5 1.5 0 01-2.828 0H2.5a.5.5 0 01-.5-.5zm8.5-.5a.5.5 0 100 1 .5.5 0 000-1zm-8.5 7.5a.5.5 0 01.5-.5h2.086a1.5 1.5 0 012.828 0H13.5a.5.5 0 010 1H7.414a1.5 1.5 0 01-2.828 0H2.5a.5.5 0 01-.5-.5zm4-.5a.5.5 0 100 1 .5.5 0 000-1z" />
                </svg>
            </button>
        </div>
        <div class="scrubber-row">
            <button
                type="button"
                class="nav-step-btn"
                :disabled="isAtStart"
                :aria-label="i18n.shortcutGoPrev"
                @click="stepPage(-1)">
                <LeftArrowIcon class="icon" />
            </button>
            <div class="scrubber-track">
                <Slider
                    class="scrubber-slider"
                    :min="1"
                    :max="Math.max(1, store.pageCount)"
                    :step="1"
                    :init="store.curViewIndex + 1"
                    @change="onScrubPage" />
            </div>
            <button
                type="button"
                class="page-pill"
                @click="storeAction.openThumbExpandDialog()">
                {{ `${store.curViewIndex + 1} / ${store.pageCount}` }}
            </button>
            <button
                type="button"
                class="nav-step-btn"
                :disabled="isAtEnd"
                :aria-label="i18n.shortcutGoNext"
                @click="stepPage(1)">
                <RightArrowIcon class="icon" />
            </button>
        </div>
        <div class="action-row">
            <button
                type="button"
                class="pill-btn"
                @click="toggleReadingMode">
                {{ store.readingMode === 0 ? i18n.scrollMode : i18n.bookMode }}
            </button>
            <button
                type="button"
                class="pill-btn"
                @click="storeAction.openThumbExpandDialog()">
                {{ i18n.quickPreview }}
            </button>
            <button
                v-if="store.isSupportThumbView"
                type="button"
                :class="['pill-btn', { active: isThumbOpen }]"
                @click="toggleThumbStrip">
                {{ i18n.thumbView }}
            </button>
            <template v-if="store.readingMode === 1">
                <button
                    type="button"
                    class="pill-btn"
                    @click="toggleBookDirection">
                    {{ store.bookDirection === 0 ? i18n.rtlAbbr : i18n.ltrAbbr }}
                </button>
                <button
                    type="button"
                    :class="['pill-btn', { active: store.isChangeOddEven }]"
                    @click="storeAction.toggleIsChangeOddEven()">
                    {{ i18n.oddEven }}
                </button>
            </template>
            <button
                v-else
                type="button"
                class="pill-btn"
                @click="cycleWidthScale">
                {{ `${store.widthScale}%` }}
            </button>
            <button
                type="button"
                class="pill-btn"
                @click="storeAction.openMoreSettingsDialog()">
                {{ i18n.moreSettings }}
            </button>
        </div>
    </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import LeftArrowIcon from '../assets/svg/left_arrow.svg?component'
import RightArrowIcon from '../assets/svg/right_arrow.svg?component'
import Slider from './widget/Slider.vue'
import { store, storeAction } from '../store/app'
import { i18n } from '../store/i18n'

defineProps<{
    visible: boolean
}>()

defineEmits<{
    (e: 'close-reader'): void
}>()

const stepSize = computed(() => (store.readingMode === 1 ? Math.max(1, store.pagesPerScreen) : 1))
const isAtStart = computed(() => store.curViewIndex <= 0)
const isAtEnd = computed(() => store.curViewIndex >= Math.max(0, store.pageCount - 1))
const isThumbOpen = computed(() => (store.readingMode === 0 ? store.showThumbView : store.showBookThumbView))

function stepPage(direction: -1 | 1) {
    const target = store.curViewIndex + direction * stepSize.value
    storeAction.setCurViewIndex(target, 'mobile-bar')
}

function onScrubPage(pageNumber: number) {
    storeAction.setCurViewIndex(pageNumber - 1, 'mobile-scrubber')
}

function toggleReadingMode() {
    storeAction.setReadingMode(store.readingMode === 0 ? 1 : 0)
}

function toggleThumbStrip() {
    if (store.readingMode === 0) {
        storeAction.toggleShowThumbView()
    } else {
        storeAction.toggleShowBookThumbView()
    }
}

function toggleBookDirection() {
    storeAction.setBookDirection(store.bookDirection === 0 ? 1 : 0)
}

function cycleWidthScale() {
    const presets = [100, 85, 70]
    const currentIndex = presets.indexOf(store.widthScale)
    const next = presets[(currentIndex + 1) % presets.length]
    storeAction.setWidthScale(next)
}
</script>

<style lang="scss" scoped>
@import '../style/_variables';

.mobile-reader-bar {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    box-sizing: border-box;
    padding: 8px calc(8px + var(--ehunter-safe-right, 0px)) calc(8px + var(--ehunter-safe-bottom, 0px)) calc(8px + var(--ehunter-safe-left, 0px));
    background: var(--mj-mat-titlebar, rgba(48, 48, 48, 0.88));
    color: var(--mj-label, rgba(255, 255, 255, 0.88));
    -webkit-backdrop-filter: var(--mj-blur, saturate(180%) blur(20px));
    backdrop-filter: var(--mj-blur, saturate(180%) blur(20px));
    border-top: 1px solid var(--mj-separator, rgba(255, 255, 255, 0.14));
    box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.22);
    transition: transform 0.22s cubic-bezier(0.25, 0.1, 0.25, 1), opacity 0.18s ease;
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
    user-select: none;

    &.hide {
        transform: translateY(105%);
        opacity: 0;
        pointer-events: none;
    }

    > .header-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;
        padding-bottom: 4px;
        border-bottom: 0.5px solid var(--mj-separator, rgba(255, 255, 255, 0.12));

        > .bar-mini-btn {
            height: 30px;
            border-radius: 5px;
            border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.16));
            background: var(--mj-control-bg, rgba(255, 255, 255, 0.14));
            color: var(--mj-label, rgba(255, 255, 255, 0.88));
            box-shadow: var(--mj-control-shadow);
            font-size: 12px;
            font-weight: 500;
            white-space: nowrap;
            flex-shrink: 0;
            cursor: pointer;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: center;
            -webkit-tap-highlight-color: transparent;

            &.exit-btn {
                padding: 0 9px;
            }

            &.icon-only {
                width: 32px;
                padding: 0;
            }

            &:active {
                background: var(--mj-control-pressed, rgba(255, 255, 255, 0.22));
            }
        }

        > .bar-album-title {
            flex: 1;
            min-width: 0;
            font: 600 12px/1.2 var(--mj-font);
            color: var(--mj-label, rgba(255, 255, 255, 0.88));
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    }

    > .scrubber-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;

        > .nav-step-btn {
            width: 36px;
            height: 34px;
            border-radius: 5px;
            border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.16));
            background: var(--mj-control-bg, rgba(255, 255, 255, 0.14));
            color: var(--mj-label, rgba(255, 255, 255, 0.88));
            box-shadow: var(--mj-control-shadow);
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            cursor: pointer;
            padding: 0;
            -webkit-tap-highlight-color: transparent;

            > .icon {
                width: 16px;
                height: 16px;
                fill: currentColor;
            }

            &:disabled {
                opacity: 0.35;
                cursor: not-allowed;
            }
        }

        > .scrubber-track {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: row;
            align-items: center;

            > :deep(.scrubber-slider) {
                width: 100%;
                min-width: 0;
            }
        }

        > .page-pill {
            min-width: 58px;
            height: 34px;
            padding: 0 10px;
            border-radius: 5px;
            border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.16));
            background: var(--mj-control-bg, rgba(255, 255, 255, 0.14));
            color: var(--mj-label, rgba(255, 255, 255, 0.88));
            box-shadow: var(--mj-control-shadow);
            font-size: 12px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            flex-shrink: 0;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: center;
            cursor: pointer;
        }
    }

    > .action-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        overflow-x: auto;
        scrollbar-width: none;

        &::-webkit-scrollbar {
            display: none;
        }

        > .pill-btn {
            flex: 1 0 auto;
            min-height: 34px;
            padding: 0 7px;
            border-radius: 5px;
            border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.14));
            background: var(--mj-control-bg, rgba(255, 255, 255, 0.12));
            color: var(--mj-label, rgba(255, 255, 255, 0.86));
            box-shadow: var(--mj-control-shadow);
            font-size: 11px;
            font-weight: 500;
            white-space: nowrap;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background-color 0.14s ease, border-color 0.14s ease;
            -webkit-tap-highlight-color: transparent;

            &.active {
                background: var(--mj-selection-bg, #58585d);
                border-color: transparent;
                color: var(--mj-accent-fg, #ffffff);
                font-weight: 600;
            }

            &:active {
                background: var(--mj-control-pressed, rgba(255, 255, 255, 0.22));
            }
        }
    }
}
</style>
