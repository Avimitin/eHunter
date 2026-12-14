<template>
    <div class="drop-option" @click="onSelect">
        <div class="text clickable no-select">{{ curValName }}</div>
        <DropDownIcon class="icon-drop-down clickable no-select" />
        <popover :active="active" :custom-style="{ 'margin-left': '7px', 'margin-top': '4px' }" @close="onClose">
            <div class="options no-select">
                <div
                    class="item"
                    :class="{ selected: item.val == curVal }"
                    v-for="(item, index) in list"
                    :key="item.name || item.i18nKey"
                    @click.stop="onClick(index)">
                    <span>{{ item.i18nKey ? i18n[item.i18nKey] : item.name }}</span>
                </div>
            </div>
        </popover>
    </div>
</template>

<script setup lang="ts">
import DropDownIcon from '../../assets/svg/drop_down.svg?component'
import Popover from './Popover.vue'
import { i18n } from '../../store/i18n'
import { ref, computed } from 'vue'

interface ListItem {
    name?: string
    abbrName?: string
    i18nKey?: string
    abbrI18nKey?: string
    val: string | number
}

const props = withDefaults(defineProps<{
    list: Array<ListItem>,
    curVal: string | number,
    formatCurValByList?: boolean,
    useAbbrName?: boolean,
}>(), {
    formatCurValByList: false,
    useAbbrName: false
})

const emit = defineEmits(['change'])

let active = ref(false)

function onSelect() {
    active.value = !active.value
}

function onClose() {
    active.value = false
}

function onClick(index) {
    active.value = false
    emit('change', props.list[index].val, index)
}

const curValName = computed(() => {
    if (props.formatCurValByList) {
        for (let item of props.list) {
            if (item.val == props.curVal) {
                if (props.useAbbrName && item.abbrI18nKey) {
                    return i18n.value[item.abbrI18nKey]
                }
                if (item.i18nKey) {
                    return i18n.value[item.i18nKey]
                }
                if (props.useAbbrName && item.abbrName) {
                    return item.abbrName
                }
                return item.name
            }
        }
    }
    return String(props.curVal)
})
</script>

<style lang="scss" scoped>
@import "../../style/_responsive";
@import "../../style/_variables";

div {
    display: flex;
}

.drop-option {
    position: relative;
    justify-content: center;
    align-items: center;
    overflow: visible;
    cursor: pointer;

    >.text {
        margin-left: 6px;
        height: 22px;
        padding: 0 7px;
        background: var(--mj-control-bg, rgba(255, 255, 255, 0.18));
        border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.14));
        border-radius: var(--mj-radius-control, 5px);
        box-shadow: var(--mj-control-shadow);
        white-space: nowrap;
        color: var(--mj-label, rgba(255, 255, 255, 0.85));
        font-size: 12px;
        display: flex;
        flex-direction: row;
        align-items: center;

        @media (pointer: coarse) {
            height: 30px;
            padding: 0 10px;
            font-size: 12.5px;
        }
    }

    >.icon-drop-down {
        fill: var(--mj-label-2, rgba(255, 255, 255, 0.6));
        height: 16px;
        width: 16px;
        margin-left: 2px;
    }
}

.options {
    display: flex;
    flex-direction: column;
    padding: 4px 0;

    >.item {
        white-space: nowrap;
        color: var(--mj-menu-label, rgba(255, 255, 255, 0.85));
        padding: 4px 12px;
        min-height: 24px;
        min-width: 64px;
        font-size: 12.5px;
        box-sizing: border-box;
        display: flex;
        flex-direction: row;
        align-items: center;

        @media (pointer: coarse) {
            min-height: 36px;
            padding: 6px 14px;
            font-size: 13px;
        }

        &.selected {
            font-weight: 600;
            background: var(--mj-fill, rgba(255, 255, 255, 0.08));
        }

        &:hover {
            cursor: pointer;
            background: var(--mj-selection-bg, #58585d);
            color: var(--mj-accent-fg, #ffffff);
        }
    }
}
</style>