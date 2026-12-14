import type { ImgPageInfo, ThumbInfo } from '../../../../core/model/model'
import { ThumbMode } from '../../../../core/model/model'

function normalizeHref(raw: string | null | undefined): string {
    if (!raw) {
        return '';
    }
    try {
        const u = new URL(raw.trim(), window.location.origin);
        return `${u.pathname}${u.search}`;
    } catch {
        const m = raw.match(/\/s\/.*$/);
        return m ? m[0] : raw;
    }
}

function normalizeImageUrl(raw: string | null | undefined): string {
    if (!raw) {
        return '';
    }
    const cleaned = raw.trim().replace(/^['"]|['"]$/g, '');
    if (!cleaned) {
        return '';
    }
    try {
        return new URL(cleaned, window.location.origin).href;
    } catch {
        return cleaned;
    }
}

// a parser for album's intro page
export class IntroHtmlParser {
    private doc: Document;
    private reqUrl: string;

    constructor(html: string, reqUrl: string) {
        this.reqUrl = reqUrl || '';
        this.doc = new DOMParser().parseFromString(html || '', 'text/html');
    }

    getImgUrls(): Array<ImgPageInfo> {
        if (!this._isValidIntroPage()) {
            return [];
        }
        const gdt = this.doc.querySelector('#gdt');
        if (!gdt) {
            return [];
        }

        const results: Array<ImgPageInfo> = [];
        const gdtmNodes = gdt.querySelectorAll('.gdtm');
        const gdtlNodes = gdt.querySelectorAll('.gdtl');

        if (gdtmNodes.length === 0 && gdtlNodes.length === 0) {
            const items = Array.from(gdt.querySelectorAll('a[href*="/s/"]'));
            for (const item of items) {
                const pageUrl = normalizeHref(item.getAttribute('href'));
                if (!pageUrl) {
                    continue;
                }
                const styleTarget = item.querySelector('div[style]') || item;
                const styleText = styleTarget.getAttribute('style') || '';
                const wMatch = styleText.match(/width\s*:\s*(\d+)px/i);
                const hMatch = styleText.match(/height\s*:\s*(\d+)px/i);
                const thumbWidth = wMatch ? Number(wMatch[1]) : 200;
                const thumbHeight = hMatch ? Number(hMatch[1]) : 280;

                const bgMatch = styleText.match(
                    /background\s*:\s*transparent\s+url\(([^)]+)\)\s*([-0-9px.\s]+)no-repeat/i
                ) || styleText.match(/url\(([^)]+)\)\s*([-0-9px.\s]+)/i);

                if (bgMatch) {
                    const bgUrl = normalizeImageUrl(bgMatch[1]);
                    const bgPos = (bgMatch[2] || '0 0').trim();
                    const thumbStyle = `background:transparent url(${bgUrl}) ${bgPos} no-repeat`;
                    results.push({
                        id: pageUrl,
                        index: 0,
                        pageUrl,
                        src: '',
                        thumbHeight,
                        thumbWidth,
                        heightOfWidth: thumbWidth > 0 ? thumbHeight / thumbWidth : 1.4,
                        thumbStyle,
                    });
                    continue;
                }

                const imgEl = item.querySelector('img');
                const thumbImgSrc = normalizeImageUrl(imgEl?.getAttribute('data-src') || imgEl?.getAttribute('src'));
                results.push({
                    id: pageUrl,
                    index: 0,
                    pageUrl,
                    src: '',
                    thumbHeight,
                    thumbWidth,
                    heightOfWidth: thumbWidth > 0 ? thumbHeight / thumbWidth : 1.4,
                    thumbStyle: '',
                    thumbImgSrc,
                });
            }
            return results;
        }

        if (gdtlNodes.length > 0) {
            gdtlNodes.forEach((item) => {
                const anchor = item.querySelector('a[href*="/s/"]') || item.closest('a[href*="/s/"]');
                const pageUrl = normalizeHref(anchor?.getAttribute('href'));
                if (!pageUrl) {
                    return;
                }
                const img = item.querySelector('img');
                const thumbImgSrc = normalizeImageUrl(img?.getAttribute('data-src') || img?.getAttribute('src'));
                const w = Number(img?.getAttribute('width')) || 200;
                const h = Number(img?.getAttribute('height')) || 283;
                results.push({
                    id: pageUrl,
                    index: 0,
                    pageUrl,
                    src: '',
                    thumbHeight: h,
                    thumbWidth: w,
                    heightOfWidth: h / w,
                    thumbStyle: '',
                    thumbImgSrc,
                });
            });
            return results;
        }

        gdtmNodes.forEach((item) => {
            const anchor = item.querySelector('a[href*="/s/"]');
            const pageUrl = normalizeHref(anchor?.getAttribute('href'));
            if (!pageUrl) {
                return;
            }
            const firstDiv = item.children[0] as HTMLElement | undefined;
            const styleText = firstDiv?.getAttribute('style') || item.getAttribute('style') || '';
            const wMatch = styleText.match(/width\s*:\s*(\d+)px/i);
            const hMatch = styleText.match(/height\s*:\s*(\d+)px/i);
            const thumbWidth = wMatch ? Number(wMatch[1]) : 100;
            const thumbHeight = hMatch ? Number(hMatch[1]) : 144;
            const bgMatch = styleText.match(/url\(([^)]+)\)\s*([-0-9px.\s]+)/i);
            const thumbStyle = bgMatch
                ? `background:transparent url(${normalizeImageUrl(bgMatch[1])}) ${(bgMatch[2] || '0 0').trim()} no-repeat`
                : '';
            const img = item.querySelector('img');
            const thumbImgSrc = thumbStyle
                ? ''
                : normalizeImageUrl(img?.getAttribute('data-src') || img?.getAttribute('src'));
            results.push({
                id: pageUrl,
                index: 0,
                pageUrl,
                src: '',
                thumbHeight,
                thumbWidth,
                heightOfWidth: thumbWidth > 0 ? thumbHeight / thumbWidth : 1.44,
                thumbStyle,
                thumbImgSrc,
            });
        });

        return results;
    }

    getThumbObjList(sumOfPage: number, albumId: string): Array<ThumbInfo> {
        return this._computeThumbList(this._getThumbImgList(albumId, sumOfPage), sumOfPage);
    }

    _getThumbKeyId(): string {
        const firstChild = this.doc.querySelector('#gdt')?.children[0];
        const raw = firstChild?.innerHTML.match(/url\((https?:[^)]+)\)/i)?.[1] || '';
        const cleanUrl = raw.replace(/^['"]|['"]$/g, '');
        const suffixMatch = cleanUrl.match(/[0-9-]{3,20}\./);
        if (!cleanUrl || !suffixMatch) {
            return cleanUrl;
        }
        return cleanUrl.replace(suffixMatch[0], '__PLACE_HOLDER__');
    }

    _getThumbPageCount(sumOfPage: number): number {
        if (sumOfPage < 20) {
            return 1;
        }
        const remainder = sumOfPage % 20;
        return remainder > 0 ? Math.floor(sumOfPage / 20) + 1 : Math.floor(sumOfPage / 20);
    }

    _getThumbImgList(albumId: string, sumOfPage: number): string[] {
        const thumbKeyId = this._getThumbKeyId();
        const imgList: string[] = [];
        for (let i = 0; i < this._getThumbPageCount(sumOfPage); i++) {
            if (thumbKeyId.includes('__PLACE_HOLDER__')) {
                const url = thumbKeyId.replace('__PLACE_HOLDER__', `${albumId}-${i < 10 ? '0' + i : i}.`);
                imgList.push(url);
            } else {
                imgList.push(`${thumbKeyId}/${albumId}-${i < 10 ? '0' + i : i}.jpg`);
            }
        }
        return imgList;
    }

    _getTruePageIndex(): number {
        const ptds = this.doc.querySelector('.ptds');
        const val = Number(ptds?.textContent?.trim() || '1');
        return Number.isFinite(val) && val > 0 ? val - 1 : 0;
    }

    _isValidIntroPage(): boolean {
        if (this.reqUrl && this.reqUrl.includes('?p=')) {
            const pMatch = this.reqUrl.match(/[?&]p=(\d+)/);
            if (pMatch) {
                const reqIndex = Number(pMatch[1]);
                if (this._getTruePageIndex() !== reqIndex) {
                    return false;
                }
            }
        }
        return true;
    }

    _computeThumbList(imgList: string[], sumOfPage: number): Array<ThumbInfo> {
        const thumbObjList: Array<ThumbInfo> = [];
        for (let i = 0; i < imgList.length; i++) {
            for (let t = 0; t < 20; t++) {
                if (i !== imgList.length - 1 || t < (sumOfPage % 20 || 20)) {
                    thumbObjList.push({
                        id: imgList[i] + t,
                        src: imgList[i],
                        mode: ThumbMode.SPIRIT,
                        offset: t * 100,
                        style: '',
                        height: 0,
                        width: 0,
                    });
                }
            }
        }
        return thumbObjList;
    }

    getMaxPageNumber(): number {
        const pageElements = this.doc.querySelectorAll('.gtb table.ptt td, .gtb table.ptb td, table.ptt td, table.ptb td');
        let maxPageNumber = 1;
        pageElements.forEach((element) => {
            const pageNumber = parseInt((element.textContent || '').trim(), 10);
            if (!isNaN(pageNumber) && pageNumber > maxPageNumber) {
                maxPageNumber = pageNumber;
            }
        });
        return maxPageNumber;
    }
}
