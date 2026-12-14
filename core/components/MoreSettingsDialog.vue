<template>
    <teleport to=".ehunter-app">
        <transition name="slow-opacity-fade" appear>
            <div v-if="store.showMoreSettingsDialog" class="ehunter-more-settings-modal" @click.self="storeAction.closeMoreSettingsDialog">
                <div class="ehunter-panel" @click.stop="onPanelClick">
                    <header class="ehunter-panel-header">
                        <h3>{{ i18n.openMoreSettingsModal }}</h3>
                        <button class="ehunter-close-btn" type="button" :aria-label="i18n.cancel" @click="storeAction.closeMoreSettingsDialog">×</button>
                    </header>
                    <div class="ehunter-panel-body">
                        <nav class="ehunter-left-nav">
                            <button
                                v-for="category in settingsCategories"
                                :key="category.id"
                                :class="['ehunter-category', { 'ehunter-active': store.activeSettingsCategory === category.id }]"
                                @click="scrollToCategory(category.id)">
                                {{ i18n[category.i18nKey] }}
                            </button>
                        </nav>
                        <section ref="contentRef" class="ehunter-content" @scroll="onContentScroll">
                            <article ref="generalRef" class="ehunter-group" data-category="general">
                                <h4>{{ i18n.settingsGeneral }}</h4>
                                <div class="ehunter-row">
                                    <div class="ehunter-label-block">
                                        <span class="ehunter-label">{{ i18n.appearance }}</span>
                                    </div>
                                    <DropOption
                                        :list="appearanceDropList"
                                        :cur-val="mojaveState.appearance"
                                        :format-cur-val-by-list="true"
                                        @change="(val) => setMojaveAppearance(val)" />
                                </div>
                                <div class="ehunter-row">
                                    <div class="ehunter-label-block">
                                        <span class="ehunter-label">{{ i18n.accentColor }}</span>
                                    </div>
                                    <DropOption
                                        :list="accentDropList"
                                        :cur-val="mojaveState.accent"
                                        :format-cur-val-by-list="true"
                                        @change="(val) => setMojaveAccent(val)" />
                                </div>
                                <div class="ehunter-row" v-for="fieldId in dialogGeneralFieldIds" :key="fieldId">
                                    <div class="ehunter-label-block">
                                        <span class="ehunter-label">{{ fieldLabel(fieldId) }}</span>
                                        <p v-if="fieldTip(fieldId)" class="ehunter-tip">{{ fieldTip(fieldId) }}</p>
                                    </div>
                                    <DropOption
                                        v-if="settingFieldMap[fieldId]?.control === 'drop'"
                                        :list="getDropList(fieldId)"
                                        :cur-val="getFieldValue(fieldId)"
                                        :format-cur-val-by-list="true"
                                        :use-abbr-name="!!settingFieldMap[fieldId]?.useAbbrName"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                    <NumDropOption
                                        v-else-if="settingFieldMap[fieldId]?.control === 'num'"
                                        :quick-options="getNumList(fieldId)"
                                        :cur-val="getFieldValue(fieldId)"
                                        :suffix="getNumSuffix(fieldId)"
                                        :min="settingFieldMap[fieldId]?.min || 0"
                                        :max="settingFieldMap[fieldId]?.max || 999"
                                        :is-float="!!settingFieldMap[fieldId]?.isFloat"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                    <SimpleSwitch
                                        v-else-if="settingFieldMap[fieldId]?.control === 'switch'"
                                        :active="!!getFieldValue(fieldId)"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                </div>
                            </article>

                            <article ref="scrollRef" class="ehunter-group" data-category="scroll">
                                <h4>{{ i18n.settingsScrollMode }}</h4>
                                <div class="ehunter-row" v-for="fieldId in dialogScrollFieldIds" :key="fieldId">
                                    <div class="ehunter-label-block">
                                        <span class="ehunter-label">{{ fieldLabel(fieldId) }}</span>
                                        <p v-if="fieldTip(fieldId)" class="ehunter-tip">{{ fieldTip(fieldId) }}</p>
                                    </div>
                                    <DropOption
                                        v-if="settingFieldMap[fieldId]?.control === 'drop'"
                                        :list="getDropList(fieldId)"
                                        :cur-val="getFieldValue(fieldId)"
                                        :format-cur-val-by-list="true"
                                        :use-abbr-name="!!settingFieldMap[fieldId]?.useAbbrName"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                    <NumDropOption
                                        v-else-if="settingFieldMap[fieldId]?.control === 'num'"
                                        :quick-options="getNumList(fieldId)"
                                        :cur-val="getFieldValue(fieldId)"
                                        :suffix="getNumSuffix(fieldId)"
                                        :min="settingFieldMap[fieldId]?.min || 0"
                                        :max="settingFieldMap[fieldId]?.max || 999"
                                        :is-float="!!settingFieldMap[fieldId]?.isFloat"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                    <SimpleSwitch
                                        v-else-if="settingFieldMap[fieldId]?.control === 'switch'"
                                        :active="!!getFieldValue(fieldId)"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                </div>
                            </article>

                            <article ref="bookRef" class="ehunter-group" data-category="book">
                                <h4>{{ i18n.settingsBookMode }}</h4>
                                <div class="ehunter-row" v-for="fieldId in dialogBookFieldIds" :key="fieldId">
                                    <div class="ehunter-label-block">
                                        <span class="ehunter-label">{{ fieldLabel(fieldId) }}</span>
                                        <p v-if="fieldTip(fieldId)" class="ehunter-tip">{{ fieldTip(fieldId) }}</p>
                                    </div>
                                    <DropOption
                                        v-if="settingFieldMap[fieldId]?.control === 'drop'"
                                        :list="getDropList(fieldId)"
                                        :cur-val="getFieldValue(fieldId)"
                                        :format-cur-val-by-list="true"
                                        :use-abbr-name="!!settingFieldMap[fieldId]?.useAbbrName"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                    <NumDropOption
                                        v-else-if="settingFieldMap[fieldId]?.control === 'num'"
                                        :quick-options="getNumList(fieldId)"
                                        :cur-val="getFieldValue(fieldId)"
                                        :suffix="getNumSuffix(fieldId)"
                                        :min="settingFieldMap[fieldId]?.min || 0"
                                        :max="settingFieldMap[fieldId]?.max || 999"
                                        :is-float="!!settingFieldMap[fieldId]?.isFloat"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                    <SimpleSwitch
                                        v-else-if="settingFieldMap[fieldId]?.control === 'switch'"
                                        :active="!!getFieldValue(fieldId)"
                                        @change="(val) => onFieldChange(fieldId, val)" />
                                </div>
                            </article>

                            <article ref="quickRef" class="ehunter-group" data-category="quick">
                                <h4>{{ i18n.settingsQuick }}</h4>
                                <div class="ehunter-quick-lanes">
                                    <p class="ehunter-lane-intro">{{ i18n.quickDragHint }}</p>
                                    <div
                                        class="ehunter-quick-lane"
                                        @dragover.prevent
                                        @drop.stop="onDropToLane($event, true)">
                                        <header class="ehunter-lane-header">{{ i18n.enabled }}</header>
                                        <p class="ehunter-lane-desc">{{ i18n.quickEnabledHint }}</p>
                                        <div
                                            v-for="(item, index) in enabledQuickSettingList"
                                            :key="`enabled-${item.id}`"
                                            class="ehunter-quick-item"
                                            draggable="true"
                                            :data-id="item.id"
                                            @contextmenu.prevent
                                            @selectstart.prevent
                                            @dragstart="onDragStart($event, item.id)"
                                            @dragend="onDragEnd"
                                            @dragover.prevent
                                            @drop.stop="onDropToItem($event, item.id, true)">
                                            <span class="ehunter-drag-handle" aria-hidden="true"></span>
                                            <span class="ehunter-label">{{ quickItemLabel(item.id, item.i18nKey) }}</span>
                                            <span v-if="modeScopeText(item.modeScope)" class="ehunter-mode-tag">{{ modeScopeText(item.modeScope) }}</span>
                                            <div class="ehunter-quick-actions" @click.stop>
                                                <button
                                                    type="button"
                                                    class="ehunter-quick-btn"
                                                    :disabled="index === 0"
                                                    :aria-label="i18n.moveUp"
                                                    @click="moveQuickItemByStep(item.id, -1)">↑</button>
                                                <button
                                                    type="button"
                                                    class="ehunter-quick-btn"
                                                    :disabled="index === enabledQuickSettingList.length - 1"
                                                    :aria-label="i18n.moveDown"
                                                    @click="moveQuickItemByStep(item.id, 1)">↓</button>
                                                <button
                                                    type="button"
                                                    class="ehunter-quick-btn ehunter-quick-btn-remove"
                                                    :aria-label="i18n.hideItem"
                                                    @click="storeAction.toggleQuickSettingSelection(item.id)">−</button>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="ehunter-lane-divider"></div>
                                    <div
                                        class="ehunter-quick-lane ehunter-hidden"
                                        @dragover.prevent
                                        @drop.stop="onDropToLane($event, false)">
                                        <header class="ehunter-lane-header">{{ i18n.hidden }}</header>
                                        <p class="ehunter-lane-desc">{{ i18n.quickHiddenHint }}</p>
                                        <div
                                            v-for="item in hiddenQuickSettingList"
                                            :key="`hidden-${item.id}`"
                                            class="ehunter-quick-item"
                                            draggable="true"
                                            :data-id="item.id"
                                            @contextmenu.prevent
                                            @selectstart.prevent
                                            @dragstart="onDragStart($event, item.id)"
                                            @dragend="onDragEnd"
                                            @dragover.prevent
                                            @drop.stop="onDropToItem($event, item.id, false)">
                                            <span class="ehunter-drag-handle" aria-hidden="true"></span>
                                            <span class="ehunter-label">{{ quickItemLabel(item.id, item.i18nKey) }}</span>
                                            <span v-if="modeScopeText(item.modeScope)" class="ehunter-mode-tag">{{ modeScopeText(item.modeScope) }}</span>
                                            <div class="ehunter-quick-actions" @click.stop>
                                                <button
                                                    type="button"
                                                    class="ehunter-quick-btn ehunter-quick-btn-add"
                                                    :aria-label="i18n.enableItem"
                                                    @click="storeAction.toggleQuickSettingSelection(item.id)">+</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </article>

                            <article ref="shortcutsRef" class="ehunter-group" data-category="shortcuts">
                                <h4>{{ i18n.settingsShortcuts }}</h4>
                                <p class="ehunter-shortcut-intro">{{ i18n.shortcutEditHint }}</p>
                                <div class="ehunter-row" v-for="action in shortcutActionDefinitions" :key="action.id">
                                    <div class="ehunter-label-block">
                                        <span class="ehunter-label">{{ i18n[action.labelI18nKey] }}</span>
                                        <p v-if="shortcutTip(action.id, action.tipI18nKey)" class="ehunter-tip">{{ shortcutTip(action.id, action.tipI18nKey) }}</p>
                                    </div>
                                    <div class="ehunter-shortcut-editor">
                                        <transition-group name="ehunter-shortcut-chip-list" tag="div" class="ehunter-shortcut-chips">
                                            <button
                                                v-for="key in shortcutBindingList(action.id)"
                                                :key="`${action.id}-${key}`"
                                                class="ehunter-shortcut-chip"
                                                @click="removeShortcutBinding(action.id, key)">
                                                <span class="ehunter-chip-key">{{ shortcutKeyLabel(key) }}</span>
                                                <span class="ehunter-chip-remove">×</span>
                                            </button>
                                        </transition-group>
                                        <div class="ehunter-shortcut-add">
                                            <button class="ehunter-shortcut-add-btn" @click="toggleShortcutDropdown(action.id)">
                                                <span class="ehunter-shortcut-add-icon">+</span>
                                            </button>
                                            <select
                                                v-if="openedShortcutDropdown === action.id"
                                                class="ehunter-shortcut-select"
                                                :value="''"
                                                @change="addShortcutBinding(action.id, ($event.target as HTMLSelectElement).value)">
                                                <option value="" disabled selected>{{ i18n.shortcutAddPlaceholder }}</option>
                                                <option
                                                    v-for="candidate in availableShortcutCandidates(action.id)"
                                                    :key="`${action.id}-candidate-${candidate}`"
                                                    :value="candidate">{{ shortcutKeyLabel(candidate) }}</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div class="ehunter-row">
                                    <span class="ehunter-label">{{ i18n.shortcutResetLabel }}</span>
                                    <button class="ehunter-action" @click="storeAction.resetShortcutBindings">{{ i18n.shortcutResetAction }}</button>
                                </div>
                            </article>

                            <article ref="otherRef" class="ehunter-group" data-category="other">
                                <h4>{{ i18n.settingsOther }}</h4>
                                <div class="ehunter-row">
                                    <span class="ehunter-label">{{ i18n.versionLabel }}</span>
                                    <span class="ehunter-value">{{ versionText }}</span>
                                </div>
                                <div class="ehunter-row">
                                    <span class="ehunter-label">{{ i18n.infoTip }}</span>
                                    <button class="ehunter-action" @click="storeAction.openWelcomeInstructionDialog">{{ i18n.infoTip }}</button>
                                </div>
                                <div class="ehunter-row">
                                    <span class="ehunter-label">Github</span>
                                    <a target="_blank" href="https://github.com/hanFengSan/eHunter" class="ehunter-link">https://github.com/hanFengSan/eHunter</a>
                                </div>
                                <div class="ehunter-row">
                                    <span class="ehunter-label">{{ i18n.resetTip }}</span>
                                    <button class="ehunter-danger" @click="storeAction.showFactoryResetDialog">{{ i18n.resetTip }}</button>
                                </div>
                            </article>
                        </section>
                    </div>
                </div>
            </div>
        </transition>
    </teleport>
    <SimpleDialog
        :active="store.isFactoryResetDialogVisible"
        :title="i18n.resetAllConfirmTitle"
        :md-text="i18n.resetAllConfirmDesc"
        :operations="resetOperations"
        @close="storeAction.hideFactoryResetDialog" />
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import pkgJson from '../../package.json'
import DropOption from './widget/DropOption.vue'
import NumDropOption from './widget/NumDropOption.vue'
import SimpleSwitch from './widget/SimpleSwitch.vue'
import SimpleDialog from './widget/SimpleDialog.vue'
import { i18n } from '../store/i18n'
import { MOJAVE_ACCENTS, mojaveState, setMojaveAccent, setMojaveAppearance } from '../store/mojaveTheme'
import { store, storeAction, settingsCategories, quickSettingOptions, settingFieldMap, shortcutActionDefinitions, shortcutKeyCandidates, type ShortcutActionId } from '../store/app'
import { getFieldValue, setFieldValue, getDropList, getNumList, getNumSuffix, getDialogFieldIds } from '../store/settingFieldRuntime'

