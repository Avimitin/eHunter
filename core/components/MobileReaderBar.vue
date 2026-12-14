<template>
    <aside :class="['mobile-reader-bar', { hide: !visible }]" @click.stop @touchstart.stop @touchend.stop>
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
    gap: 10px;
    width: 100%;
    box-sizing: border-box;
    padding: 10px calc(8px + var(--ehunter-safe-right, 0px)) calc(10px + var(--ehunter-safe-bottom, 0px)) calc(8px + var(--ehunter-safe-left, 0px));
    background: rgba(24, 28, 35, 0.92);
    backdrop-filter: blur(12px);
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.36);
    transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
    user-select: none;

    &.hide {
        transform: translateY(105%);
        opacity: 0;
        pointer-events: none;
    }

    > .scrubber-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;

        > .nav-step-btn {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: rgba(255, 255, 255, 0.08);
            color: #ffffff;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            cursor: pointer;
            padding: 0;
            -webkit-tap-highlight-color: transparent;

            > .icon {
                width: 18px;
                height: 18px;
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
            height: 30px;
            padding: 0 8px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.18);
            background: rgba(255, 255, 255, 0.1);
            color: #f3f6fb;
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
            min-height: 32px;
            padding: 0 6px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: rgba(255, 255, 255, 0.08);
            color: rgba(255, 255, 255, 0.92);
            font-size: 11px;
            font-weight: 500;
            white-space: nowrap;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
            -webkit-tap-highlight-color: transparent;

            &.active {
                background: rgba(46, 204, 113, 0.24);
                border-color: $primary_color;
                color: #8bf0b3;
                font-weight: 600;
            }

            &:active {
                transform: scale(0.97);
            }
        }
    }
}
</style>
