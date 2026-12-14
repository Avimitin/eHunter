<template>
    <teleport :to="teleportTarget">
        <transition name="slow-opacity-fade" appear>
            <div v-if="active" ref="modal" class="simple-modal">
                <div class="simple-dialog" @click.stop="" @wheel.stop="">
                    <div class="background" @click="onClickBackground"></div>
                    <article>
                        <h4>{{ title }}</h4>
                        <div class="markdown" v-if="mdText != undefined" v-html="MdRenderer.render(mdText)"></div>
                        <div class="operation-bar">
                            <flat-button class="operation" v-for="operation in actualOperations" :key="operation.name"
                                :label="operation.name" :type="operation.btnType" mode="inline"
                                @click="onClick(operation)">
                            </flat-button>
                        </div>
                    </article>
                </div>
            </div>
        </transition>
    </teleport>
</template>

<script setup lang="ts">
import FlatButton from './FlatButton.vue'
import MdRenderer from '../../utils/MdRenderer'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

interface Operation {
    name: string
    btnType: string // plain, positive...
    isCloseModal: boolean
    onClick?: () => void
}

const props = withDefaults(defineProps<{
    active: boolean,
    title: string,
    isCompulsive?: boolean,
    mdText?: string
    operations?: Operation[]
}>(), {
    isCompulsive: false,
})

const emit = defineEmits(['close'])

const modal = ref<HTMLDivElement | null>(null)
let keydownTimer: number | null = null

const teleportTarget = computed(() => {
    if (typeof document !== 'undefined' && document.querySelector('.ehunter-app')) {
        return '.ehunter-app'
    }
    return 'body'
})

const actualOperations = computed((): Operation[] => {
    if (props.operations != undefined && props.operations.length > 0) {
        return props.operations
    }
    return [{
        name: 'CONFIRM',
        btnType: 'plain',
        isCloseModal: true,
    }]
})

function onClickBackground() {
    if (!props.isCompulsive) {
        emit('close')
    }
}

function onClick(operation: Operation) {
    if (operation.onClick) {
        operation.onClick()
    }
    if (operation.isCloseModal) {
        emit('close')
    }
}

function enter(e) {
    if (e.key === 'Enter' && actualOperations.value.length === 1) {
        let modals = document.querySelectorAll('.simple-modal')
        if (modals.length <= 1 || modals[modals.length - 1] === modal.value) {
            onClick(actualOperations.value[0])
        }
    }
    e.stopPropagation()
    return true
}

watch(() => props.active, newVal => {
    if (keydownTimer !== null) {
        window.clearTimeout(keydownTimer)
        keydownTimer = null
    }
    if (newVal) {
        keydownTimer = window.setTimeout(() => {
            keydownTimer = null
            if (props.active) {
                document.addEventListener('keydown', enter)
            }
        }, 200)
    } else {
        document.removeEventListener('keydown', enter)
    }
}, { immediate: true })

onBeforeUnmount(() => {
    if (keydownTimer !== null) {
        window.clearTimeout(keydownTimer)
        keydownTimer = null
    }
    document.removeEventListener('keydown', enter)
})
</script>

<style lang="scss" scoped>
@import "../../style/_responsive";
@import "../../style/_variables";

div {
    display: flex;
}

.simple-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10030;
    overflow-y: auto;
}

.simple-dialog {
    box-shadow: 1px 1px 5px 1px rgba(0, 0, 0, 0.1);
    position: absolute;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;

    >.background {
        flex: 1;
        background: $modal_view_bg;
    }

    >article {
        display: flex;
        flex-direction: column;
        position: absolute;
        background: white;
        border-radius: 16px;
        width: min(520px, calc(100vw - 28px));
        min-width: 0;
        min-height: 110px;
        max-width: calc(100vw - 28px);
        max-height: min(84dvh, 680px);
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        padding: 20px;
        box-sizing: border-box;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.38);

        >h4 {
            box-sizing: border-box;
            font-size: 20px;
            text-align: left;
            margin: 2px 0px;
            padding-bottom: 10px;
            color: #111827;
            font-weight: 600;
        }

        >.markdown {
            display: block;
            color: rgba(0, 0, 0, 0.82);
            text-align: left;
            font-size: 15px;
            overflow: auto;
            flex: 1;
            min-height: 0;
        }

        >.operation-bar {
            display: flex;
            flex-direction: row-reverse;
            align-items: center;
            gap: 8px;
            margin-top: 14px;
            flex-shrink: 0;

            :deep(.flat-button > a) {
                min-height: 36px;
                padding: 0 12px;
                display: flex;
                flex-direction: row;
                align-items: center;
            }
        }
    }
}

@media only screen and (max-width: 767px) {
    .simple-dialog {
        >article {
            padding: 16px 18px;

            >h4 {
                font-size: 18px;
                padding-bottom: 8px;
            }

            >.markdown {
                font-size: 14px;
            }
        }
    }
}
</style>
