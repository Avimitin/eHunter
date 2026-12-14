<template>
  <nav class="mj-menubar mj-mat mj-mat--titlebar" aria-label="Application menu bar">
    <ul role="menubar" class="menubar-list">
      <li
        v-for="menu in menus"
        :key="menu.id"
        role="none"
        class="menubar-item-wrap"
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          :aria-expanded="openMenuId === menu.id"
          :class="['menubar-trigger', { app: menu.isApp, open: openMenuId === menu.id }]"
          @click.stop="toggleMenu(menu.id)"
          @mouseenter="onHoverMenu(menu.id)"
        >
          {{ menu.label }}
        </button>

        <div
          v-if="openMenuId === menu.id"
          role="menu"
          :aria-label="menu.label"
          class="mj-menu mj-mat mj-mat--menu menubar-dropdown"
          @click.stop
        >
          <template v-for="(entry, idx) in menu.items" :key="entry.id || `sep-${idx}`">
            <div v-if="entry.separator" role="separator" class="menu-separator"></div>
            <div v-else-if="entry.header" role="presentation" class="menu-section-header">
              {{ entry.header }}
            </div>
            <button
              v-else
              type="button"
              :role="entry.checkRole || 'menuitem'"
              :aria-checked="entry.checkRole ? entry.checked : undefined"
              :aria-disabled="entry.disabled ? 'true' : undefined"
              :disabled="entry.disabled"
              :class="['mj-menuitem', { checked: entry.checked }]"
              @click="activateEntry(entry)"
            >
              <span class="menu-check-col" aria-hidden="true">{{ entry.checked ? '✓' : '' }}</span>
              <span class="menu-label-col">{{ entry.label }}</span>
              <kbd v-if="entry.shortcut" class="menu-kbd">{{ entry.shortcut }}</kbd>
            </button>
          </template>
        </div>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n, lang, setLang } from '../../store/i18n'
import {
  MOJAVE_ACCENTS,
  mojaveState,
  setMojaveAccent,
  setMojaveAppearance
} from '../../store/mojaveTheme'

export interface MojaveMenuAction {
  id: string
  label?: string
  header?: string
  separator?: boolean
  shortcut?: string
  checkRole?: 'menuitemcheckbox' | 'menuitemradio'
  checked?: boolean
  disabled?: boolean
  onSelect?: () => void
}

export interface MojaveMenuDefinition {
  id: string
  label: string
  isApp?: boolean
  items: MojaveMenuAction[]
}

const props = withDefaults(
  defineProps<{
    mode: 'list' | 'gallery'
    viewMode?: 'list' | 'grid'
    showSidebar?: boolean
    showFilterBar?: boolean
    showInspector?: boolean
    canPrev?: boolean
    canNext?: boolean
    canBack?: boolean
    hasStartRead?: boolean
    hasFav?: boolean
    hasTorrents?: boolean
    hasArchive?: boolean
  }>(),
  {
    viewMode: 'list',
    showSidebar: true,
    showFilterBar: true,
    showInspector: true,
    canPrev: false,
    canNext: false,
    canBack: false,
    hasStartRead: false,
    hasFav: false,
    hasTorrents: false,
    hasArchive: false
  }
)

const emit = defineEmits<{
  (e: 'close-original'): void
  (e: 'focus-search'): void
  (e: 'set-view', mode: 'list' | 'grid'): void
  (e: 'toggle-sidebar'): void
  (e: 'toggle-filter-bar'): void
  (e: 'toggle-inspector'): void
  (e: 'prev-page'): void
  (e: 'next-page'): void
  (e: 'go-back'): void
  (e: 'start-reading'): void
  (e: 'open-favorites'): void
  (e: 'open-torrents'): void
  (e: 'open-archive'): void
}>()

const openMenuId = ref<string | null>(null)

function accentTitle(acc: string): string {
  return acc.charAt(0).toUpperCase() + acc.slice(1)
}

