<template>
    <div class="ehunter-container vue-container">
        <App />
    </div>
</template>

<script setup lang="ts">
import App from './App.vue'
</script>

<style>
.ehunter-container {
    position: fixed;
    inset: 0;
    height: 100vh;
    height: 100dvh;
    width: 100%;
    background: var(--mj-under-page-bg, #282828);
    z-index: 1;
    overflow: hidden;
    overscroll-behavior: none;
    --ehunter-safe-top: env(safe-area-inset-top, 0px);
    --ehunter-safe-right: env(safe-area-inset-right, 0px);
    --ehunter-safe-bottom: env(safe-area-inset-bottom, 0px);
    --ehunter-safe-left: env(safe-area-inset-left, 0px);
}
</style>
