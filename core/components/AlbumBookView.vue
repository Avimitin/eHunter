<template>
    <section
        ref="bookViewRef"
        :class="['album-book-view', `mode-${store.pageTurnAnimationMode}`]"
        @wheel="handleWheelFlipEvent"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
        @touchcancel="onTouchCancel"
        @click="onClickBg">
        <div class="book-zoom-stage" :style="zoomTransformStyle">
            <Transition
                v-for="spread in cachedBookSpreadList"
                :key="spread.spreadIndex"
                :name="bookTransitionName">
            <div
                v-show="spread.spreadIndex === curSpreadIndex"
                class="book-spread"
                :style="spreadStyle(spread.spreadIndex)">
                <div class="book-page-container"
                    v-for="i in spread.pageList"
                    :key="`${spread.spreadIndex}-${i.pageIndex}`"
                    :style="pageContainerStyle(i)">
                    <BookPageView
                        :index="i.pageIndex"
                        :active="true"
                        :active-load="true" />
                </div>
            </div>
            </Transition>
        </div>
        <button
            v-if="isZoomed"
            type="button"
            class="reset-zoom-pill"
            @click.stop="resetZoom"
            @touchstart.stop
            @touchend.stop>
            {{ `${zoomScale.toFixed(1)}x · ${i18n.resetZoom} ×` }}
        </button>
        <transition name="center-horizontal-fade">
            <Pagination
                v-if="store.showBookPagination && spreadPageSum > 1"
                class="bottom-pagination"
                :cur-index="curSpreadIndex"
                :page-sum="spreadPageSum"
                @change="selectSpreadIndex" />
        </transition>
        <div class="action-panel">
            <div class="next"></div>
            <div class="setting"></div>
            <div class="pre"></div>
        </div>
    </section>
</template>

<script lang="ts" setup>
import BookPageView from './BookPageView.vue'
import Pagination from './widget/Pagination.vue'
import type { StyleValue } from 'vue'
import { computed, ref, watch } from 'vue'
import {
    store,
    storeAction,
    computedAlbumViewportRatio,
    computedAlbumViewportHeight,
    computedAlbumViewportWidth,
    computedIsMobileViewport,
} from '../store/app'
import { i18n } from '../store/i18n'
import { handleWheelFlipEvent } from '../store/event'
import {
    buildBookSpreads,
    findBookSpreadIndexByPage,
    pickBookSpreadAnchorPage,
    getBookCoverPlaceholderHeightOfWidth,
} from '../model/bookSpread'
import { useBookTouchInteraction } from './composables/useBookTouchInteraction'

interface BookPageDisplayParam {
    pageIndex: number,
    height: number,
    width: number,
    top: number,
    right: number,
}

const bookViewRef = ref<HTMLElement | null>(null)

const isDesktopPointer = computed(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return true
    }
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches
})

function turnSpread(stepDelta: 1 | -1) {
    const delta = store.isReverseFlip ? -stepDelta : stepDelta
    storeAction.setCurViewIndex(store.curViewIndex + delta * store.pagesPerScreen, 'book-gesture')
}

const {
    zoomScale,
    isZoomed,
    zoomTransformStyle,
    resetZoom,
    onTouchStart: onBookTouchStart,
    onTouchMove,
    onTouchEnd: onBookTouchEnd,
    onTouchCancel,
    shouldSuppressClick,
    handleCenterTouchTap,
} = useBookTouchInteraction({
    containerRef: bookViewRef,
    onHorizontalSwipe: (dx: number) => {
        if (store.bookDirection === 0) {
            turnSpread(dx > 0 ? 1 : -1)
        } else {
            turnSpread(dx < 0 ? 1 : -1)
        }
    },
})

let lastTouchAt = 0

function onTouchStart(e: TouchEvent) {
    lastTouchAt = performance.now()
    onBookTouchStart(e)
}

function onTouchEnd(e: TouchEvent) {
    lastTouchAt = performance.now()
    onBookTouchEnd(e)
}

function pageContainerStyle(page: BookPageDisplayParam): StyleValue {
    return {
        width: page.width + 'px',
        height: page.height + 'px',
        top: page.top + 'px',
        right: page.right + 'px',
        zIndex: store.pageCount - page.pageIndex,
    }
}

function spreadStyle(spreadIndex: number): StyleValue {
    return {
        zIndex: spreadIndex === curSpreadIndex.value ? 2 : 1,
        pointerEvents: spreadIndex === curSpreadIndex.value ? 'auto' : 'none',
    }
}

