import { computed, onBeforeUnmount, ref, type Ref } from 'vue'

interface UseBookTouchInteractionOptions {
    containerRef: Ref<HTMLElement | null>
    onHorizontalSwipe: (dx: number) => void
}

function clamp(val: number, min: number, max: number) {
    return Math.max(min, Math.min(max, val))
}

function getTouchDistance(t1: Touch, t2: Touch) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
}

function getTouchMidpoint(t1: Touch, t2: Touch) {
    return {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
    }
}

export function useBookTouchInteraction(options: UseBookTouchInteractionOptions) {
    const { containerRef, onHorizontalSwipe } = options

    const zoomScale = ref(1)
    const panX = ref(0)
    const panY = ref(0)
    const isPinchingOrPanning = ref(false)

    let mode: 'idle' | 'swipe' | 'pan' | 'pinch' = 'idle'
    let startX = 0
    let startY = 0
    let startTime = 0
    let startPanX = 0
    let startPanY = 0
    let pinchStartDist = 0
    let pinchStartScale = 1
    let pinchStartMid = { x: 0, y: 0 }
    let suppressClickUntil = 0
    let singleTapTimer: number | null = null
    let lastCenterTapTime = 0
    let lastCenterTapX = 0
    let lastCenterTapY = 0

    const isZoomed = computed(() => zoomScale.value > 1.02)

    const zoomTransformStyle = computed(() => {
        if (zoomScale.value === 1 && panX.value === 0 && panY.value === 0) {
            return {}
        }
        return {
            transform: `translate3d(${panX.value}px, ${panY.value}px, 0) scale(${zoomScale.value})`,
            transformOrigin: 'center center',
            transition: isPinchingOrPanning.value ? 'none' : 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
        }
    })

    function clampPan(nextPanX: number, nextPanY: number, scale: number) {
        const rect = containerRef.value?.getBoundingClientRect()
        if (!rect || scale <= 1) {
            return { x: 0, y: 0 }
        }
        const maxPanX = Math.max(0, (rect.width * (scale - 1)) / 2)
        const maxPanY = Math.max(0, (rect.height * (scale - 1)) / 2)
        return {
            x: clamp(nextPanX, -maxPanX, maxPanX),
            y: clamp(nextPanY, -maxPanY, maxPanY),
        }
    }

    function suppressSyntheticClick(durationMs = 450) {
        suppressClickUntil = performance.now() + durationMs
    }

    function shouldSuppressClick() {
        return performance.now() < suppressClickUntil
    }

    function clearSingleTapTimer() {
        if (singleTapTimer !== null) {
            window.clearTimeout(singleTapTimer)
            singleTapTimer = null
        }
    }

    function resetZoom() {
        clearSingleTapTimer()
        zoomScale.value = 1
        panX.value = 0
        panY.value = 0
        isPinchingOrPanning.value = false
    }

    function onTouchStart(e: TouchEvent) {
        if (e.touches.length === 2) {
            clearSingleTapTimer()
            mode = 'pinch'
            isPinchingOrPanning.value = true
            pinchStartDist = Math.max(1, getTouchDistance(e.touches[0], e.touches[1]))
            pinchStartScale = zoomScale.value
            pinchStartMid = getTouchMidpoint(e.touches[0], e.touches[1])
            startPanX = panX.value
            startPanY = panY.value
            suppressSyntheticClick(550)
            return
        }
        if (e.touches.length === 1) {
            const t = e.touches[0]
            startX = t.clientX
            startY = t.clientY
            startTime = performance.now()
            startPanX = panX.value
            startPanY = panY.value
            mode = isZoomed.value ? 'pan' : 'swipe'
            if (mode === 'pan') {
                isPinchingOrPanning.value = true
            }
        }
    }

    function onTouchMove(e: TouchEvent) {
        if (mode === 'pinch' && e.touches.length === 2) {
            if (e.cancelable) {
                e.preventDefault()
            }
            const dist = getTouchDistance(e.touches[0], e.touches[1])
            const mid = getTouchMidpoint(e.touches[0], e.touches[1])
            const nextScale = clamp(pinchStartScale * (dist / pinchStartDist), 1, 3.5)
            zoomScale.value = nextScale
            const clamped = clampPan(
                startPanX + (mid.x - pinchStartMid.x),
                startPanY + (mid.y - pinchStartMid.y),
                nextScale
            )
            panX.value = clamped.x
            panY.value = clamped.y
            suppressSyntheticClick(550)
            return
        }

        if (mode === 'pan' && e.touches.length === 1) {
            const t = e.touches[0]
            const dx = t.clientX - startX
            const dy = t.clientY - startY
            if (Math.hypot(dx, dy) > 8) {
                suppressSyntheticClick(450)
            }
            if (e.cancelable) {
                e.preventDefault()
            }
            const clamped = clampPan(startPanX + dx, startPanY + dy, zoomScale.value)
            panX.value = clamped.x
            panY.value = clamped.y
            return
        }

        if (mode === 'swipe' && e.touches.length === 1) {
            const t = e.touches[0]
            const dx = t.clientX - startX
            const dy = t.clientY - startY
            if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) && e.cancelable) {
                e.preventDefault()
            }
        }
    }

    function onTouchEnd(e: TouchEvent) {
        if (mode === 'pinch') {
            if (e.touches.length === 1) {
                const t = e.touches[0]
                startX = t.clientX
                startY = t.clientY
                startPanX = panX.value
                startPanY = panY.value
                mode = zoomScale.value > 1.06 ? 'pan' : 'idle'
                isPinchingOrPanning.value = mode === 'pan'
                suppressSyntheticClick(450)
                return
            }
            isPinchingOrPanning.value = false
            mode = 'idle'
            if (zoomScale.value < 1.06) {
                resetZoom()
            }
            suppressSyntheticClick(450)
            return
        }

        if (mode === 'pan') {
            isPinchingOrPanning.value = false
            mode = 'idle'
            return
        }

        if (mode === 'swipe' && e.changedTouches.length > 0) {
            mode = 'idle'
            const t = e.changedTouches[0]
            const dx = t.clientX - startX
            const dy = t.clientY - startY
            const elapsed = performance.now() - startTime
            if (!e.defaultPrevented && elapsed < 650 && Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                suppressSyntheticClick(450)
                onHorizontalSwipe(dx)
            }
        }
    }

    function onTouchCancel() {
        mode = 'idle'
        isPinchingOrPanning.value = false
    }

    function handleCenterTouchTap(
        clientX: number,
        clientY: number,
        rect: DOMRect,
        onSingleTapCenter: () => void
    ) {
        const now = performance.now()
        const isSecondTap =
            now - lastCenterTapTime < 220 &&
            Math.hypot(clientX - lastCenterTapX, clientY - lastCenterTapY) < 36

        if (isSecondTap) {
            clearSingleTapTimer()
            lastCenterTapTime = 0
            if (isZoomed.value) {
                resetZoom()
            } else {
                const targetScale = 2.2
                const centerX = rect.left + rect.width / 2
                const centerY = rect.top + rect.height / 2
                const offsetX = (centerX - clientX) * (targetScale - 1)
                const offsetY = (centerY - clientY) * (targetScale - 1)
                const clamped = clampPan(offsetX, offsetY, targetScale)
                zoomScale.value = targetScale
                panX.value = clamped.x
                panY.value = clamped.y
            }
            return
        }

        lastCenterTapTime = now
        lastCenterTapX = clientX
        lastCenterTapY = clientY
        clearSingleTapTimer()
        singleTapTimer = window.setTimeout(() => {
            singleTapTimer = null
            onSingleTapCenter()
        }, 220)
    }

    onBeforeUnmount(() => {
        clearSingleTapTimer()
    })

    return {
        zoomScale,
        isZoomed,
        zoomTransformStyle,
        resetZoom,
        onTouchStart,
        onTouchMove,
        onTouchEnd,
        onTouchCancel,
        shouldSuppressClick,
        handleCenterTouchTap,
    }
}