const appearanceDropList = [
    { i18nKey: 'appearanceAuto', val: 'auto' },
    { i18nKey: 'appearanceLight', val: 'light' },
    { i18nKey: 'appearanceDark', val: 'dark' },
]

const accentDropList = MOJAVE_ACCENTS.map(acc => ({
    name: acc.charAt(0).toUpperCase() + acc.slice(1),
    val: acc,
}))

const contentRef = ref<HTMLElement | null>(null)
const generalRef = ref<HTMLElement | null>(null)
const scrollRef = ref<HTMLElement | null>(null)
const bookRef = ref<HTMLElement | null>(null)
const quickRef = ref<HTMLElement | null>(null)
const shortcutsRef = ref<HTMLElement | null>(null)
const otherRef = ref<HTMLElement | null>(null)
const dragSourceId = ref('')
const openedShortcutDropdown = ref<ShortcutActionId | ''>('')
const pinnedQuickSettingId = 'readingMode'

const versionText = computed(() => pkgJson.version)

function handleContentDragOver(e: DragEvent) {
    if (dragSourceId.value) {
        e.preventDefault()
    }
}

const quickSettingOrderList = computed(() => {
    return store.quickSettingOrder
        .map(id => quickSettingOptions.find(item => item.id === id))
        .filter(item => !!item) as typeof quickSettingOptions
})