function getPagePositionRight(pageWidth: number, pageScreenIndex: number): number {
    let rightPadding = (computedAlbumViewportWidth.value - pageWidth * store.pagesPerScreen) / 2
    let nums = pageScreenIndex
    if (store.bookDirection == 1) {
        nums = store.pagesPerScreen - nums - 1
    }
    return rightPadding + nums * pageWidth
}

function calcScreenPageSize(screen: number[]): BookPageDisplayParam[] {
    let result: BookPageDisplayParam[] = []
    if (screen.length === 0) {
        return result
    }
    // calculate page size per screen
    let maxPageRatio = screen.reduce((max, index) => {
        let val = index >= 0 && index < store.pageCount
            ? storeAction.getImgPageHeightOfWidth(index)
            : getBookCoverPlaceholderHeightOfWidth()
        if (val > max) {
            return val
        }
        return max
    }, 0)
    let pagesRatio = maxPageRatio / screen.length // assume all the widths of each page are 1
    let width = 0
    if (pagesRatio >= computedAlbumViewportRatio.value) {
        width = computedAlbumViewportHeight.value / maxPageRatio
    } else {
        width = computedAlbumViewportWidth.value / screen.length
    }
    for (let i = 0; i < screen.length; i++) {
        let pageIndex = <number>screen[i]
        let heightOfWidth = pageIndex >= 0 && pageIndex < store.pageCount
            ? storeAction.getImgPageHeightOfWidth(pageIndex)
            : getBookCoverPlaceholderHeightOfWidth()
        let height = width * heightOfWidth
        let top = computedAlbumViewportHeight.value / 2 - height / 2
        if (store.showTopBar && !computedIsMobileViewport.value) {
            top += store.topBarHeight
        }
        result.push({
            pageIndex: pageIndex,
            height: height,
            width: width,
            top: top,
            right: getPagePositionRight(width, i),
        })
    }
    return result
}

const cachedBookSpreadList = computed(() => {
    const spreads = buildBookSpreads({
        pageCount: store.pageCount,
        pagesPerScreen: store.pagesPerScreen,
        isChangeOddEven: store.isChangeOddEven,
    })
    const currentSpreadIndex = findBookSpreadIndexByPage(spreads, store.curViewIndex)
    const preloadSpreadNum = Math.max(1, Math.ceil(store.loadNum / Math.max(1, store.pagesPerScreen)))
    const minSpreadIndex = Math.max(0, currentSpreadIndex - preloadSpreadNum)
    const maxSpreadIndex = Math.min(spreads.length - 1, currentSpreadIndex + preloadSpreadNum)

    const result: Array<{
        spreadIndex: number,
        pageList: BookPageDisplayParam[],
    }> = []
    for (let spreadIndex = minSpreadIndex; spreadIndex <= maxSpreadIndex; spreadIndex++) {
        const spread = spreads[spreadIndex]
        result.push({
            spreadIndex,
            pageList: calcScreenPageSize(spread),
        })
    }
    if (!result.some(item => item.spreadIndex === currentSpreadIndex)) {
        const activeSpread = spreads[currentSpreadIndex] || []
        result.unshift({
            spreadIndex: currentSpreadIndex,
            pageList: calcScreenPageSize(activeSpread),
        })
    }
    return result
})

const bookSpreads = computed(() => {
    return buildBookSpreads({
        pageCount: store.pageCount,
        pagesPerScreen: store.pagesPerScreen,
        isChangeOddEven: store.isChangeOddEven,
    })
})

const curSpreadIndex = computed(() => {
    return findBookSpreadIndexByPage(bookSpreads.value, store.curViewIndex)
})

const spreadPageSum = computed(() => {
    return bookSpreads.value.length
})

watch(curSpreadIndex, () => {
    resetZoom()
})

watch(() => store.readingMode, () => {
    resetZoom()
})

function selectSpreadIndex(spreadIndex: number) {
    const targetSpread = bookSpreads.value[spreadIndex]
    const targetPageIndex = pickBookSpreadAnchorPage(targetSpread, store.curViewIndex)
    storeAction.setCurViewIndex(targetPageIndex, 'book-pagination')
}

const isForwardMove = computed(() => store.flipDirection === 0)
const moveContentLeft = computed(() => {
    const ltr = store.bookDirection === 1
    return ltr ? isForwardMove.value : !isForwardMove.value
})

const bookTransitionName = computed(() => {
    if (store.pageTurnAnimationMode === 'none') {
        return 'screen-none'
    }
    if (store.pageTurnAnimationMode === 'slide') {
        return moveContentLeft.value ? 'screen-slide-left' : 'screen-slide-right'
    }
    return moveContentLeft.value ? 'screen-flip' : 'screen-flip-reverse'
})