const menus = computed<MojaveMenuDefinition[]>(() => {
  const appMenu: MojaveMenuDefinition = {
    id: 'app',
    label: 'eHunter',
    isApp: true,
    items: [
      { id: 'hdr-appearance', header: i18n.value.appearance },
      {
        id: 'theme-auto',
        label: i18n.value.appearanceAuto,
        checkRole: 'menuitemradio',
        checked: mojaveState.appearance === 'auto',
        onSelect: () => setMojaveAppearance('auto')
      },
      {
        id: 'theme-light',
        label: i18n.value.appearanceLight,
        checkRole: 'menuitemradio',
        checked: mojaveState.appearance === 'light',
        onSelect: () => setMojaveAppearance('light')
      },
      {
        id: 'theme-dark',
        label: i18n.value.appearanceDark,
        checkRole: 'menuitemradio',
        checked: mojaveState.appearance === 'dark',
        onSelect: () => setMojaveAppearance('dark')
      },
      { id: 'sep-acc', separator: true },
      { id: 'hdr-accent', header: i18n.value.accentColor },
      ...MOJAVE_ACCENTS.map((acc) => ({
        id: `accent-${acc}`,
        label: accentTitle(acc),
        checkRole: 'menuitemradio' as const,
        checked: mojaveState.accent === acc,
        onSelect: () => setMojaveAccent(acc)
      })),
      { id: 'sep-lang', separator: true },
      {
        id: 'lang-en',
        label: 'English',
        checkRole: 'menuitemradio',
        checked: lang.value === 'en',
        onSelect: () => setLang('en')
      },
      {
        id: 'lang-cn',
        label: '简体中文',
        checkRole: 'menuitemradio',
        checked: lang.value === 'cn',
        onSelect: () => setLang('cn')
      },
      {
        id: 'lang-jp',
        label: '日本語',
        checkRole: 'menuitemradio',
        checked: lang.value === 'jp',
        onSelect: () => setLang('jp')
      },
      { id: 'sep-orig', separator: true },
      {
        id: 'close-original',
        label: i18n.value.originalUi,
        shortcut: '⌘W',
        onSelect: () => emit('close-original')
      }
    ]
  }

  const fileMenu: MojaveMenuDefinition = {
    id: 'file',
    label: i18n.value.menuFile,
    items:
      props.mode === 'gallery'
        ? [
            {
              id: 'start-reading',
              label: i18n.value.startReading,
              shortcut: '↩',
              disabled: !props.hasStartRead,
              onSelect: () => emit('start-reading')
            },
            { id: 'sep-f1', separator: true },
            {
              id: 'fav',
              label: `${i18n.value.favoritesBtn}…`,
              disabled: !props.hasFav,
              onSelect: () => emit('open-favorites')
            },
            {
              id: 'torrents',
              label: `${i18n.value.torrentsBtn}…`,
              disabled: !props.hasTorrents,
              onSelect: () => emit('open-torrents')
            },
            {
              id: 'archive',
              label: `${i18n.value.archiveBtn}…`,
              disabled: !props.hasArchive,
              onSelect: () => emit('open-archive')
            }
          ]
        : [
            {
              id: 'find',
              label: `${i18n.value.searchBtn}…`,
              shortcut: '⌘F',
              onSelect: () => emit('focus-search')
            },
            { id: 'sep-f2', separator: true },
            {
              id: 'orig-file',
              label: i18n.value.originalUi,
              shortcut: '⌘W',
              onSelect: () => emit('close-original')
            }
          ]
  }

  const viewMenu: MojaveMenuDefinition = {
    id: 'view',
    label: i18n.value.menuView,
    items:
      props.mode === 'list'
        ? [
            {
              id: 'view-list',
              label: i18n.value.tableView,
              shortcut: '⌘1',
              checkRole: 'menuitemradio',
              checked: props.viewMode === 'list',
              onSelect: () => emit('set-view', 'list')
            },
            {
              id: 'view-grid',
              label: i18n.value.iconView,
              shortcut: '⌘2',
              checkRole: 'menuitemradio',
              checked: props.viewMode === 'grid',
              onSelect: () => emit('set-view', 'grid')
            },
            { id: 'sep-v1', separator: true },
            {
              id: 'toggle-sidebar',
              label: i18n.value.toggleSidebar,
              shortcut: '⌥⌘S',
              checkRole: 'menuitemcheckbox',
              checked: props.showSidebar,
              onSelect: () => emit('toggle-sidebar')
            },
            {
              id: 'toggle-filter',
              label: i18n.value.toggleFilterBar,
              shortcut: '⌥⌘F',
              checkRole: 'menuitemcheckbox',
              checked: props.showFilterBar,
              onSelect: () => emit('toggle-filter-bar')
            },
            {
              id: 'toggle-inspector',
              label: i18n.value.toggleInspector,
              shortcut: '⌥⌘I',
              checkRole: 'menuitemcheckbox',
              checked: props.showInspector,
              onSelect: () => emit('toggle-inspector')
            }
          ]
        : [
            {
              id: 'toggle-gallery-inspector',
              label: i18n.value.toggleInspector,
              shortcut: '⌥⌘I',
              checkRole: 'menuitemcheckbox',
              checked: props.showInspector,
              onSelect: () => emit('toggle-inspector')
            }
          ]
  }

  const goMenu: MojaveMenuDefinition = {
    id: 'go',
    label: i18n.value.menuGo,
    items: [
      {
        id: 'go-back',
        label: i18n.value.backToList,
        disabled: !props.canBack,
        onSelect: () => emit('go-back')
      },
      { id: 'sep-g1', separator: true },
      {
        id: 'go-prev',
        label: 'Previous Page',
        shortcut: '⌘[',
        disabled: !props.canPrev,
        onSelect: () => emit('prev-page')
      },
      {
        id: 'go-next',
        label: 'Next Page',
        shortcut: '⌘]',
        disabled: !props.canNext,
        onSelect: () => emit('next-page')
      }
    ]
  }

  const helpMenu: MojaveMenuDefinition = {
    id: 'help',
    label: i18n.value.menuHelp,
    items: [
      {
        id: 'help-original',
        label: i18n.value.originalUi,
        onSelect: () => emit('close-original')
      }
    ]
  }

  return [appMenu, fileMenu, viewMenu, goMenu, helpMenu]
})

