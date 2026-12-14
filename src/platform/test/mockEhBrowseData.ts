import { ThumbMode } from '../../../core/model/model'
import type { EhGalleryDetailData, EhListPageData, EhMyTagsPageData } from '../../../core/model/ehBrowse'

function makeSvgCoverDataUrl(title: string, hue: number): string {
  const safe = title.replace(/[<>&"']/g, '').slice(0, 18)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="250" height="350" viewBox="0 0 250 350"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="hsl(${hue},55%,28%)"/><stop offset="100%" stop-color="hsl(${(hue + 40) % 360},45%,14%)"/></linearGradient></defs><rect width="250" height="350" fill="url(#g)"/><rect x="16" y="16" width="218" height="318" rx="12" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/><text x="125" y="168" fill="#f3f4f6" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">${safe}</text><text x="125" y="198" fill="#9ca3af" font-family="sans-serif" font-size="13" text-anchor="middle">Mock Gallery Cover</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function getMockEhListData(): EhListPageData {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
  const tab = params.get('tab') || ''
  const sectionType: EhListPageData['sectionType'] =
    tab === 'watched' ? 'watched' : tab === 'popular' ? 'popular' : tab === 'fav' ? 'favorites' : 'home'

  return {
    siteName: 'E-Hentai',
    sectionType,
    pageTitle: 'E-Hentai Galleries - Preview Mode',
    heading:
      sectionType === 'watched'
        ? 'Watched'
        : sectionType === 'popular'
          ? 'Popular'
          : sectionType === 'favorites'
            ? 'Favorites'
            : 'E-Hentai Front Page (Mock Preview)',
    resultText: 'Found about 132,145 results.',
    emptyMessage: '',
    isTestMode: true,
    navLinks: [
      { label: 'Front Page', url: '?ehunterMode=eh-list', active: sectionType === 'home' },
      { label: 'Watched', url: '?ehunterMode=eh-list&tab=watched', active: sectionType === 'watched' },
      { label: 'Popular', url: '?ehunterMode=eh-list&tab=popular', active: sectionType === 'popular' },
      { label: 'Favorites', url: '?ehunterMode=eh-list&tab=fav', active: sectionType === 'favorites' },
      { label: 'My Tags', url: '?ehunterMode=eh-mytags', active: false },
      { label: 'Gallery Sample', url: '?ehunterMode=eh-gallery', active: false },
      { label: 'Reader Sample', url: '/', active: false }
    ],
    search: {
      hasSearchBox: true,
      actionUrl: '?ehunterMode=eh-list',
      query: '',
      fCats: 767,
      advSearch: false,
      fSh: false,
      fSto: false,
      fSpf: '',
      fSpt: '',
      fSrdd: '0',
      fSfl: false,
      fSfu: false,
      fSft: false,
      favCat: 'all'
    },
    favFolders:
      sectionType === 'favorites'
        ? [
            { favcat: 'all', label: 'All Favorites', count: '12', active: true, url: '?ehunterMode=eh-list&tab=fav' },
            { favcat: '0', label: 'Favorites 0', count: '5', active: false, url: '?ehunterMode=eh-list&tab=fav&favcat=0' },
            { favcat: '1', label: 'Artbooks', count: '4', active: false, url: '?ehunterMode=eh-list&tab=fav&favcat=1' },
            { favcat: '2', label: 'To Read', count: '3', active: false, url: '?ehunterMode=eh-list&tab=fav&favcat=2' }
          ]
        : [],
    items: [
      {
        gid: '4403849',
        token: '010f414cdb',
        url: '?ehunterMode=eh-gallery',
        title: '[shokupan] 20250914 Illustration Collection [Non-H]',
        coverUrl: makeSvgCoverDataUrl('shokupan 2025', 190),
        coverWidth: 250,
        coverHeight: 350,
        category: 'Non-H',
        categoryClass: 'ct9',
        posted: '2026-12-14 09:33',
        rating: 4.5,
        ratingEstimated: false,
        pageCount: 24,
        pageCountText: '24 pages',
        uploader: 'ninetydollardoujin',
        uploaderUrl: '?ehunterMode=eh-list&uploader=ninetydollardoujin',
        hasTorrents: true,
        torrentPopupUrl: '?ehunterMode=eh-gallery',
        isFavorited: true,
        favoriteTitle: 'Favorites 0',
        favPopupUrl: '?ehunterMode=eh-gallery',
        tags: [
          { full: 'artist:shokupan', label: 'shokupan', namespace: 'artist', url: '?ehunterMode=eh-list', weightClass: 'gt', isWatched: true },
          { full: 'language:japanese', label: 'japanese', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt' },
          { full: 'location:beach', label: 'beach', namespace: 'location', url: '?ehunterMode=eh-list', weightClass: 'gt', isWatched: true },
          { full: 'other:variant set', label: 'variant set', namespace: 'other', url: '?ehunterMode=eh-list', weightClass: 'gtl' }
        ],
        watchedTags: [
          { full: 'artist:shokupan', label: 'shokupan', namespace: 'artist', url: '?ehunterMode=eh-list', weightClass: 'gt', isWatched: true },
          { full: 'location:beach', label: 'beach', namespace: 'location', url: '?ehunterMode=eh-list', weightClass: 'gt', isWatched: true }
        ],
        language: 'Japanese',
        isTranslated: false
      },
      {
        gid: '4403621',
        token: '40968cad13',
        url: '?ehunterMode=eh-gallery',
        title: '(C107) [Atelier Horizon] Seaside Sketchbook Vol.4',
        coverUrl: makeSvgCoverDataUrl('Seaside Sketch', 35),
        coverWidth: 250,
        coverHeight: 350,
        category: 'Doujinshi',
        categoryClass: 'ct2',
        posted: '2026-12-14 06:46',
        rating: 4.0,
        ratingEstimated: true,
        pageCount: 36,
        pageCountText: '36 pages',
        uploader: 'neenee2',
        uploaderUrl: '?ehunterMode=eh-list',
        hasTorrents: false,
        isFavorited: false,
        favPopupUrl: '?ehunterMode=eh-gallery',
        tags: [
          { full: 'language:english', label: 'english', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt', isWatched: true },
          { full: 'language:translated', label: 'translated', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt' },
          { full: 'parody:original', label: 'original', namespace: 'parody', url: '?ehunterMode=eh-list', weightClass: 'gt' }
        ],
        watchedTags: [
          { full: 'language:english', label: 'english', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt', isWatched: true }
        ],
        language: 'English',
        isTranslated: true
      },
      {
        gid: '4403510',
        token: '8a1123bc90',
        url: '?ehunterMode=eh-gallery',
        title: '[Mochi Studio] Pixel Chronicles Complete Artbook',
        coverUrl: makeSvgCoverDataUrl('Pixel Artbook', 145),
        coverWidth: 250,
        coverHeight: 350,
        category: 'Artist CG',
        categoryClass: 'ct4',
        posted: '2026-12-13 22:18',
        rating: 5.0,
        ratingEstimated: false,
        pageCount: 68,
        pageCountText: '68 pages',
        uploader: 'artarchive',
        uploaderUrl: '?ehunterMode=eh-list',
        hasTorrents: true,
        isFavorited: false,
        favPopupUrl: '?ehunterMode=eh-gallery',
        tags: [
          { full: 'language:chinese', label: 'chinese', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt' },
          { full: 'other:full color', label: 'full color', namespace: 'other', url: '?ehunterMode=eh-list', weightClass: 'gt' }
        ],
        language: 'Chinese',
        isTranslated: true
      },
      {
        gid: '4403402',
        token: '7c99e1a021',
        url: '?ehunterMode=eh-gallery',
        title: '[Kurogane Works] Monochrome Comic Anthology Ch.1-3',
        coverUrl: makeSvgCoverDataUrl('Monochrome Ch1-3', 280),
        coverWidth: 250,
        coverHeight: 350,
        category: 'Manga',
        categoryClass: 'ct3',
        posted: '2026-12-13 18:05',
        rating: 3.5,
        ratingEstimated: false,
        pageCount: 48,
        pageCountText: '48 pages',
        uploader: 'manga_keeper',
        uploaderUrl: '?ehunterMode=eh-list',
        hasTorrents: false,
        isFavorited: false,
        favPopupUrl: '?ehunterMode=eh-gallery',
        tags: [
          { full: 'language:japanese', label: 'japanese', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt' },
          { full: 'other:anthology', label: 'anthology', namespace: 'other', url: '?ehunterMode=eh-list', weightClass: 'gtl' }
        ],
        language: 'Japanese',
        isTranslated: false
      }
    ],
    toplistBoards: [],
    cursorNav: {
      nextUrl: '?ehunterMode=eh-list&page=2',
      lastUrl: '?ehunterMode=eh-list&prev=1',
      rangeBaseUrl: '?ehunterMode=eh-list',
      minDate: '2007-03-20',
      maxDate: '2026-12-14',
      hasJumpSeek: true
    },
    numericPages: []
  }
}

export function getMockEhGalleryData(): EhGalleryDetailData {
  const thumbs = Array.from({ length: 12 }, (_, idx) => {
    const pageNumber = idx + 1
    return {
      pageNumber,
      title: `Page ${pageNumber}: 000${pageNumber}.png`,
      readerUrl: '/',
      thumbInfo: {
        id: `mock-${pageNumber}`,
        src: makeSvgCoverDataUrl(`Page ${pageNumber}`, (pageNumber * 28) % 360),
        mode: ThumbMode.IMG,
        offset: 0,
        width: 200,
        height: 280
      }
    }
  })

  return {
    siteName: 'E-Hentai',
    gid: '4403849',
    token: '010f414cdb',
    url: '?ehunterMode=eh-gallery',
    title: '[shokupan] 20250914 Illustration Collection [Non-H]',
    subtitle: '[食パン] 20250914 イラスト集',
    coverUrl: makeSvgCoverDataUrl('shokupan 2025', 190),
    coverWidth: 250,
    coverHeight: 354,
    category: 'Non-H',
    categoryClass: 'ct9',
    uploader: 'ninetydollardoujin',
    uploaderUrl: '?ehunterMode=eh-list',
    metaRows: [
      { label: 'Posted', value: '2026-12-14 09:33' },
      { label: 'Parent', value: 'None' },
      { label: 'Visible', value: 'Yes' },
      { label: 'Language', value: 'Japanese' },
      { label: 'File Size', value: '43.62 MiB' },
      { label: 'Length', value: '12 pages' },
      { label: 'Favorited', value: '128 times' }
    ],
    posted: '2026-12-14 09:33',
    language: 'Japanese',
    fileSize: '43.62 MiB',
    pageCount: 12,
    lengthText: '12 pages',
    favCountText: '128 times',
    ratingAverage: 4.5,
    ratingLabel: 'Average: 4.50',
    ratingCount: '24',
    canRate: false,
    isFavorited: false,
    favoriteLabel: 'Add to Favorites',
    favPopupUrl: '',
    archivePopupUrl: '',
    archiveLabel: 'Archive Download',
    torrentLabel: 'Torrents (0)',
    firstReadUrl: '/',
    navLinks: [
      { label: 'Front Page', url: '?ehunterMode=eh-list', active: false },
      { label: 'Popular', url: '?ehunterMode=eh-list&tab=popular', active: false },
      { label: 'Gallery Sample', url: '?ehunterMode=eh-gallery', active: true },
      { label: 'Reader Sample', url: '/', active: false }
    ],
    tagGroups: [
      {
        namespace: 'artist',
        tags: [{ full: 'artist:shokupan', label: 'shokupan', namespace: 'artist', url: '?ehunterMode=eh-list', weightClass: 'gt' }]
      },
      {
        namespace: 'language',
        tags: [{ full: 'language:japanese', label: 'japanese', namespace: 'language', url: '?ehunterMode=eh-list', weightClass: 'gt' }]
      },
      {
        namespace: 'location',
        tags: [{ full: 'location:beach', label: 'beach', namespace: 'location', url: '?ehunterMode=eh-list', weightClass: 'gtl' }]
      },
      {
        namespace: 'other',
        tags: [{ full: 'other:variant set', label: 'variant set', namespace: 'other', url: '?ehunterMode=eh-list', weightClass: 'gtl' }]
      }
    ],
    showingText: 'Showing 1 - 12 of 12 images',
    thumbs,
    thumbPages: [{ label: '1', active: true }],
    comments: [
      {
        id: 'comment_0',
        author: 'ninetydollardoujin',
        postedText: '14 December 2026, 09:33',
        scoreText: '',
        isUploader: true,
        bodyHtml: 'High-resolution webp release.<br>Click <b>Start Reading</b> above to launch the eHunter mobile manga viewer!'
      }
    ],
    isTestMode: true
  }
}

export function getMockEhMyTagsData(): EhMyTagsPageData {
  return {
    siteName: 'E-Hentai',
    pageTitle: 'My Tags - Preview Mode',
    tagsets: [
      { value: '1', label: 'Default Tagset', active: true },
      { value: '2', label: 'Artbooks', active: false }
    ],
    currentTagset: '1',
    tagsetName: 'Default Tagset',
    tagsetEnabled: true,
    tagsetColor: '',
    tags: [
      {
        id: '101',
        name: 'artist:shokupan',
        namespace: 'artist',
        shortName: 'shokupan',
        url: '?ehunterMode=eh-list',
        watched: true,
        hidden: false,
        color: '#3B6BB3',
        weight: '20'
      },
      {
        id: '102',
        name: 'language:english',
        namespace: 'language',
        shortName: 'english',
        url: '?ehunterMode=eh-list',
        watched: true,
        hidden: false,
        color: '',
        weight: '10'
      },
      {
        id: '103',
        name: 'other:gore',
        namespace: 'other',
        shortName: 'gore',
        url: '?ehunterMode=eh-list',
        watched: false,
        hidden: true,
        color: '#884444',
        weight: '-50'
      },
      {
        id: '104',
        name: 'location:beach',
        namespace: 'location',
        shortName: 'beach',
        url: '?ehunterMode=eh-list',
        watched: true,
        hidden: false,
        color: '',
        weight: '10'
      }
    ],
    navLinks: [
      { label: 'Front Page', url: '?ehunterMode=eh-list', active: false },
      { label: 'Watched', url: '?ehunterMode=eh-list&tab=watched', active: false },
      { label: 'Popular', url: '?ehunterMode=eh-list&tab=popular', active: false },
      { label: 'Favorites', url: '?ehunterMode=eh-list&tab=fav', active: false },
      { label: 'My Tags', url: '?ehunterMode=eh-mytags', active: true }
    ],
    hasForm: true,
    isTestMode: true
  }
}