function onClickBg(e: MouseEvent) {
    if (shouldSuppressClick()) {
        return
    }
    const rect = bookViewRef.value?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) {
        return
    }
    const isTouchSource =
        !isDesktopPointer.value ||
        (e as PointerEvent).pointerType === 'touch' ||
        performance.now() - lastTouchAt < 500

    if (isZoomed.value) {
        if (isTouchSource) {
            handleCenterTouchTap(e.clientX, e.clientY, rect, () => {
                storeAction.toggleShowTopBar()
            })
        } else {
            storeAction.toggleShowTopBar()
        }
        return
    }

    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height

    if (nx < 0.28) {
        turnSpread(store.bookDirection === 0 ? 1 : -1)
        return
    }
    if (nx > 0.72) {
        turnSpread(store.bookDirection === 0 ? -1 : 1)
        return
    }
    if (ny < 0.24) {
        turnSpread(-1)
        return
    }
    if (ny > 0.76) {
        turnSpread(1)
        return
    }

    if (isTouchSource) {
        handleCenterTouchTap(e.clientX, e.clientY, rect, () => {
            storeAction.toggleShowTopBar()
        })
        return
    }
    storeAction.toggleShowTopBar()
}
</script>

<style lang="scss" scoped>
@import '../style/_responsive';
@import '../style/_variables';

.album-book-view {
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    height: 100%;
    width: 100%;
    touch-action: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;

    > .book-zoom-stage {
        position: relative;
        width: 100%;
        height: 100%;
        transform-style: preserve-3d;

        > .book-spread {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            transform-style: preserve-3d;

            > .book-page-container {
                user-select: none;
                position: absolute;
                box-sizing: border-box;
                box-shadow: 0px 19px 10px -8px rgba(0,0,0,0.35);
                overflow: visible;

                &:hover {
                    z-index: 13050 !important;
                }
            }
        }
    }

    > .reset-zoom-pill {
        position: absolute;
        top: calc(10px + var(--ehunter-safe-top, 0px));
        left: calc(10px + var(--ehunter-safe-left, 0px));
        z-index: 12050;
        height: 24px;
        padding: 0 10px;
        border-radius: 5px;
        border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.18));
        background: var(--mj-hud-bg, rgba(32, 32, 32, 0.84));
        -webkit-backdrop-filter: var(--mj-blur);
        backdrop-filter: var(--mj-blur);
        color: #ffffff;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
    }

    &.mode-realistic {
        > .book-zoom-stage {
            perspective: 1800px;
            perspective-origin: 50% 50%;

            > .book-spread {
                backface-visibility: hidden;
                will-change: transform, opacity;
                overflow: visible;
                --curl-before-opacity: 0;
                --curl-after-opacity: 0;
                --curl-before-transform: translateX(0) scaleX(1);
                --curl-after-transform: translateX(0) scaleX(1);

                &::before,
                &::after {
                    content: '';
                    position: absolute;
                    inset: -2% -1%;
                    pointer-events: none;
                    opacity: var(--curl-before-opacity);
                    transition: opacity .36s ease, transform .36s cubic-bezier(0.22, 0.61, 0.36, 1);
                }

                // page curl highlight
                &::before {
                    background: radial-gradient(
                        120% 85% at 52% 50%,
                        rgba(255, 255, 255, 0.32) 0%,
                        rgba(255, 255, 255, 0.12) 26%,
                        rgba(255, 255, 255, 0.02) 62%,
                        rgba(255, 255, 255, 0) 100%
                    );
                    mix-blend-mode: screen;
                }

                // inner fold shadow near spine
                &::after {
                    background: linear-gradient(
                        90deg,
                        rgba(0, 0, 0, 0.34) 0%,
                        rgba(0, 0, 0, 0.16) 14%,
                        rgba(0, 0, 0, 0.06) 30%,
                        rgba(0, 0, 0, 0) 55%
                    );
                    opacity: var(--curl-after-opacity);
                    transform: var(--curl-after-transform);
                }

                &::before {
                    transform: var(--curl-before-transform);
                }

                > .book-page-container {
                    overflow: visible;

                    &::after {
                        content: '';
                        position: absolute;
                        inset: 0;
                        pointer-events: none;
                        background: linear-gradient(
                            90deg,
                            rgba(0, 0, 0, 0.16) 0%,
                            rgba(0, 0, 0, 0.04) 18%,
                            rgba(255, 255, 255, 0) 60%
                        );
                        opacity: 0.35;
                    }
                }
            }
        }
    }

    &.mode-slide {
        > .book-zoom-stage > .book-spread {
            will-change: transform, opacity;
            backface-visibility: hidden;
            box-shadow: 0 16px 26px -14px rgba(0, 0, 0, 0.38);
        }
    }

    > .bottom-pagination {
        position: absolute;
        bottom: 5%;
        left: 50%;
        transform: translateX(-50%);
        background: $book_view_pagination_bg;
        border-radius: 6px;
        opacity: 0.68;
        box-shadow: 1px 1px 8px 1px rgba(0, 0, 0, 0.25);
        transition: all 0.3s ease;
        z-index: 12000;

        &:hover {
            opacity: 1;
        }
    }
}