function toggleMenu(id: string) {
  openMenuId.value = openMenuId.value === id ? null : id
}

function onHoverMenu(id: string) {
  if (openMenuId.value !== null && openMenuId.value !== id) {
    openMenuId.value = id
  }
}

function activateEntry(entry: MojaveMenuAction) {
  if (entry.disabled) {
    return
  }
  openMenuId.value = null
  entry.onSelect?.()
}

function handleDocumentPointerDown() {
  openMenuId.value = null
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    openMenuId.value = null
  }
}

onMounted(() => {
  window.addEventListener('pointerdown', handleDocumentPointerDown)
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', handleDocumentPointerDown)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style lang="scss" scoped>
.mj-menubar {
  width: 100%;
  height: 22px;
  padding: 0 8px;
  border-bottom: 0.5px solid var(--mj-separator);
  position: relative;
  z-index: 60;
  display: flex;
  flex-direction: row;
  align-items: center;
  user-select: none;

  @media (pointer: coarse) {
    height: 26px;
  }

  @media (max-width: 767px) {
    display: none;
  }

  > .menubar-list {
    list-style: none;
    margin: 0;
    padding: 0;
    height: 100%;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 2px;

    > .menubar-item-wrap {
      position: relative;
      height: 100%;
      display: flex;
      flex-direction: row;
      align-items: center;

      > .menubar-trigger {
        height: 100%;
        padding: 0 8px;
        border: 0;
        border-radius: 3px;
        background: transparent;
        color: var(--mj-label);
        font: 400 12px/1 var(--mj-font);
        cursor: default;
        white-space: nowrap;
        display: inline-flex;
        flex-direction: row;
        align-items: center;

        &.app {
          font-weight: 700;
        }

        &:hover,
        &.open {
          background: var(--mj-selection-bg);
          color: var(--mj-accent-fg);
        }
      }
    }
  }
}

.menubar-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 196px;
  max-height: 75dvh;
  overflow-y: auto;
  padding: 4px 0;
  border-radius: var(--mj-radius-menu);
  box-shadow: var(--mj-modal-shadow);
  z-index: 80;
  display: flex;
  flex-direction: column;

  > .menu-section-header {
    padding: 4px 10px 2px 22px;
    font-size: 11px;
    font-weight: 600;
    color: var(--mj-label-2);
  }

  > .menu-separator {
    height: 1px;
    margin: 4px 0;
    background: var(--mj-menu-separator);
  }

  > .mj-menuitem {
    width: 100%;
    height: 22px;
    padding: 0 10px 0 6px;
    border: 0;
    background: transparent;
    color: var(--mj-menu-label);
    font: 400 13px/1 var(--mj-font);
    text-align: left;
    cursor: default;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;

    @media (pointer: coarse) {
      height: 28px;
    }

    &:hover:not(:disabled) {
      background: var(--mj-selection-bg);
      color: var(--mj-accent-fg);

      > .menu-kbd {
        color: var(--mj-accent-fg);
      }
    }

    &:disabled {
      color: var(--mj-label-disabled);
    }

    > .menu-check-col {
      width: 14px;
      text-align: center;
      font-size: 11px;
      flex-shrink: 0;
    }

    > .menu-label-col {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
    }

    > .menu-kbd {
      font: 400 11px/1 var(--mj-font);
      color: var(--mj-label-2);
      margin-left: 12px;
      flex-shrink: 0;
    }
  }
}
</style>