const quickSettingManageList = computed(() => {
    return quickSettingOrderList.value.filter(item => !item.fixed)
})

const enabledQuickSettingList = computed(() => {
    return quickSettingManageList.value.filter(item => storeAction.isQuickSettingSelected(item.id))
})

const hiddenQuickSettingList = computed(() => {
    return quickSettingManageList.value.filter(item => !storeAction.isQuickSettingSelected(item.id))
})

const dialogGeneralFieldIds = getDialogFieldIds('general')
const dialogScrollFieldIds = getDialogFieldIds('scroll')
const dialogBookFieldIds = getDialogFieldIds('book')

const resetOperations = computed(() => {
    return [
        {
            name: i18n.value.cancel,
            btnType: 'plain',
            isCloseModal: true,
            onClick: () => storeAction.hideFactoryResetDialog(),
        },
        {
            name: i18n.value.confirm,
            btnType: 'positive',
            isCloseModal: true,
            onClick: () => storeAction.runFactoryReset(),
        },
    ]
})

function modeScopeText(scope: string): string {
    if (scope === 'scroll-only') {
        return i18n.value.scrollMode
    }
    if (scope === 'book-only') {
        return i18n.value.bookMode
    }
    return ''
}

function quickItemLabel(id: string, i18nKey: string): string {
    if (id === 'lang') {
        return i18n.value.languageSetting
    }
    return i18n.value[i18nKey]
}