.action-panel {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 10000;
    opacity: 0.5;
    display: none;
    background-color: black;
    pointer-events: none;

    .next {
        position: absolute;
        left: 0;
        right: 0;
        height: 30%;
        bottom: 0;
        background-color: red;
        pointer-events: none;
    }
    .pre {
        position: absolute;
        left: 0;
        right: 0;
        height: 30%;
        top: 0;
        background-color: green;
        pointer-events: none;
    }
    .setting {
        position: absolute;
        left: 0;
        right: 0;
        height: 40%;
        top: 50%;
        transform: translateY(-50%);
        background-color: purple;
        pointer-events: none;
    }
}

// transition styles
.screen-flip-enter-active {
    transform-origin: right center;
    transition: transform .36s cubic-bezier(0.22, 0.61, 0.36, 1), opacity .36s ease;
}
.screen-flip-leave-active {
    transform-origin: left center;
    transition: transform .36s cubic-bezier(0.22, 0.61, 0.36, 1), opacity .36s ease;
}
.screen-flip-enter-from {
    transform-origin: right center;
    transform: translate3d(10%, 0, 0) rotateY(66deg) rotateX(3.2deg) skewY(-2.4deg) scale(0.95, 0.98);
    opacity: 0.64;
    --curl-before-opacity: 0.62;
    --curl-after-opacity: 0.72;
    --curl-before-transform: translateX(-3.2%) scaleX(0.9);
    --curl-after-transform: translateX(-2.2%) scaleX(1.12);
}

.screen-flip-leave-to {
    transform-origin: left center;
    transform: translate3d(-16%, 0, 0) rotateY(-80deg) rotateX(-2.8deg) skewY(2.6deg) scale(0.91, 0.97);
    opacity: 0;
    --curl-before-opacity: 0.78;
    --curl-after-opacity: 0.82;
    --curl-before-transform: translateX(5.2%) scaleX(1.16);
    --curl-after-transform: translateX(3.8%) scaleX(1.24);
}

.screen-flip-reverse-enter-active {
    transform-origin: left center;
    transition: transform .36s cubic-bezier(0.22, 0.61, 0.36, 1), opacity .36s ease;
}
.screen-flip-reverse-leave-active {
    transform-origin: right center;
    transition: transform .36s cubic-bezier(0.22, 0.61, 0.36, 1), opacity .36s ease;
}
.screen-flip-reverse-enter-from {
    transform-origin: left center;
    transform: translate3d(-10%, 0, 0) rotateY(-66deg) rotateX(-3.2deg) skewY(2.4deg) scale(0.95, 0.98);
    opacity: 0.64;
    --curl-before-opacity: 0.62;
    --curl-after-opacity: 0.72;
    --curl-before-transform: translateX(3.2%) scaleX(-0.9);
    --curl-after-transform: translateX(2.2%) scaleX(-1.12);
}

.screen-flip-reverse-leave-to {
    transform-origin: right center;
    transform: translate3d(16%, 0, 0) rotateY(80deg) rotateX(2.8deg) skewY(-2.6deg) scale(0.91, 0.97);
    opacity: 0;
    --curl-before-opacity: 0.78;
    --curl-after-opacity: 0.82;
    --curl-before-transform: translateX(-5.2%) scaleX(-1.16);
    --curl-after-transform: translateX(-3.8%) scaleX(-1.24);
}

.screen-slide-left-enter-active,
.screen-slide-left-leave-active,
.screen-slide-right-enter-active,
.screen-slide-right-leave-active {
    transition: transform .28s cubic-bezier(0.22, 0.74, 0.2, 1), opacity .28s ease;
}

.screen-slide-left-enter-from {
    transform: translate3d(100%, 0, 0);
    opacity: 0.96;
}

.screen-slide-left-leave-to {
    transform: translate3d(-100%, 0, 0);
    opacity: 0;
}

.screen-slide-right-enter-from {
    transform: translate3d(-100%, 0, 0);
    opacity: 0.96;
}

.screen-slide-right-leave-to {
    transform: translate3d(100%, 0, 0);
    opacity: 0;
}

.screen-none-enter-active,
.screen-none-leave-active {
    transition-duration: 0s;
}

.screen-none-enter-from,
.screen-none-leave-to {
    opacity: 1;
    transform: none;
}
</style>
