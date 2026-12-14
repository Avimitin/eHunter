<template>
    <div
        class="slider"
        ref="slider"
        @pointerdown.stop="onPointerDown"
        @pointermove.stop="onPointerMove"
        @pointerup.stop="onPointerUp"
        @pointercancel.stop="onPointerUp"
        @click.stop
    >
        <div class="track"></div>
        <div class="fill" :style="{ width: fillScale + '%' }"></div>
        <div class="thumb" :class="{ active: isHolding }" :style="{ left: fillScale + '%' }"></div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const props = defineProps<{
    min: number
    max: number
    step: number
    init: number
}>()

const emit = defineEmits(['change'])

const val = ref(props.init)
const isHolding = ref(false)
const activePointerId = ref<number | null>(null)
const slider = ref<HTMLDivElement | null>(null)

const fillScale = computed(() => {
    const span = props.max - props.min
    if (span <= 0) {
        return 0
    }
    const pct = ((val.value - props.min) / span) * 100
    return Math.max(0, Math.min(100, pct))
})

watch(() => props.init, (newVal) => {
    val.value = newVal
})

function updateFromClientX(clientX: number) {
    if (!slider.value) {
        return
    }
    const rect = slider.value.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)))
    const raw = props.min + ratio * (props.max - props.min)
    const step = props.step > 0 ? props.step : 1
    const stepped = Math.round((raw - props.min) / step) * step + props.min
    const clamped = Math.min(props.max, Math.max(props.min, Number(stepped.toFixed(4))))
    if (clamped !== val.value) {
        val.value = clamped
        emit('change', clamped)
    }
}

function onPointerDown(e: PointerEvent) {
    if (e.button !== 0 && e.pointerType === 'mouse') {
        return
    }
    isHolding.value = true
    activePointerId.value = e.pointerId
    if (slider.value && typeof slider.value.setPointerCapture === 'function') {
        try {
            slider.value.setPointerCapture(e.pointerId)
        } catch {
        }
    }
    updateFromClientX(e.clientX)
}

function onPointerMove(e: PointerEvent) {
    if (!isHolding.value) {
        return
    }
    if (activePointerId.value !== null && e.pointerId !== activePointerId.value) {
        return
    }
    updateFromClientX(e.clientX)
}

function onPointerUp(e: PointerEvent) {
    if (activePointerId.value !== null && e.pointerId !== activePointerId.value) {
        return
    }
    isHolding.value = false
    activePointerId.value = null
}
</script>

<style lang="scss" scoped>
@import "../../style/_responsive";
@import "../../style/_variables";

div {
    display: flex;
}

.slider {
    position: relative;
    width: min(190px, 46vw);
    min-width: 110px;
    height: 34px;
    cursor: pointer;
    touch-action: none;
    user-select: none;
    align-items: center;

    >.track {
        position: absolute;
        left: 0;
        height: 4px;
        border-radius: 999px;
        width: 100%;
        top: 50%;
        transform: translateY(-50%);
        background: $slider_track_bg;
    }

    >.fill {
        position: absolute;
        left: 0;
        height: 4px;
        border-radius: 999px;
        width: 20%;
        top: 50%;
        transform: translateY(-50%);
        background: $slider_track_fill_color;
    }

    >.thumb {
        position: absolute;
        width: 18px;
        height: 18px;
        top: 50%;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: $slider_thumb_color;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
        pointer-events: none;
        transition: width 0.1s ease, height 0.1s ease;

        &.active {
            width: 22px;
            height: 22px;
        }
    }
}
</style>
