import type { ThumbInfo } from './model'

export interface EhNavLink {
  label: string
  url: string
  active: boolean
  isExternal?: boolean
}

export interface EhCategoryChip {
  bit: number
  id: string
  label: string
  colorClass: string
}

export const EH_CATEGORIES: EhCategoryChip[] = [
  { bit: 2, id: 'cat_2', label: 'Doujinshi', colorClass: 'ct2' },
  { bit: 4, id: 'cat_4', label: 'Manga', colorClass: 'ct3' },
  { bit: 8, id: 'cat_8', label: 'Artist CG', colorClass: 'ct4' },
  { bit: 16, id: 'cat_16', label: 'Game CG', colorClass: 'ct5' },
  { bit: 512, id: 'cat_512', label: 'Western', colorClass: 'cta' },
  { bit: 256, id: 'cat_256', label: 'Non-H', colorClass: 'ct9' },
  { bit: 32, id: 'cat_32', label: 'Image Set', colorClass: 'ct6' },
  { bit: 64, id: 'cat_64', label: 'Cosplay', colorClass: 'ct7' },
  { bit: 128, id: 'cat_128', label: 'Asian Porn', colorClass: 'ct8' },
  { bit: 1, id: 'cat_1', label: 'Misc', colorClass: 'ct1' }
]

export interface EhFavFolderChip {
  favcat: string
  label: string
  count: string
  active: boolean
  url: string
}

export interface EhGalleryTag {
  full: string
  label: string
  namespace?: string
  url: string
  weightClass: 'gt' | 'gtl' | 'gtw'
  isWatched?: boolean
}

export interface EhGalleryCardItem {
  gid: string
  token: string
  url: string
  title: string
  coverUrl: string
  coverWidth?: number
  coverHeight?: number
  category: string
  categoryClass: string
  categoryUrl?: string
  posted: string
  rating: number
  ratingEstimated: boolean
  pageCount: number
  pageCountText: string
  uploader: string
  uploaderUrl: string
  hasTorrents: boolean
  torrentPopupUrl?: string
  isFavorited: boolean
  favoriteTitle?: string
  favPopupUrl: string
  tags: EhGalleryTag[]
  watchedTags?: EhGalleryTag[]
  language?: string
  isTranslated?: boolean
  rankText?: string
  rankScore?: string
}

export interface EhToplistEntry {
  rank: string
  title: string
  url: string
}

export interface EhToplistBoard {
  title: string
  url: string
  entries: EhToplistEntry[]
}

export interface EhPaginationLink {
  label: string
  url?: string
  active?: boolean
  disabled?: boolean
}

export interface EhListSearchState {
  hasSearchBox: boolean
  actionUrl: string
  query: string
  fCats: number
  advSearch: boolean
  fSh: boolean
  fSto: boolean
  fSpf: string
  fSpt: string
  fSrdd: string
  fSfl: boolean
  fSfu: boolean
  fSft: boolean
  favCat: string
}

export interface EhListPageData {
  siteName: 'E-Hentai' | 'ExHentai'
  sectionType?: 'home' | 'watched' | 'popular' | 'favorites' | 'toplist' | 'other'
  pageTitle: string
  heading: string
  resultText: string
  emptyMessage: string
  navLinks: EhNavLink[]
  search: EhListSearchState
  favFolders: EhFavFolderChip[]
  items: EhGalleryCardItem[]
  toplistBoards: EhToplistBoard[]
  cursorNav: {
    firstUrl?: string
    prevUrl?: string
    nextUrl?: string
    lastUrl?: string
    rangeBaseUrl?: string
    minDate?: string
    maxDate?: string
    hasJumpSeek: boolean
  }
  numericPages: EhPaginationLink[]
  isTestMode?: boolean
}

export interface EhGalleryMetaRow {
  label: string
  value: string
  href?: string
}

export interface EhGalleryTagGroup {
  namespace: string
  tags: EhGalleryTag[]
}

export interface EhGalleryPreviewThumb {
  pageNumber: number
  title: string
  readerUrl: string
  thumbInfo: ThumbInfo
}

export interface EhGalleryComment {
  id: string
  author: string
  authorUrl?: string
  postedText: string
  scoreText: string
  isUploader: boolean
  bodyHtml: string
}

export interface EhGalleryDetailData {
  siteName: 'E-Hentai' | 'ExHentai'
  gid: string
  token: string
  url: string
  title: string
  subtitle: string
  coverUrl: string
  coverWidth: number
  coverHeight: number
  category: string
  categoryClass: string
  categoryUrl?: string
  uploader: string
  uploaderUrl?: string
  metaRows: EhGalleryMetaRow[]
  posted: string
  language: string
  fileSize: string
  pageCount: number
  lengthText: string
  favCountText: string
  ratingAverage: number
  ratingLabel: string
  ratingCount: string
  canRate: boolean
  isFavorited: boolean
  favoriteLabel: string
  favPopupUrl: string
  archivePopupUrl: string
  archiveLabel: string
  torrentPopupUrl?: string
  torrentLabel: string
  firstReadUrl: string
  navLinks: EhNavLink[]
  tagGroups: EhGalleryTagGroup[]
  showingText: string
  thumbs: EhGalleryPreviewThumb[]
  thumbPages: EhPaginationLink[]
  comments: EhGalleryComment[]
  isTestMode?: boolean
}

export interface EhMyTagSetOption {
  value: string
  label: string
  active: boolean
}

export interface EhMyTagItem {
  id: string
  name: string
  namespace?: string
  shortName: string
  url: string
  watched: boolean
  hidden: boolean
  color: string
  weight: string
}

export interface EhMyTagsPageData {
  siteName: 'E-Hentai' | 'ExHentai'
  pageTitle: string
  tagsets: EhMyTagSetOption[]
  currentTagset: string
  tagsetName: string
  tagsetEnabled: boolean
  tagsetColor: string
  tags: EhMyTagItem[]
  navLinks: EhNavLink[]
  hasForm: boolean
  apiUid?: string
  apiKey?: string
  isTestMode?: boolean
}
