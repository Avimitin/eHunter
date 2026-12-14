import { reactive, ref, computed } from 'vue'
import i18nText from '../assets/i18n'

const langMap: any = {cn: {}, en: {}, jp: {}}
for (let key in i18nText) {
    for (let langKey in i18nText[key]) {
        langMap[langKey][key] = i18nText[key][langKey]
    }
}

export const lang = ref<string>('en')
let uaLang = navigator.language.toLowerCase()
switch (true) {
    case uaLang.startsWith('en'):
        lang.value = 'en'
        break
    case uaLang.startsWith('zh'):
        lang.value = 'cn'
        break
    case uaLang.endsWith('jp') || uaLang.startsWith('ja'):
        lang.value = 'jp'
        break
    default:
        lang.value = 'en'
        break
}

export const i18n = computed(() => {
    return langMap[lang.value] || langMap.en
})

export function setLang(nextLang: 'cn' | 'en' | 'jp') {
    lang.value = nextLang
}

export const layoutI18nKeys = {
    dockLeft: 'dockLeft',
    dockRight: 'dockRight',
    dockBottom: 'dockBottom',
    resizePanel: 'resizePanel',
} as const
