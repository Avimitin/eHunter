<template>
  <popover class="PopSlider" :active="active" :custom-style="{ maxWidth: 'min(92vw, 360px)' }" @close="emit('close')">
    <div class="content" @keydown="stopArrowEvent">
      <input ref="inputElem" class="value" type="number" @keydown="watchKeyboard" v-model.number="value">
      <slider class="slider" :min="min" :max="max" :step="step" :init="init" @change="emitChange"></slider>
      <flat-button class="button" :label="i18n.confirm" type="positive" @click="handleClick"></flat-button>
    </div>
  </popover>
</template>

<script setup lang="ts">
import Popover from './Popover.vue'
import Slider from './Slider.vue'
import FlatButton from './FlatButton.vue'
import { i18n } from '../../store/i18n'
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  active: boolean
  min: number
  max: number
  step: number
  init: number
  isFloat: boolean
}>(), {
  step: 1,
  isFloat: false
})

const emit = defineEmits(['close', 'change'])

const value = ref(props.init)
const inputElem = ref<HTMLInputElement | null>(null)

watch(() => props.init, (newVal) => {
  value.value = newVal
})

function clampValue(raw: any): number {
  const num = Number(raw)
  if (!Number.isFinite(num)) {
    return props.init
  }
  const normalized = props.isFloat ? num : Math.round(num)
  return Math.min(props.max, Math.max(props.min, normalized))
}

function handleClick() {
  handleInput()
  emit('close')
}

function emitChange(val: number) {
  value.value = val
  emit('change', val)
}

function handleInput() {
  inputElem.value?.blur()
  const clamped = clampValue(value.value)
  value.value = clamped
  emitChange(clamped)
}

function watchKeyboard(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    handleInput()
    emit('close')
  }
}

function stopArrowEvent(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.stopPropagation()
  }
}
</script>

<style lang="scss" scoped>
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

input[type=number] {
  -moz-appearance: textfield;
}

div {
  display: flex;
}

.PopSlider {
  >.content {
    display: flex;
    flex-direction: row;
    padding: 8px 12px;
    align-items: center;
    gap: 8px;

    >.button {
      margin-left: 4px;
      flex-shrink: 0;
    }

    >.value {
      width: 54px;
      height: 24px;
      box-sizing: border-box;
      border: 0.5px solid var(--mj-field-border, rgba(255, 255, 255, 0.18));
      border-radius: 3px;
      background: var(--mj-field-bg, rgba(255, 255, 255, 0.08));
      color: var(--mj-label, rgba(255, 255, 255, 0.88));
      font-size: 12px;
      font-weight: 500;
      text-align: center;
      padding: 0 4px;
      flex-shrink: 0;

      &:focus {
        outline: none;
        box-shadow: var(--mj-focus-ring);
      }
    }
  }
}
</style>
