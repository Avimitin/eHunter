// a service for crossing platform
/* eslint-disable no-undef */

// hack for test
if (typeof chrome === 'undefined') {
    var chrome = { extension: null };
}

export default {
    storage: {
        get sync() {
            if (chrome && chrome.storage) {
                return chrome.storage.sync.QUOTA_BYTES ? chrome.storage.sync : chrome.storage.local;
            } else {
                return window.localStorage;
            }
        },
        // Reading localStorage can throw before the userscript even detects the site.
        get local() {
            return window.localStorage;
        }
    },
    storageGet(key, defaultValue = null) {
        try {
            if (typeof GM_getValue === 'function') {
                return GM_getValue(key, defaultValue);
            }
        } catch (e) {
        }
        try {
            let val = window.localStorage.getItem(key);
            return val === null ? defaultValue : val;
        } catch (e) {
            return defaultValue;
        }
    },
    storageSet(key, value) {
        try {
            if (typeof GM_setValue === 'function') {
                GM_setValue(key, value);
                return true;
            }
        } catch (e) {
        }
        try {
            let val = value;
            if (typeof value !== 'string') {
                val = JSON.stringify(value);
            }
            window.localStorage.setItem(key, val);
            return true;
        } catch (e) {
            return false;
        }
    },
    storageRemove(key) {
        try {
            if (typeof GM_deleteValue === 'function') {
                GM_deleteValue(key);
                return true;
            }
        } catch (e) {
        }
        try {
            window.localStorage.removeItem(key);
            return true;
        } catch (e) {
            return false;
        }
    },
    storageClear() {
        try {
            if (typeof GM_listValues === 'function' && typeof GM_deleteValue === 'function') {
                const keys = GM_listValues();
                if (Array.isArray(keys)) {
                    keys.forEach(key => {
                        try {
                            GM_deleteValue(key);
                        } catch (e) {
                        }
                    });
                }
            }
        } catch (e) {
        }
        try {
            window.localStorage.clear();
            return true;
        } catch (e) {
            return false;
        }
    },
    getExtension() {
        return chrome.extension;
    },
    fetch(url, option) {
        /* eslint-disable camelcase */
        const method = option?.method || 'GET';
        let isSameOrigin = false;
        try {
            isSameOrigin = new URL(url, window.location.href).origin === window.location.origin;
        } catch (e) {
        }

        if (!isSameOrigin && typeof GM_info !== 'undefined' && GM_info.version && typeof GM_xmlhttpRequest === 'function') {
            return new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method,
                    url,
                    onload: x => {
                        let responseText = x.responseText;
                        x.text = async function() {
                            return responseText;
                        }
                        resolve(x);
                    },
                    onerror: e => {
                        reject(`GM_xhr error, ${e.status}`);
                    }
                });
            });
        }

        if (!isSameOrigin && typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
            return new Promise((resolve, reject) => {
                GM.xmlHttpRequest({
                    method,
                    url,
                    onload: x => {
                        let responseText = x.responseText;
                        x.text = async function() {
                            return responseText;
                        }
                        resolve(x);
                    },
                    onerror: e => {
                        reject(`GM.xhr error, ${e.status}`);
                    }
                });
            });
        }

        return window.fetch(url, { credentials: 'include', ...(option || {}) });
    }
};
