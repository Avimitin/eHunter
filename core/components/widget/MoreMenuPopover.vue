<template>
    <Popover :active="active" :custom-style="{ 'margin-left': '7px', 'margin-top': '4px' }" @close="$emit('close')">
        <div class="options no-select">
            <div class="item" @click="handleMoreSettings">
                <span>{{ i18n.moreSettings }}</span>
            </div>
            <div class="item" @click="handleQuickPreview">
                <span>{{ i18n.quickPreview }}</span>
            </div>
            <div class="item" @click="handleDownload">
                <span>{{ i18n.download }}</span>
            </div>
        </div>
    </Popover>
</template>

<script setup lang="ts">
import Popover from './Popover.vue'
import { i18n } from '../../store/i18n'

defineProps({
    active: Boolean,
})

const emit = defineEmits(['close', 'more-settings', 'quick-preview', 'download'])

function handleMoreSettings() {
    emit('more-settings')
    emit('close')
}

function handleQuickPreview() {
    emit('quick-preview')
    emit('close')
}

function handleDownload() {
    emit('download')
    emit('close')
}
</script>

<style lang="scss" scoped>
@import '../../style/_responsive';
@import '../../style/_variables';

div {
    display: flex;
}

.options {
    flex-direction: column;
    font-size: 13px;
    padding: 4px 0;

    > .item {
        white-space: nowrap;
        color: var(--mj-menu-label, rgba(255, 255, 255, 0.85));
        padding: 5px 14px;
        min-height: 24px;
        min-width: 96px;
        display: flex;
        flex-direction: row;
        align-items: center;

        @media (pointer: coarse) {
            min-height: 32px;
        }

        &:hover {
            cursor: pointer;
            background: var(--mj-selection-bg, #58585d);
            color: var(--mj-accent-fg, #ffffff);
        }
    }
}
</style>