function fieldLabel(id: string): string {
    const field = settingFieldMap[id]
    if (!field) {
        return id
    }
    return i18n.value[field.labelI18nKey]
}

function fieldTip(id: string): string {
    const field = settingFieldMap[id]
    if (!field || !field.tipI18nKey) {
        return ''
    }
    const tip = i18n.value[field.tipI18nKey] || ''
    const label = i18n.value[field.labelI18nKey] || ''
    if (!tip || tip === label) {
        return ''
    }
    return tip
}

function onFieldChange(id: string, val: any) {
    setFieldValue(id, val)
}

function getCategoryRef(category: string): HTMLElement | null {
    switch (category) {
        case 'general':
            return generalRef.value
        case 'scroll':
            return scrollRef.value
        case 'book':
            return bookRef.value
        case 'quick':
            return quickRef.value
        case 'shortcuts':
            return shortcutsRef.value
        case 'other':
            return otherRef.value
        default:
            return null
    }
}

function scrollToCategory(category: any) {
    storeAction.setActiveSettingsCategory(category)
    const target = getCategoryRef(category)
    if (!target || !contentRef.value) {
        return
    }
    const containerRect = contentRef.value.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const nextTop = contentRef.value.scrollTop + (targetRect.top - containerRect.top)
    contentRef.value.scrollTo({
        top: Math.max(0, nextTop),
        behavior: 'smooth',
    })
}

function onContentScroll() {
    if (!contentRef.value) {
        return
    }
    const top = contentRef.value.scrollTop
    const mapping = [
        { id: 'general', elem: generalRef.value },
        { id: 'scroll', elem: scrollRef.value },
        { id: 'book', elem: bookRef.value },
        { id: 'quick', elem: quickRef.value },
        { id: 'shortcuts', elem: shortcutsRef.value },
        { id: 'other', elem: otherRef.value },
    ]
    let active: any = 'general'
    for (const item of mapping) {
        if (item.elem && top + 20 >= item.elem.offsetTop) {
            active = item.id
        }
    }
    if (active !== store.activeSettingsCategory) {
        storeAction.setActiveSettingsCategory(active)
    }
}

function onDragStart(e: DragEvent, id: string) {
    if (!quickSettingManageList.value.find(item => item.id === id)) {
        return
    }
    dragSourceId.value = id
    if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', id)
    }
}

function onDragEnd() {
    dragSourceId.value = ''
}

