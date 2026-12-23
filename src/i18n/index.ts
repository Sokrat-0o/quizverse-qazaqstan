import type { Lang } from '../types/quiz';
import { kk, type I18nKey, type LocaleDict } from './locales/kk';
import { ru } from './locales/ru';
import { en } from './locales/en';

export type { I18nKey, LocaleDict };

export const DICTS: Record<Lang, LocaleDict> = { kk, ru, en };

const INTL_LOCALES: Record<Lang, string> = {
  kk: 'kk-KZ',
  ru: 'ru-RU',
  en: 'en-US',
};

export function translate(
  lang: Lang,
  key: I18nKey,
  params?: Record<string, string | number>,
): string {
  const dict = DICTS[lang] || kk;
  let template: string = dict[key] ?? kk[key] ?? '';
  if (!params) return template;
  for (const [k, v] of Object.entries(params)) {
    template = template.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return template;
}

/**
 * Translate a server/client error code safely; falls back to errors.network if unknown.
 */
export function translateError(lang: Lang, codeOrMessage?: string): string {
  if (!codeOrMessage) return translate(lang, 'errors.network');
  if (codeOrMessage in kk) {
    return translate(lang, codeOrMessage as I18nKey);
  }
  return translate(lang, 'errors.network');
}

export function formatNumber(lang: Lang, value: number): string {
  return new Intl.NumberFormat(INTL_LOCALES[lang]).format(value);
}

export function formatDate(lang: Lang, isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

/**
 * Language-aware question count formatting (handles Slavic/Kazakh/English pluralization cleanly).
 */
export function formatQuestionCount(lang: Lang, count: number): string {
  const n = Math.abs(Math.floor(count));
  if (lang === 'en') return `${n} ${n === 1 ? 'question' : 'questions'}`;
  if (lang === 'kk') return `${n} сұрақ`;
  // Russian plural forms
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 >= 11 && mod100 <= 19) return `${n} вопросов`;
  if (mod10 === 1) return `${n} вопрос`;
  if (mod10 >= 2 && mod10 <= 4) return `${n} вопроса`;
  return `${n} вопросов`;
}

/**
 * Updates <html lang>, <title>, and meta/og tags dynamically on language switch.
 */
export function syncDocumentLocale(lang: Lang): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  const title = translate(lang, 'meta.title');
  const desc = translate(lang, 'meta.description');
  document.title = title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };
  setMeta('meta[name="description"]', desc);
  setMeta('meta[property="og:title"]', title);
  setMeta('meta[property="og:description"]', desc);
}
