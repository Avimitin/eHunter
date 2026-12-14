<template>
<div class="circle-icon-button" @click="$emit('click')" :class="{'big': size == 'big'}">
    <MenuIcon v-if="iconType == 'menu'" :class="{ rotate }"/>
    <CloseIcon v-if="iconType == 'close'" :class="{ rotate }"/>
    <ExpandIcon v-if="iconType == 'expand'" :class="{ rotate }"/>
    <LeftArrowIcon v-if="iconType == 'up_arrow'" class="rotate90"/>
    <AppsIcon v-if="iconType == 'apps'"/>
    <MoreVertIcon v-if="iconType == 'more_vert'"/>
    <MoreIcon v-if="iconType == 'more'"/>
    <EjectIcon v-if="iconType == 'eject'" :class="{ 'rotate180': !rotate }"/>
</div>
</template>

<script setup lang="ts">
/// <reference types="vite-svg-loader" />
import MenuIcon from '../../assets/svg/menu.svg?component'
import ExpandIcon from '../../assets/svg/expand.svg?component'
import CloseIcon from '../../assets/svg/close.svg?component'
import LeftArrowIcon from '../../assets/svg/left_arrow.svg?component'
import AppsIcon from '../../assets/svg/apps.svg?component'
import MoreVertIcon from '../../assets/svg/more_vert.svg?component'
import MoreIcon from '../../assets/svg/more.svg?component'
import EjectIcon from '../../assets/svg/eject.svg?component'

defineProps({
  iconType: String, // menu/close/expand/up_arrow/apps/more_vert/more/eject
  size: String, // normal, big
  rotate: {
    type: Boolean,
    default: true,
  },
})

defineEmits(['click'])
</script>

<style lang="scss" scoped>
@import "../../style/_responsive";
@import "../../style/_variables";

.circle-icon-button {
    height: 26px;
    width: 30px;
    display: flex;
    flex-direction: row;
    background: var(--mj-control-bg, rgba(255, 255, 255, 0.18));
    border: 0.5px solid var(--mj-control-border, rgba(255, 255, 255, 0.12));
    box-shadow: var(--mj-control-shadow);
    border-radius: var(--mj-radius-control, 5px);
    justify-content: center;
    align-items: center;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background 0.14s ease;
    &.big {
        height: 32px;
        width: 34px;
    }
    > svg {
        fill: var(--mj-label, rgba(255, 255, 255, 0.85));
        height: 16px;
        width: 16px;
        transition: transform 0.18s ease;
        &.rotate {
            transform: rotate(90deg);
        }
        &.rotate90 {
            transform: rotate(90deg);
        }
        &.rotate180 {
            transform: rotate(180deg);
        }
        &.rotateMinus90 {
            transform: rotate(-90deg);
        }
        &.rotateMinus180 {
            transform: rotate(-180deg);
        }
    }
    &:hover {
        background: var(--mj-fill-strong, rgba(255, 255, 255, 0.26));
    }
    &:active {
        background: var(--mj-control-pressed, rgba(255, 255, 255, 0.32));
    }
}

@media only screen and (max-width: 767px) {
    .circle-icon-button {
        height: 30px;
        width: 34px;

        > svg {
            height: 17px;
            width: 17px;
        }
    }
}
</style>