function moveQuickToTarget(sourceId: string, targetId: string) {
    if (sourceId === targetId) {
        return
    }
    const ids = quickSettingManageList.value.map(item => item.id)
    const sourceIndex = ids.indexOf(sourceId)
    const target = ids.includes(targetId) ? targetId : ''
    if (!target || sourceIndex < 0) {
        return
    }
    const targetIndex = ids.indexOf(target)
    if (targetIndex < 0) {
        return
    }
    const insertBeforeTargetIndex = sourceIndex < targetIndex ? targetIndex - 1 : targetIndex
    storeAction.moveQuickSettingItem(sourceId, insertBeforeTargetIndex)
}

function moveQuickItemByStep(id: string, delta: -1 | 1) {
    const enabledList = enabledQuickSettingList.value
    const curEnabledIdx = enabledList.findIndex(item => item.id === id)
    if (curEnabledIdx < 0) {
        return
    }
    const nextEnabledIdx = curEnabledIdx + delta
    if (nextEnabledIdx < 0 || nextEnabledIdx >= enabledList.length) {
        return
    }
    const swapTargetId = enabledList[nextEnabledIdx].id
    const movableIds = quickSettingManageList.value.map(item => item.id)
    const targetMovableIdx = movableIds.indexOf(swapTargetId)
    if (targetMovableIdx >= 0) {
        storeAction.moveQuickSettingItem(id, targetMovableIdx)
    }
}

function ensureQuickSelection(id: string, selected: boolean) {
    const isSelected = storeAction.isQuickSettingSelected(id)
    if (isSelected !== selected) {
        storeAction.toggleQuickSettingSelection(id)
    }
}

function onDropToItem(_: DragEvent, targetId: string, selected: boolean) {
    if (!dragSourceId.value) {
        return
    }
    if (targetId === pinnedQuickSettingId && dragSourceId.value !== pinnedQuickSettingId) {
        const firstMovable = quickSettingManageList.value.find(item => storeAction.isQuickSettingSelected(item.id))
        if (firstMovable) {
            targetId = firstMovable.id
        }
    }
    ensureQuickSelection(dragSourceId.value, selected)
    moveQuickToTarget(dragSourceId.value, targetId)
    dragSourceId.value = ''
}

function onDropToLane(_: DragEvent, selected: boolean) {
    if (!dragSourceId.value) {
        return
    }
    ensureQuickSelection(dragSourceId.value, selected)
    const laneList = (selected ? enabledQuickSettingList.value : hiddenQuickSettingList.value)
        .filter(item => item.id !== pinnedQuickSettingId)
    if (laneList.length > 0) {
        const anchor = laneList[laneList.length - 1]
        if (anchor) {
            moveQuickToTarget(dragSourceId.value, anchor.id)
        }
    } else if (selected) {
        const firstMovable = quickSettingManageList.value.find(item => storeAction.isQuickSettingSelected(item.id))
        if (firstMovable) {
            moveQuickToTarget(dragSourceId.value, firstMovable.id)
        }
    }
    dragSourceId.value = ''
}

function shortcutTip(actionId: string, tipI18nKey?: string): string {
    const tip = tipI18nKey ? (i18n.value[tipI18nKey] || '') : ''
    const list = shortcutBindingList(actionId as ShortcutActionId)
    if (list.length > 0) {
        return `${tip ? `${tip} · ` : ''}${i18n.value.currentShortcut}: ${list.map(shortcutKeyLabel).join(' / ')}`
    }
    return tip
}

function shortcutKeyLabel(key: string): string {
    const found = shortcutKeyCandidates.find(item => item.key.toLowerCase() === key.toLowerCase())
    return found ? found.label : key
}

function shortcutBindingList(actionId: ShortcutActionId): string[] {
    const binding = store.shortcutBindings[actionId]
    if (!binding) {
        return []
    }
    return binding
        .split(',')
        .map(item => item.trim())
        .filter(item => item.length > 0)
}

function availableShortcutCandidates(actionId: ShortcutActionId): string[] {
    const selected = new Set(shortcutBindingList(actionId).map(item => item.toLowerCase()))
    return shortcutKeyCandidates
        .map(item => item.key)
        .filter(item => !selected.has(item.toLowerCase()))
}

function updateShortcutBindingList(actionId: ShortcutActionId, list: string[]) {
    storeAction.setShortcutBinding(actionId, list.join(','))
}

function removeShortcutBinding(actionId: ShortcutActionId, key: string) {
    const next = shortcutBindingList(actionId).filter(item => item.toLowerCase() !== key.toLowerCase())
    updateShortcutBindingList(actionId, next)
}

function toggleShortcutDropdown(actionId: ShortcutActionId) {
    if (openedShortcutDropdown.value === actionId) {
        openedShortcutDropdown.value = ''
    } else {
        openedShortcutDropdown.value = actionId
    }
}

function onPanelClick(event: MouseEvent) {
    if (!openedShortcutDropdown.value) {
        return
    }
    const target = event.target as HTMLElement | null
    if (target && target.closest('.ehunter-shortcut-add')) {
        return
    }
    openedShortcutDropdown.value = ''
}

