<template>
    <div class="album-scroll-view" @click.self="onPageTap">
        <div class="preload">
            <div class="preload-item" v-for="i of computedVolPreloadPageIndexList" :key="`preload-${i}`">
                <PageView :active="true" :index="i" />
            </div>
        </div>
        <!-- scroll view -->
        <awesome-scroll-view
            ref="scrollView"
            class="scroll-view"
            v-if="store.imgPageInfos && store.imgPageInfos.length > 0"
            :on-scroll="onScrollLive"
            :on-scroll-stopped="onScrollStopped"
            @topIn="handleTopIn"
            :listen-scroll="true"
            @topLeave="handleTopLeave">
            <h1 @click="onPageTap">{{ store.albumTitle }}</h1>
            <Pagination v-if="computedVolumeSum > 1" class="top-pagination" :cur-index="computedCurVolNo - 1"
                :page-sum="computedVolumeSum" @change="selectVol" />
            <div class="page-container" ref="pageContainers" v-for="i of computedVolPageIndexList"
                :key="i"
                :style="{ 'width': `${store.widthScale}%`, 'padding-bottom': `${store.widthScale * storeAction.getImgPageHeightOfWidth(i)}%`, 'margin': `${store.scrollPageMargin}px auto` }">
                <PageView :index="i" :active="nearbyIndexList.indexOf(i) > -1" @click-background="onPageTap" />
            </div>
            <Pagination v-if="computedVolumeSum > 1" class="bottom-pagination" :cur-index="computedCurVolNo - 1"
                :page-sum="computedVolumeSum" @change="selectVol" />
        </awesome-scroll-view>
    </div>
</template>

<script setup lang="ts">
import AwesomeScrollView from './widget/AwesomeScrollView.vue'
import Pagination from './widget/Pagination.vue'
import PageView from './PageView.vue'
import {
    store,
    storeAction,
    computedVolIndex,
    computedVolFirstIndex,
    computedVolPageIndexList,
    computedVolumeSum,
    computedCurVolNo,
    computedVolPreloadPageIndexList,
    computedIsMobileViewport,
} from '../store/app'
import { ref, computed, watch, onMounted, nextTick, onUnmounted } from 'vue'

const updater = 'album_scroll_view'
const animationTime = 600
const scrollPosition = ref(0)
const scrollView: any = ref(null)
const pageContainers = ref<HTMLElement[] | null>(null)
let programmaticScrollUntil = 0
let mountScrollTimer: number | null = null

function handleTopIn() {
    if (!computedIsMobileViewport.value) {
        storeAction.setTopBar(true)
    }
}

function handleTopLeave() {
    if (!computedIsMobileViewport.value) {
        storeAction.setTopBar(false)
    }
}

function onPageTap() {
    if (computedIsMobileViewport.value) {
        storeAction.toggleShowTopBar()
    }
}

function onScrollLive(position: number) {
    if (performance.now() < programmaticScrollUntil) {
        return
    }
    scrollPosition.value = position
}

function onScrollStopped(position: number) {
    if (performance.now() < programmaticScrollUntil) {
        return
    }
    scrollPosition.value = position
}

// watch scrollPosition to calculate curIndex
watch(scrollPosition, () => {
    if (!pageContainers.value || pageContainers.value.length === 0) {
        return
    }
    const cons = [...pageContainers.value].sort((a, b) => a.offsetTop - b.offsetTop)
    const metrics = scrollView.value?.getClientSize?.() || { height: window.innerHeight, scrollHeight: 0 }
    const clientHeight = metrics.height || window.innerHeight
    const scrollHeight = metrics.scrollHeight || 0

    let volIndex = 0
    if (scrollPosition.value <= 16) {
        volIndex = 0
    } else if (scrollHeight > 0 && scrollPosition.value + clientHeight >= scrollHeight - 16) {
        volIndex = cons.length - 1
    } else {
        const readingLine = scrollPosition.value + clientHeight * 0.45
        let foundIndex = 0
        for (let i = 0; i < cons.length; i++) {
            if (cons[i].offsetTop <= readingLine) {
                foundIndex = i
            } else {
                break
            }
        }
        volIndex = foundIndex
    }

    const index = volIndex + computedVolFirstIndex.value
    if (index !== store.curViewIndex) {
        storeAction.setCurViewIndex(index, updater)
    }
})

async function scrollToCurIndex() {
    await nextTick()
    if (!pageContainers.value || !scrollView.value) {
        return
    }
    const duration = computedIsMobileViewport.value ? 320 : animationTime
    programmaticScrollUntil = performance.now() + duration + 120
    if (computedVolIndex.value == 0) {
        scrollView.value.scrollTo(0, duration)
        return
    }
    const cons = [...pageContainers.value].sort((a, b) => a.offsetTop - b.offsetTop)
    const target = cons[computedVolIndex.value]
    if (!target) {
        scrollView.value.scrollTo(0, duration)
        return
    }
    const topOffset = computedIsMobileViewport.value ? 16 : 100
    scrollView.value.scrollTo(
        Math.max(0, target.offsetTop - topOffset),
        duration
    )
}

onMounted(() => {
    mountScrollTimer = window.setTimeout(() => {
        mountScrollTimer = null
        scrollToCurIndex()
    }, 200)
})

onUnmounted(() => {
    if (mountScrollTimer !== null) {
        window.clearTimeout(mountScrollTimer)
        mountScrollTimer = null
    }
})

// return a indexes array. the index is index of page, determining the show of pages.
const nearbyIndexList = computed(() => {
    let start = store.curViewIndex - store.loadNum
    if (start < 0) {
        start = 0
    }
    let end = store.curViewIndex + store.loadNum
    if (end > store.pageCount - 1) {
        end = store.pageCount - 1
    }
    let result: number[] = []
    for (let i = start; i <= end; i++) {
        result.push(i)
    }
    return result
})

watch(() => store.curViewIndex, () => {
    // sync pagination
    if (store.curViewIndexUpdater !== updater) {
        scrollToCurIndex()
    }
})

function selectVol(volIndex: number) {
    storeAction.setCurViewIndex(volIndex * store.volumeSize, 'scroll_view_vol')
}
</script>

<style lang="scss" scoped>
@import '../style/_responsive';
@import '../style/_variables';

.album-scroll-view {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    height: 100%;
    width: 100%;

    >.preload {
        position: absolute;
        top: 0;
        left: 0;
        width: 200px;
        height: 144px;
        z-index: -10;
        opacity: 0;
        pointer-events: none;
        display: flex;
        flex-direction: row;

        .preload-item {
            width: 200px;
            height: 144px;
            position: relative;
        }
    }

    >.scroll-view {
        height: 100%;
        width: 100%;

        h1 {
            color: #c9cacf;
            padding: 10px 20px;
            font-size: 18px;
            text-align: center;
            margin-top: 60px;
            word-break: break-word;
        }

        >.top-pagination {
            margin-top: 15px;
            margin-bottom: 15px;
        }

        >.bottom-pagination {
            margin-top: 15px;
            margin-bottom: 30px;
        }

        .page-container {
            height: 0;
            position: relative;
            overflow-anchor: auto;

            &:first-of-type {
                margin-top: 35px;
            }

            &:last-of-type {
                margin-bottom: 35px;
            }
        }
    }
}

@media only screen and (max-width: 767px) {
    .album-scroll-view {
        >.scroll-view {
            h1 {
                font-size: 15px;
                margin-top: calc(14px + var(--ehunter-safe-top, 0px));
                padding: 8px 14px;
                line-height: 1.35;
            }

            .page-container:first-of-type {
                margin-top: 16px;
            }
        }
    }
}
</style>
