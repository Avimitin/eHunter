<template>
    <nav :class="['top-bar', { 'is-mobile-hud': computedIsMobileViewport }]">
        <div class="float-content" :class="{ compact: !store.showTopBar }">
            <div class="more-button-wrapper">
                <CircleIconButton class="button tips tips-left tips-down" icon-type="more"
                    :title-content="i18n.more" @click="toggleMoreMenu" size="normal"/>
                <MoreMenuPopover 
                    :active="showMoreMenu"
                    @close="showMoreMenu = false"
                    @more-settings="storeAction.openMoreSettingsDialog()"
                    @quick-preview="storeAction.openThumbExpandDialog()"
                    @download="storeAction.openDownloadConfirmDialog()" />
            </div>
            <CircleIconButton class="button tips tips-left tips-down" icon-type="menu"
                :title-content="i18n.toggleTopBar" :rotate="store.showTopBar" @click="storeAction.toggleShowTopBar()" size="normal"/>
            <CircleIconButton class="button tips tips-left tips-down" icon-type="close"
                :title-content="i18n.backToDetail" @click="closeEHunter" size="normal"/>
        </div>
        <div :class="['top-bar-strip', { hide: !store.showTopBar }]">
            <div v-if="computedIsMobileViewport" class="mobile-hud-header">
                <button
                    type="button"
                    class="mj-tb-btn mobile-exit-btn"
                    :title="i18n.backToDetail"
                    @click="closeEHunter">
                    ‹ {{ i18n.exitReader }}
                </button>
                <span class="mobile-album-title" :title="store.albumTitle">{{ store.albumTitle || 'eHunter' }}</span>
            </div>
            <div v-else class="inner-content">
                <div class="item" v-for="field in topBarFields" :key="field.id"
                    :class="{ 'less-margin': field.id === 'lang' }">
                    <span
                        class="label tips tips-down tips-right"
                        :title-content="field.tipI18nKey ? i18n[field.tipI18nKey] : ''">
                        {{ i18n[field.labelI18nKey] }}:
                    </span>
                    <DropOption
                        v-if="field.control === 'drop'"
                        :list="getDropList(field.id)"
                        :cur-val="getFieldValue(field.id)"
                        :format-cur-val-by-list="true"
                        :use-abbr-name="!!field.useAbbrName"
                        @change="(val) => handleFieldChange(field.id, val)" />
                    <NumDropOption
                        v-else-if="field.control === 'num'"
                        :quick-options="getNumList(field.id)"
                        :cur-val="getFieldValue(field.id)"
                        :suffix="getNumSuffix(field.id)"
                        :min="field.min || 0"
                        :max="field.max || 999"
                        :is-float="!!field.isFloat"
                        @change="(val) => handleFieldChange(field.id, val)" />
                    <SimpleSwitch
                        v-else-if="field.control === 'switch'"
                        :active="!!getFieldValue(field.id)"
                        @change="(val) => handleFieldChange(field.id, val)" />
                </div>
            </div>
            <div class="float-spacer" aria-hidden="true"></div>
        </div>
        <MoreSettingsDialog />
        <DownloadConfirmDialog />
    </nav>
</template>

<script setup lang="ts">
/// <reference types="vite-svg-loader" />
import DropOption from './widget/DropOption.vue'
import NumDropOption from './widget/NumDropOption.vue'
import SimpleSwitch from './widget/SimpleSwitch.vue'
import CircleIconButton from './widget/CircleIconButton.vue'
import MoreMenuPopover from './widget/MoreMenuPopover.vue'
import { i18n } from '../store/i18n'
import { store, storeAction, computedVisibleQuickSettingIds, computedIsMobileViewport, settingFieldMap } from '../store/app'
import MoreSettingsDialog from './MoreSettingsDialog.vue'
import DownloadConfirmDialog from './dialog/DownloadConfirmDialog.vue'
import { computed, ref } from 'vue'
import { getFieldValue, setFieldValue, getDropList, getNumList, getNumSuffix } from '../store/settingFieldRuntime'

const emit = defineEmits(['closeEHunter'])

const showMoreMenu = ref(false)

const topBarFields = computed(() => {
    return computedVisibleQuickSettingIds.value
        .map(id => settingFieldMap[id])
        .filter((field): field is NonNullable<typeof field> => !!field)
        .filter(field => {
            if (!field.showInTopBar) {
                return false
            }
            if (field.modeScope === 'scroll-only' && store.readingMode !== 0) {
                return false
            }
            if (field.modeScope === 'book-only' && store.readingMode !== 1) {
                return false
            }
            if (field.requireThumbSupportInTopBar && !store.isSupportThumbView) {
                return false
            }
            return true
        })
})

