<template>
    <teleport :to="teleportTarget">
        <transition name="slow-opacity-fade" appear>
            <div v-if="store.showThumbExpandDialog" class="thumb-expand-modal" @click.self="onClose">
                <section class="panel" @click.stop>
                    <header class="modal-header">
                        <h3>
                            <span>{{ i18n.quickPreview }}</span>
                            <span class="page-summary">{{ `${store.curViewIndex + 1} / ${store.pageCount}` }}</span>
                        </h3>
                        <button class="close-btn" type="button" :aria-label="i18n.cancel" @click="onClose">×</button>
                    </header>
                    <div ref="gridWrapRef" class="grid-wrap" :class="{ distributed: shouldDistributeItems }">
                        <button
                            v-for="item in segmentItems"
                            :key="item.pageNumber"
                            type="button"
                            class="thumb-item"
                            :class="{ active: item.pageNumber - 1 === store.curViewIndex }"
                            @click="onSelectPage(item.pageNumber)">
                            <div class="thumb-frame" :class="{ error: item.renderState === 'error' }">
                                <ThumbView :thumb-info="item.thumbInfo" :fallback-text="i18n.loadingFailed" />
                            </div>
                            <div class="page-label">{{ item.pageNumber }}</div>
                        </button>
                    </div>
                    <footer class="pager-row">
                        <Pagination :cur-index="segmentIndex" :page-sum="segmentCount" @change="onSegmentChange" />
                    </footer>
                </section>
            </div>
        </transition>
    </teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { i18n } from '../../store/i18n'
import { store, storeAction } from '../../store/app'
import {
    buildThumbExpandItems,
    clampThumbExpandSegmentIndex,
    getThumbExpandSegmentByPage,
    getThumbExpandSegmentCount,
} from '../../model/thumbExpand'
import Pagination from '../widget/Pagination.vue'
import ThumbView from '../ThumbView.vue'

const teleportTarget = computed(() => {
    if (typeof document !== 'undefined' && document.querySelector('.ehunter-app')) {
        return '.ehunter-app'
    }
    return 'body'
})

const segmentCount = computed(() => {
    return getThumbExpandSegmentCount(store.pageCount)
})

const segmentIndex = computed(() => {
    return clampThumbExpandSegmentIndex(store.thumbExpandSegmentIndex, store.pageCount)
})

const segmentItems = computed(() => {
    return buildThumbExpandItems(store.thumbInfos, store.pageCount, segmentIndex.value)
})

const gridWrapRef = ref<HTMLElement | null>(null)
const gridColumns = ref(1)

const shouldDistributeItems = computed(() => {
    return segmentItems.value.length > Math.max(1, gridColumns.value)
})

const emit = defineEmits<{
    (e: 'select-page', pageNumber: number): void
}>()

watch(() => store.showThumbExpandDialog, async (open) => {
    if (open) {
        storeAction.setThumbExpandSegmentIndex(getThumbExpandSegmentByPage(store.curViewIndex))
        await nextTick()
        updateGridColumns()
        scrollToCurrentPage()
    }
})

watch(segmentItems, async () => {
    if (!store.showThumbExpandDialog) {
        return
    }
    await nextTick()
    updateGridColumns()
})

onMounted(() => {
    window.addEventListener('resize', updateGridColumns)
})

onBeforeUnmount(() => {
    window.removeEventListener('resize', updateGridColumns)
})

function updateGridColumns() {
    const grid = gridWrapRef.value
    if (!grid) {
        gridColumns.value = 1
        return
    }
    const columns = getComputedStyle(grid).gridTemplateColumns
    const count = columns
        .split(' ')
        .map(i => i.trim())
        .filter(Boolean)
        .length
    gridColumns.value = Math.max(1, count)
}

function scrollToCurrentPage() {
    const grid = gridWrapRef.value
    if (!grid) {
        return
    }
    const activeItem = grid.querySelector<HTMLElement>('.thumb-item.active')
    if (!activeItem) {
        return
    }
    activeItem.scrollIntoView({
        behavior: 'auto',
        block: 'center',
        inline: 'center',
    })
}

function onClose() {
    storeAction.closeThumbExpandDialog()
}

function onSegmentChange(next: number) {
    storeAction.setThumbExpandSegmentIndex(Number(next))
}

function onSelectPage(pageNumber: number) {
    emit('select-page', pageNumber)
}
</script>

<style lang="scss" scoped>
@import '../../style/_responsive';
@import '../../style/_variables';