function addShortcutBinding(actionId: ShortcutActionId, key: string) {
    const normalized = key.trim()
    if (!normalized) {
        return
    }
    const current = shortcutBindingList(actionId)
    if (current.some(item => item.toLowerCase() === normalized.toLowerCase())) {
        openedShortcutDropdown.value = ''
        return
    }
    current.push(normalized)
    updateShortcutBindingList(actionId, current)
    openedShortcutDropdown.value = ''
}

onMounted(() => {
    onContentScroll()
    if (contentRef.value) {
        contentRef.value.addEventListener('dragover', handleContentDragOver)
    }
})

onUnmounted(() => {
    if (contentRef.value) {
        contentRef.value.removeEventListener('dragover', handleContentDragOver)
    }
})
</script>

<style lang="scss" scoped>
@import '../style/_responsive';
@import '../style/_variables';

.ehunter-more-settings-modal {
    position: fixed;
    inset: 0;
    background:
        radial-gradient(1200px 700px at 12% 8%, rgba(132, 176, 255, 0.24), rgba(132, 176, 255, 0) 58%),
        radial-gradient(1000px 600px at 100% 100%, rgba(82, 205, 186, 0.2), rgba(82, 205, 186, 0) 55%),
        rgba(16, 24, 39, 0.46);
    backdrop-filter: blur(4px);
    z-index: 10020;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;

    > .ehunter-panel {
        position: relative;
        width: min(860px, 100%);
        height: min(640px, 100%);
        border-radius: var(--mj-radius-window, 5px);
        overflow: hidden;
        background: var(--mj-window-bg, #323232);
        border: 0.5px solid var(--mj-separator, rgba(255, 255, 255, 0.14));
        box-shadow: var(--mj-window-shadow);
        color: var(--mj-label);
        display: flex;
        flex-direction: column;

        > .ehunter-panel-header {
            display: flex;
            align-items: center;
            flex-direction: row;
            justify-content: flex-start;
            padding: 8px 44px 8px 14px;
            border-bottom: 1px solid var(--mj-separator);
            background: var(--mj-mat-titlebar);

            > h3 {
                margin: 0;
                font-size: 13px;
                color: var(--mj-label);
                font-weight: 700;
            }

            > .ehunter-close-btn {
                position: absolute;
                right: 10px;
                top: 6px;
                z-index: 2;
                width: 24px;
                height: 24px;
                border-radius: 5px;
                border: 0.5px solid var(--mj-control-border);
                color: var(--mj-label);
                background: var(--mj-control-bg);
                cursor: pointer;
                font-size: 15px;
                line-height: 1;
                display: flex;
                flex-direction: row;
                align-items: center;
                justify-content: center;

                &:hover {
                    background: var(--mj-fill-strong);
                }
            }
        }

        > .ehunter-panel-body {
            flex: 1;
            min-height: 0;
            display: flex;

            > .ehunter-left-nav {
                margin: 0;
                width: 176px;
                padding: 6px 0;
                display: flex;
                flex-direction: column;
                gap: 1px;
                border-right: 1px solid var(--mj-separator);
                background: var(--mj-mat-sidebar-opaque);

                > .ehunter-category {
                    border: none;
                    background: transparent;
                    text-align: left;
                    border-radius: 0;
                    font-size: 12.5px;
                    color: var(--mj-label);
                    padding: 5px 12px;
                    cursor: pointer;
                    font-weight: 400;

                    &:hover {
                        background: var(--mj-fill);
                    }

                    &.ehunter-active {
                        background: var(--mj-selection-bg);
                        color: var(--mj-accent-fg);
                        font-weight: 600;
                    }
                }
            }

            > .ehunter-content {
                flex: 1;
                min-width: 0;
                min-height: 0;
                overflow: auto;
                display: block;
                padding: 12px 14px;
                background: var(--mj-content-bg);
                scroll-behavior: smooth;

                > .ehunter-group {
                    display: block;
                    scroll-margin-top: 10px;
                    padding: 10px 12px;
                    border: 1px solid var(--mj-separator);
                    border-radius: 5px;
                    margin-bottom: 10px;
                    background: var(--mj-fill);

                    > h4 {
                        margin: 0 0 8px;
                        font-size: 12.5px;
                        color: var(--mj-label);
                        font-weight: 700;
                    }

                    > .ehunter-row {
                        display: flex;
                        flex-direction: row;
                        align-items: flex-start;
                        justify-content: space-between;
                        gap: 10px;
                        margin: 4px 0;
                        color: var(--mj-label);
                        min-height: 32px;
                        padding: 4px 0;

                        &:not(:last-child) {
                            border-bottom: 0.5px solid var(--mj-separator);
                        }

                        > .ehunter-label-block {
                            min-width: 0;
                            flex: 1;
                            flex-shrink: 0;
                            display: flex;
                            flex-direction: column;
                            gap: 2px;

                            > .ehunter-label {
                                font-size: 12.5px;
                                color: var(--mj-label);
                                font-weight: 500;
                            }

                            > .ehunter-tip {
                                margin: 0;
                                font-size: 11px;
                                line-height: 1.3;
                                color: var(--mj-label-2);
                                white-space: normal;
                                overflow-wrap: anywhere;
                                word-break: break-word;
                            }
                        }

                        > .ehunter-label {
                            font-size: 12.5px;
                            color: var(--mj-label);
                            font-weight: 500;
                            min-width: 110px;
                            flex-shrink: 0;
                        }

                        > :not(.ehunter-label):not(.ehunter-label-block) {
                            margin-left: auto;
                        }

                        > .ehunter-value {
                            font-size: 12px;
                            color: var(--mj-label-2);
                        }

                        > .ehunter-link {
                            color: var(--mj-link);
                            text-decoration: underline;
                            font-size: 12px;
                            word-break: break-all;
                            text-align: right;
                            max-width: 66%;
                        }

                        > .ehunter-danger {
                            border: 0.5px solid var(--mj-control-border);
                            border-radius: 5px;
                            background: var(--mj-control-bg);
                            color: var(--mj-red);
                            font-size: 12px;
                            padding: 4px 10px;
                            cursor: pointer;

                            &:hover {
                                background: var(--mj-fill-strong);
                            }
                        }

                        > .ehunter-action {
                            border: 0.5px solid var(--mj-control-border);
                            border-radius: 5px;
                            background: var(--mj-control-bg);
                            color: var(--mj-label);
                            font-size: 12px;
                            padding: 4px 10px;
                            cursor: pointer;
                            font-weight: 500;

                            &:hover {
                                background: var(--mj-fill-strong);
                            }
                        }
                    }

                    > .ehunter-quick-lanes {
                        display: flex;
                        flex-direction: column;
                        gap: 6px;
                        padding: 0 2px;

                        > .ehunter-lane-intro {
                            margin: 0;
                            font-size: 11px;
                            color: var(--mj-label-2);
                            line-height: 1.35;
                        }

                        > .ehunter-lane-divider {
                            width: 100%;
                            height: 1px;
                            background: var(--mj-separator);
                            margin: 2px 0;
                        }

                        > .ehunter-quick-lane {
                            display: flex;
                            flex-direction: column;
                            align-items: stretch;
                            padding: 0 2px;

                            > .ehunter-lane-header {
                                margin: 0;
                                font-size: 11.5px;
                                color: var(--mj-label);
                                font-weight: 700;
                            }

                            > .ehunter-lane-desc {
                                margin: 2px 0 4px;
                                font-size: 10.5px;
                                color: var(--mj-label-2);
                                line-height: 1.25;
                            }

                            > .ehunter-quick-item {
                                display: grid;
                                grid-template-columns: 16px minmax(0, 1fr) auto auto;
                                align-items: center;
                                gap: 6px;
                                width: 100%;
                                box-sizing: border-box;
                                border-radius: 4px;
                                border: 0.5px solid var(--mj-separator);
                                background: var(--mj-row-bg);
                                margin: 2px 0;
                                padding: 4px 8px;
                                cursor: grab;
                                user-select: none;
                                touch-action: manipulation;

                                * {
                                    user-select: none;
                                }

                                &:hover {
                                    background: var(--mj-fill);
                                }

                                > .ehunter-drag-handle {
                                    width: 10px;
                                    height: 10px;
                                    opacity: 0.65;
                                    background:
                                        radial-gradient(circle, var(--mj-label-2) 1.1px, transparent 1.2px) 0 0 / 6px 6px,
                                        radial-gradient(circle, var(--mj-label-2) 1.1px, transparent 1.2px) 3px 3px / 6px 6px;
                                }

                                > .ehunter-label {
                                    font-size: 12px;
                                    color: var(--mj-label);
                                    pointer-events: none;
                                }

                                > .ehunter-mode-tag {
                                    font-size: 10.5px;
                                    color: var(--mj-label-2);
                                    pointer-events: none;
                                }

                                > .ehunter-quick-actions {
                                    display: flex;
                                    flex-direction: row;
                                    align-items: center;
                                    gap: 4px;

                                    > .ehunter-quick-btn {
                                        width: 24px;
                                        height: 22px;
                                        border-radius: 4px;
                                        border: 0.5px solid var(--mj-control-border);
                                        background: var(--mj-control-bg);
                                        color: var(--mj-label);
                                        font-size: 11px;
                                        font-weight: 600;
                                        line-height: 1;
                                        padding: 0;
                                        cursor: pointer;
                                        display: flex;
                                        flex-direction: row;
                                        align-items: center;
                                        justify-content: center;

                                        &:disabled {
                                            opacity: 0.35;
                                            cursor: not-allowed;
                                        }
                                    }
                                }
                            }

                            &.ehunter-hidden {
                                > .ehunter-lane-header {
                                    color: var(--mj-label-2);
                                }

                                > .ehunter-quick-item {
                                    background: var(--mj-fill);
                                    opacity: 0.85;

                                    > .ehunter-label,
                                    > .ehunter-mode-tag {
                                        color: var(--mj-label-2);
                                    }
                                }
                            }
                        }
                    }

                    > .ehunter-shortcut-intro {
                        margin: 0 0 6px;
                        font-size: 11.5px;
                        line-height: 1.35;
                        color: var(--mj-label-2);
                    }
                }
            }
        }
    }
}

@include responsive($breakpoint-md) {
}

@media only screen and (max-width: 767px) {
    .ehunter-more-settings-modal {
        padding: 0;

        > .ehunter-panel {
            width: 100%;
            height: 100dvh;
            border-radius: 0;

            > .ehunter-panel-header {
                padding-top: calc(10px + var(--ehunter-safe-top, 0px));

                > .ehunter-close-btn {
                    top: calc(8px + var(--ehunter-safe-top, 0px));
                }
            }

            > .ehunter-panel-body {
                flex-direction: column;

                > .ehunter-left-nav {
                    width: 100%;
                    border-right: none;
                    border-bottom: 1px solid var(--mj-separator);
                    flex-direction: row;
                    overflow-x: auto;
                    scrollbar-width: none;
                    white-space: nowrap;
                    gap: 4px;
                    padding: 6px 8px;
                    box-sizing: border-box;

                    &::-webkit-scrollbar {
                        display: none;
                    }

                    > .ehunter-category {
                        flex-shrink: 0;
                        padding: 5px 10px;
                        border-radius: 4px;
                        font-size: 12px;
                    }
                }

                > .ehunter-content {
                    padding: 10px 10px calc(20px + var(--ehunter-safe-bottom, 0px));

                    > .ehunter-group {
                        > .ehunter-row {
                            > .ehunter-label-block {
                                min-width: 0;
                            }

                            > .ehunter-link {
                                max-width: 58%;
                            }
                        }
                    }
                }
            }
        }
    }
}

@media (hover: none), (pointer: coarse) {
    .ehunter-shortcut-chip > .ehunter-chip-remove {
        width: 10px;
        margin-left: 4px;
        opacity: 0.75;
    }
}

:deep(.drop-option > .text) {
    background: var(--mj-control-bg);
    border: 0.5px solid var(--mj-control-border);
    border-radius: 5px;
    color: var(--mj-label);
    font-weight: 500;
    padding: 0 8px;
}

:deep(.drop-option > .icon-drop-down) {
    fill: var(--mj-label-2);
}

:deep(.drop-option .options) {
    background: var(--mj-menu-bg);
    border: 0.5px solid var(--mj-separator);
    border-radius: 5px;
    box-shadow: var(--mj-modal-shadow);
}

.ehunter-shortcut-editor {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    flex-wrap: wrap;
    max-width: 56%;
}

.ehunter-shortcut-chips {
    display: flex;
    flex-direction: row;
    gap: 4px;
    flex-wrap: wrap;
    justify-content: flex-end;
}

.ehunter-shortcut-chip {
    border: 0.5px solid var(--mj-control-border);
    border-radius: 4px;
    background: var(--mj-control-bg);
    color: var(--mj-label);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    line-height: 1;
    padding: 3px 7px;
    max-width: 180px;
    cursor: pointer;

    &:hover {
        background: var(--mj-fill-strong);
    }

    > .ehunter-chip-key {
        display: block;
        font-weight: 600;
        font-family: var(--mj-font-mono);
        text-align: center;
    }

    > .ehunter-chip-remove {
        font-weight: 700;
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        width: 0;
        margin-left: 0;
        text-align: center;
        overflow: hidden;
        white-space: nowrap;
        opacity: 0;
        pointer-events: none;
        transition: width 0.12s ease, margin-left 0.12s ease, opacity 0.12s ease;
    }

    &:hover > .ehunter-chip-remove,
    &:focus-visible > .ehunter-chip-remove {
        width: 10px;
        margin-left: 4px;
        opacity: 0.8;
    }
}

.ehunter-shortcut-chip-list-enter-active,
.ehunter-shortcut-chip-list-leave-active {
    transition: opacity 0.14s ease, transform 0.14s ease;
}

.ehunter-shortcut-chip-list-move {
    transition: transform 0.14s ease;
}

.ehunter-shortcut-chip-list-enter-from,
.ehunter-shortcut-chip-list-leave-to {
    opacity: 0;
    transform: scale(0.92);
}

.ehunter-shortcut-add {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;
}

.ehunter-shortcut-add-btn {
    width: 22px;
    height: 22px;
    border-radius: 4px;
    border: 0.5px solid var(--mj-control-border);
    background: var(--mj-control-bg);
    color: var(--mj-label);
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
    text-align: center;
    padding: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    cursor: pointer;

    &:hover {
        background: var(--mj-fill-strong);
    }
}

.ehunter-shortcut-add-icon {
    display: block;
    line-height: 1;
    pointer-events: none;
}

.ehunter-shortcut-select {
    min-width: 110px;
    max-width: 150px;
    border: 0.5px solid var(--mj-control-border);
    border-radius: 4px;
    background: var(--mj-field-bg);
    color: var(--mj-label);
    font-size: 11px;
    line-height: 1.2;
    padding: 3px 6px;
}
</style>
