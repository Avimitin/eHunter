<template>
    <span ref="anchorProbeRef" class="popover-anchor-probe" aria-hidden="true"></span>
    <Teleport :to="teleportTarget">
        <Transition name="slide-fade">
            <div ref="popoverRef" class="ehunter-popover" v-if="active" :style="mergedStyle" @click.stop @touchstart.stop @touchend.stop>
                <slot></slot>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type StyleValue } from 'vue'

const props = defineProps<{
    active: boolean
    customStyle?: Record<string, any>
    isCloseToRight?: boolean
}>()

const emit = defineEmits(['close'])

const anchorProbeRef = ref<HTMLElement | null>(null)
const popoverRef = ref<HTMLElement | null>(null)
const posX = ref(8)
const posY = ref(8)
const positioned = ref(false)
let attachTimer: number | null = null
let listenersAttached = false

const teleportTarget = computed(() => {
    if (typeof document !== 'undefined' && document.querySelector('.ehunter-app')) {
        return '.ehunter-app'
    }
    return 'body'
})

const mergedStyle = computed<StyleValue>(() => {
    return {
        ...(props.customStyle || {}),
        margin: '0px',
        left: `${posX.value}px`,
        top: `${posY.value}px`,
        visibility: positioned.value ? 'visible' : 'hidden',
    }
})

function getAnchorEl(): HTMLElement | null {
    return anchorProbeRef.value?.parentElement || null
}

function updatePosition() {
    const anchorEl = getAnchorEl()
    const popEl = popoverRef.value
    if (!anchorEl || !popEl) {
        return
    }
    const anchorRect = anchorEl.getBoundingClientRect()
    const popRect = popEl.getBoundingClientRect()
    const vw = Math.min(
        window.innerWidth || 9999,
        document.documentElement.clientWidth || 9999,
        window.visualViewport?.width || 9999
    )
    const vh = Math.min(
        window.innerHeight || 9999,
        document.documentElement.clientHeight || 9999,
        window.visualViewport?.height || 9999
    )
    const gap = 8

    let left = 8
    let top = 8

    if (anchorRect.width === 0 && anchorRect.height === 0) {
        left = anchorRect.left
        top = anchorRect.top
        if (left + popRect.width > vw - gap) {
            left = anchorRect.left - popRect.width
        }
        if (top + popRect.height > vh - gap && anchorRect.top - popRect.height >= gap) {
            top = anchorRect.top - popRect.height
        }
    } else {
        left = props.isCloseToRight ? anchorRect.right - popRect.width : anchorRect.left
        top = anchorRect.bottom + 6
        if (top + popRect.height > vh - gap && anchorRect.top - popRect.height - 6 >= gap) {
            top = anchorRect.top - popRect.height - 6
        }
    }

    const maxLeft = Math.max(gap, vw - popRect.width - gap)
    const maxTop = Math.max(gap, vh - popRect.height - gap)
    posX.value = Math.max(gap, Math.min(left, maxLeft))
    posY.value = Math.max(gap, Math.min(top, maxTop))
    positioned.value = true
}

function handleOuterPointerDown(e: Event) {
    const target = e.target as Node | null
    if (popoverRef.value && target && popoverRef.value.contains(target)) {
        return
    }
    const anchorEl = getAnchorEl()
    if (anchorEl && target && anchorEl.contains(target)) {
        const anchorRect = anchorEl.getBoundingClientRect()
        if (anchorRect.width > 0 || anchorRect.height > 0) {
            return
        }
    }
    emit('close')
}

function handleScrollReposition(e: Event) {
    if (!props.active) {
        return
    }
    const target = e.target as Node | null
    if (popoverRef.value && target && popoverRef.value.contains(target)) {
        return
    }
    updatePosition()
}

function handleResizeReposition() {
    if (props.active) {
        updatePosition()
    }
}

function attachListeners() {
    if (listenersAttached) {
        return
    }
    listenersAttached = true
    document.addEventListener('pointerdown', handleOuterPointerDown, true)
    window.addEventListener('resize', handleResizeReposition)
    document.addEventListener('scroll', handleScrollReposition, true)
}

function detachListeners() {
    if (attachTimer !== null) {
        window.clearTimeout(attachTimer)
        attachTimer = null
    }
    if (listenersAttached) {
        listenersAttached = false
        document.removeEventListener('pointerdown', handleOuterPointerDown, true)
        window.removeEventListener('resize', handleResizeReposition)
        document.removeEventListener('scroll', handleScrollReposition, true)
    }
}

watch(() => props.active, async (newVal) => {
    detachListeners()
    if (newVal) {
        positioned.value = false
        await nextTick()
        updatePosition()
        attachTimer = window.setTimeout(() => {
            attachTimer = null
            if (props.active) {
                attachListeners()
            }
        }, 40)
    } else {
        positioned.value = false
    }
})

onMounted(async () => {
    if (props.active) {
        positioned.value = false
        await nextTick()
        updatePosition()
        attachListeners()
    }
})

onBeforeUnmount(() => {
    detachListeners()
})
</script>

<style lang="scss" scoped>
.popover-anchor-probe {
    display: none;
}

.ehunter-popover {
    position: fixed;
    z-index: 20050;
    background: #ffffff;
    border: 1px solid rgba(92, 119, 163, 0.22);
    border-radius: 10px;
    color: #1f2d3d;
    box-shadow: 0 12px 32px rgba(8, 24, 48, 0.22);
    max-height: min(68dvh, 420px);
    max-width: calc(100vw - 16px);
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    transition: opacity 0.16s ease, transform 0.16s ease;
    display: flex;
    flex-direction: column;
}
</style>