.thumb-expand-modal {
    position: fixed;
    inset: 0;
    z-index: 10024;
    background:
        radial-gradient(1400px 800px at 15% 10%, rgba(99, 152, 255, 0.18), rgba(99, 152, 255, 0) 60%),
        radial-gradient(1200px 700px at 88% 92%, rgba(82, 205, 186, 0.15), rgba(82, 205, 186, 0) 58%),
        $thumb_expand_modal_overlay_bg;
    backdrop-filter: blur(8px);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    padding: 24px;

    > .panel {
        position: relative;
        width: min(1200px, 100%);
        max-height: min(90dvh, 900px);
        min-height: min(76dvh, 720px);
        border-radius: var(--mj-radius-window, 5px);

        @include responsive($breakpoint-xxl) {
            width: min(1400px, 100%);
        }

        background: var(--mj-window-bg, #323232);
        box-shadow: var(--mj-window-shadow);
        border: 0.5px solid var(--mj-separator, rgba(255, 255, 255, 0.14));
        color: var(--mj-label);
        display: flex;
        flex-direction: column;
        overflow: hidden;

        > .modal-header {
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            border-bottom: 1px solid var(--mj-separator);
            background: var(--mj-mat-titlebar);
            flex-shrink: 0;

            > h3 {
                margin: 0;
                display: flex;
                flex-direction: row;
                align-items: center;
                gap: 8px;
                font-size: 13px;
                font-weight: 700;
                color: var(--mj-label);

                > .page-summary {
                    font-size: 11px;
                    font-weight: 500;
                    font-variant-numeric: tabular-nums;
                    color: var(--mj-label-2);
                    background: var(--mj-fill);
                    border: 0.5px solid var(--mj-separator);
                    border-radius: 4px;
                    padding: 1px 6px;
                }
            }

            > .close-btn {
                width: 24px;
                height: 24px;
                border-radius: 5px;
                border: 0.5px solid var(--mj-control-border);
                color: var(--mj-label);
                background: var(--mj-control-bg);
                cursor: pointer;
                font-size: 15px;
                line-height: 1;
                display: flex;
                flex-direction: row;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;

                &:hover {
                    background: var(--mj-fill-strong);
                }
            }
        }

        > .grid-wrap {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            overflow-x: hidden;
            -webkit-overflow-scrolling: touch;
            padding: 10px;
            background: var(--mj-content-bg);
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
            gap: 8px;
            justify-content: stretch;
            align-content: start;

            > .thumb-item {
                height: auto;
                min-width: 0;
                border: 0.5px solid var(--mj-separator);
                border-radius: 4px;
                background: var(--mj-row-bg);
                display: flex;
                flex-direction: column;
                align-items: stretch;
                justify-content: flex-start;
                padding: 4px;
                gap: 4px;
                cursor: pointer;

                &:hover {
                    border-color: var(--mj-accent);
                }

                &.active {
                    border-color: var(--mj-accent);
                    box-shadow: 0 0 0 1px var(--mj-accent);
                    background: var(--mj-fill);
                }

                > .thumb-frame {
                    width: 100%;
                    aspect-ratio: 100 / 144;
                    border-radius: 2px;
                    overflow: hidden;
                    background: var(--mj-under-page-bg);
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    justify-content: center;

                    &.error {
                        border: 1px dashed var(--mj-separator);
                    }

                    > :deep(.thumb-view) {
                        width: 100%;
                        height: 100%;

                        .thumb-fallback {
                            font-size: 11px;
                            color: var(--mj-label-2);
                        }
                    }
                }

                > .page-label {
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    justify-content: center;
                    height: 18px;
                    border-radius: 3px;
                    font-size: 10.5px;
                    font-family: var(--mj-font-mono);
                    font-weight: 500;
                    color: var(--mj-label-2);
                    background: var(--mj-row-alt-bg);
                }

                &.active > .page-label {
                    background: var(--mj-selection-bg);
                    color: var(--mj-accent-fg);
                    font-weight: 600;
                }
            }
        }

        > .pager-row {
            display: flex;
            flex-direction: row;
            justify-content: center;
            align-items: center;
            border-top: 1px solid var(--mj-separator);
            padding: 8px 12px;
            background: var(--mj-mat-titlebar);
            flex-shrink: 0;
        }
    }
}

@media only screen and (max-width: 1023px) {
    .thumb-expand-modal {
        padding: 14px;

        > .panel {
            min-height: 0;

            > .grid-wrap {
                padding: 14px;
                gap: 10px;
            }
        }
    }
}

@media only screen and (max-width: 767px) {
    .thumb-expand-modal {
        padding: 0;

        > .panel {
            width: 100%;
            height: 100dvh;
            max-height: none;
            min-height: 0;
            border-radius: 0;
            padding-top: var(--ehunter-safe-top, 0px);
            box-sizing: border-box;

            > .modal-header {
                padding: 10px calc(12px + var(--ehunter-safe-right, 0px)) 10px calc(14px + var(--ehunter-safe-left, 0px));
            }

            > .grid-wrap {
                padding: 12px;
                gap: 10px;
                grid-template-columns: repeat(3, minmax(0, 1fr));

                > .thumb-item {
                    padding: 6px;
                    gap: 6px;

                    > .page-label {
                        height: 22px;
                        font-size: 11px;
                    }
                }
            }

            > .pager-row {
                padding: 10px 12px calc(12px + var(--ehunter-safe-bottom, 0px));
            }
        }
    }
}

@media only screen and (min-width: 576px) and (max-width: 767px) {
    .thumb-expand-modal > .panel > .grid-wrap {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}

@media only screen and (max-width: 359px) {
    .thumb-expand-modal > .panel > .grid-wrap {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}
</style>