function handleFieldChange(id: string, val: any) {
    setFieldValue(id, val)
}

function toggleMoreMenu() {
    showMoreMenu.value = !showMoreMenu.value
}

function closeEHunter() {
    emit('closeEHunter')
}
</script>

<style lang="scss" scoped>
@import '../style/_responsive';
@import '../style/_variables';

div {
    display: flex;
    flex-direction: row;
}

.top-bar {
    width: 100%;
    padding: 0;
    margin: 0;
    background: transparent;
    position: relative;
    display: flex;
    flex-direction: row;
    pointer-events: none;

    >.float-content {
        position: absolute;
        top: var(--ehunter-safe-top, 0px);
        right: 0;
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        padding-right: calc(10px + var(--ehunter-safe-right, 0px));
        z-index: 20000;
        height: v-bind('store.topBarHeight+"px"');
        pointer-events: auto;
        transition: opacity 0.22s ease;

        >.more-button-wrapper {
            position: relative;
            display: flex;
            flex-direction: row;
            align-items: center;
        }
    }

    >.top-bar-strip {
        flex-grow: 1;
        min-width: 0;
        background: var(--mj-mat-titlebar, rgba(48, 48, 48, 0.88));
        -webkit-backdrop-filter: var(--mj-blur);
        backdrop-filter: var(--mj-blur);
        border-bottom: 1px solid var(--mj-separator, rgba(255, 255, 255, 0.1));
        height: v-bind('store.topBarHeight + "px"');
        padding-top: var(--ehunter-safe-top, 0px);
        box-sizing: content-box;
        display: flex;
        flex-direction: row;
        align-items: center;
        transition: transform 0.24s cubic-bezier(0.25, 0.1, 0.25, 1), opacity 0.2s ease;
        pointer-events: auto;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);

        &.hide {
            transform: translateY(-105%);
            opacity: 0;
            pointer-events: none;
        }

        >.mobile-hud-header {
            flex: 1;
            min-width: 0;
            height: 100%;
            padding-left: calc(8px + var(--ehunter-safe-left, 0px));
            padding-right: 6px;
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 8px;

            > .mobile-exit-btn {
                height: 30px;
                padding: 0 9px;
                flex-shrink: 0;
                font-size: 12px;
                font-weight: 500;
            }

            > .mobile-album-title {
                flex: 1;
                min-width: 0;
                font: 600 12.5px/1.2 var(--mj-font);
                color: var(--mj-label);
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
        }

        >.inner-content {
            color: var(--mj-label, rgba(255, 255, 255, 0.85));
            flex: 1;
            min-width: 0;
            height: 100%;
            font-size: 12px;
            padding-left: calc(8px + var(--ehunter-safe-left, 0px));
            padding-right: 18px;
            display: flex;
            flex-direction: row;
            align-items: center;
            overflow-x: auto;
            overflow-y: hidden;
            scrollbar-width: none;
            -webkit-overflow-scrolling: touch;
            -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 16px), transparent 100%);
            mask-image: linear-gradient(to right, #000 calc(100% - 16px), transparent 100%);

            &::-webkit-scrollbar {
                display: none;
            }

            >.item {
                margin-left: 12px;
                position: relative;
                height: 34px;
                flex-shrink: 0;
                display: flex;
                flex-direction: row;
                align-items: center;

                &:first-child {
                    margin-left: 4px;
                }

                &.less-margin {
                    margin-left: 8px;
                }

                >.label {
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    font-size: 12px;
                    color: var(--mj-label-2, rgba(255, 255, 255, 0.55));
                    margin: auto 0;
                    white-space: nowrap;
                    cursor: default;
                }
            }
        }

        >.float-spacer {
            width: calc(122px + var(--ehunter-safe-right, 0px));
            height: 100%;
            flex-shrink: 0;
        }
    }

    &.is-mobile-hud {
        height: 0;
        overflow: visible;

        >.float-content {
            transform: translateY(-130%);
            opacity: 0;
            pointer-events: none;
        }

        >.top-bar-strip {
            transform: translateY(-130%);
            opacity: 0;
            pointer-events: none;
        }
    }
}

@media only screen and (max-width: 767px) {
    .top-bar {
        >.float-content {
            gap: 8px;
            padding-right: calc(8px + var(--ehunter-safe-right, 0px));

            &.compact {
                opacity: 0.72;
            }
        }

        >.top-bar-strip {
            >.inner-content {
                >.item {
                    margin-left: 12px;
                }
            }

            >.float-spacer {
                width: calc(136px + var(--ehunter-safe-right, 0px));
            }
        }
    }
}
</style>
