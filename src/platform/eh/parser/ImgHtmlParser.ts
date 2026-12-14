// a parser for album's img page
function resolveUrl(raw: string | null | undefined): string {
    if (!raw) {
        return '';
    }
    const decoded = raw.replace(/&amp;/g, '&').trim();
    if (!decoded) {
        return '';
    }
    try {
        return new URL(decoded, window.location.href).href;
    } catch {
        return decoded;
    }
}

export class ImgHtmlParser {
    private htmlText: string;
    private doc: Document;
    private i2: HTMLElement | undefined;
    private imgSizeInfo: [string, string] = ['800', '1130'];

    constructor(html: string) {
        this.htmlText = html;
        this.doc = new DOMParser().parseFromString(html, 'text/html');
        this._initI2Element();
        this._initImgSizeInfo();
    }

    private _initI2Element() {
        this.i2 = <HTMLElement>this.doc.querySelector('#i2');
        if (!this.i2) {
            throw new Error('ImgHtmlParser: i2 is undefined');
        }
    }

    private _initImgSizeInfo() {
        const i2Text = this.i2?.textContent || '';
        const dimMatch = i2Text.match(/::\s*(\d+)\s*x\s*(\d+)/i) || i2Text.match(/\b(\d+)\s*x\s*(\d+)\b/i);
        if (dimMatch) {
            this.imgSizeInfo = [dimMatch[1], dimMatch[2]];
            return;
        }
        const imgEl = this.doc.querySelector('img#img, #i3 img') as HTMLElement | null;
        const styleText = imgEl?.getAttribute('style') || '';
        const wMatch = styleText.match(/\bwidth\s*:\s*(\d+)px/i);
        const hMatch = styleText.match(/\bheight\s*:\s*(\d+)px/i);
        if (wMatch && hMatch) {
            this.imgSizeInfo = [wMatch[1], hMatch[1]];
        }
    }

    getTitle(): string {
        const elem = this.doc.querySelector('h1');
        return elem ? (elem.textContent || '').trim() : '';
    }

    getCurPageNum(): number {
        const spans = this.i2?.querySelectorAll('span') || [];
        return Number(spans[0]?.textContent || 1);
    }

    getPageCount(): number {
        const spans = this.i2?.querySelectorAll('span') || [];
        return Number(spans[1]?.textContent || 1);
    }

    getImgHeight(): number {
        return Number(this.imgSizeInfo[1].trim()) || 1130;
    }

    getImgWidth(): number {
        return Number(this.imgSizeInfo[0].trim()) || 800;
    }

    getPreciseHeightOfWidth(): number {
        const w = this.getImgWidth();
        const h = this.getImgHeight();
        return w > 0 && h > 0 ? h / w : 1.4125;
    }

    getIntroUrl(): string {
        const anchor = this.doc.querySelector('.sb a[href*="/g/"], #i5 a[href*="/g/"], a[href*="/g/"]');
        const rawHref = anchor?.getAttribute('href') || '';
        if (!rawHref) {
            throw new Error('ImgHtmlParser: intro url not found');
        }
        try {
            const parsed = new URL(rawHref, window.location.origin);
            return parsed.pathname.replace(/\?.*$/, '');
        } catch {
            return rawHref.replace(/^https?:\/\/[^/]+/i, '').replace(/\?.*$/, '');
        }
    }

    getAlbumId(): string {
        const m = this.getIntroUrl().match(/\/g\/(\d+)/);
        return m ? m[1] : '';
    }

    getImgId(): string {
        return window.location.pathname.split('/')[2] || '';
    }

    getNextImgId(): string {
        const nextAnchor = this.doc.querySelector('#i3 a[href], a#next[href]');
        const href = nextAnchor?.getAttribute('href') || '';
        const m = href.match(/\/s\/([0-9a-f]+)\//i);
        if (m) {
            return m[1];
        }
        return href.split('/')[4] || '';
    }

    getImgUrl(): string {
        const imgEl = this.doc.querySelector('img#img, #i3 img') as HTMLImageElement | null;
        const domSrc = resolveUrl(imgEl?.getAttribute('src'));
        if (domSrc) {
            return domSrc;
        }
        const rawMatch =
            this.htmlText.match(/<img\b[^>]*\bid=["']img["'][^>]*\bsrc=["']([^"']+)["']/i) ||
            this.htmlText.match(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*\bid=["']img["']/i);
        const regexSrc = resolveUrl(rawMatch?.[1]);
        if (regexSrc) {
            return regexSrc;
        }
        throw new Error('ImgHtmlParser: failed to extract #img src');
    }

    getOriginalImgUrl(): string {
        const origAnchor =
            this.doc.querySelector('#i7 a[href*="fullimg"], #i7 a[href], #i6 a[href*="fullimg"], a[href*="fullimg.php"], a[href*="fullimg"]') ||
            (() => {
                const items = this.doc.querySelector('#i6')?.children;
                if (items && items.length > 0) {
                    const last = items[items.length - 1];
                    return last.querySelector('a[href]');
                }
                return null;
            })();
        const href = resolveUrl(origAnchor?.getAttribute('href'));
        if (!href) {
            throw new Error('ERROR_NO_ORIGIN');
        }
        return href;
    }

    getSourceId(): string {
        const loadFailOnclick = this.doc.querySelector('#loadfail')?.getAttribute('onclick') || '';
        const imgOnerror = this.doc.querySelector('img#img')?.getAttribute('onerror') || '';
        const match = (loadFailOnclick + ' ' + imgOnerror).match(/nl\(['"]([^'"]+)['"]\)/);
        return match ? match[1] : '';
    }
}
