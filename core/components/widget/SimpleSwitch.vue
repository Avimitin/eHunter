<template>
  <label class="switch mj-check" @click.stop>
    <input
      type="checkbox"
      class="mj-checkbox-input"
      :checked="active"
      @change="onToggle"
    />
  </label>
</template>

<script setup lang="ts">
const props = defineProps<{
  active: boolean
}>()

const emit = defineEmits(['change'])

function onToggle() {
  emit('change', !props.active)
}
</script>

<style lang="scss" scoped>
.switch {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  min-height: 22px;
  margin: auto 6px;
  cursor: pointer;

  @media (pointer: coarse) {
    min-width: 32px;
    min-height: 30px;
  }

  > .mj-checkbox-input {
    width: 14px;
    height: 14px;
    margin: 0;
    accent-color: var(--mj-accent, #8c8c8c);
    cursor: pointer;

    @media (pointer: coarse) {
      width: 18px;
      height: 18px;
    }
  }
}
</style>
