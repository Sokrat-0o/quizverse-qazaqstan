import test from 'node:test';
import assert from 'node:assert/strict';
import { kk } from './locales/kk';
import { ru } from './locales/ru';
import { en } from './locales/en';
import {
  formatNumber,
  formatQuestionCount,
  translate,
  translateError,
} from './index';
import { getCategoryLabel, getModeDesc, getModeTitle, GAME_MODES } from '../data/i18n';

test('kk, ru, and en dictionaries have identical non-empty key sets', () => {
  const kkKeys = Object.keys(kk).sort();
  assert.deepEqual(Object.keys(ru).sort(), kkKeys);
  assert.deepEqual(Object.keys(en).sort(), kkKeys);

  for (const [locale, dict] of Object.entries({ kk, ru, en })) {
    for (const [key, value] of Object.entries(dict)) {
      assert.equal(typeof value, 'string', `${locale}.${key} must be a string`);
      assert.ok(value.trim().length > 0, `${locale}.${key} must not be empty`);
    }
  }
});

test('interpolation substitutes placeholders cleanly in all locales', () => {
  assert.equal(translate('kk', 'constructor.statusSaved', { title: 'Quiz', code: 'AB12' }), '«Quiz» сақталды! Код: AB12');
  assert.equal(translate('ru', 'constructor.statusSaved', { title: 'Quiz', code: 'AB12' }), '«Quiz» сохранена! Код: AB12');
  assert.equal(translate('en', 'constructor.statusSaved', { title: 'Quiz', code: 'AB12' }), '"Quiz" saved! Code: AB12');
});

test('translateError resolves known codes and falls back to errors.network', () => {
  assert.equal(translateError('kk', 'errors.room.notFound'), kk['errors.room.notFound']);
  assert.equal(translateError('ru', 'errors.room.notFound'), ru['errors.room.notFound']);
  assert.equal(translateError('en', 'errors.room.notFound'), en['errors.room.notFound']);
  assert.equal(translateError('en', 'errors.unknown.code'), en['errors.network']);
  assert.equal(translateError('ru', undefined), ru['errors.network']);
});

test('formatQuestionCount applies plural rules for kk, ru, and en', () => {
  assert.equal(formatQuestionCount('kk', 1), '1 сұрақ');
  assert.equal(formatQuestionCount('kk', 5), '5 сұрақ');

  assert.equal(formatQuestionCount('ru', 1), '1 вопрос');
  assert.equal(formatQuestionCount('ru', 2), '2 вопроса');
  assert.equal(formatQuestionCount('ru', 5), '5 вопросов');
  assert.equal(formatQuestionCount('ru', 11), '11 вопросов');
  assert.equal(formatQuestionCount('ru', 21), '21 вопрос');

  assert.equal(formatQuestionCount('en', 1), '1 question');
  assert.equal(formatQuestionCount('en', 5), '5 questions');
});

test('formatNumber formats via Intl for kk-KZ, ru-RU, and en-US', () => {
  assert.equal(formatNumber('en', 1234), '1,234');
  assert.ok(formatNumber('ru', 1234).includes('234'));
  assert.ok(formatNumber('kk', 1234).includes('234'));
});

test('every game mode and category resolves to non-raw localized text', () => {
  for (const lang of ['kk', 'ru', 'en'] as const) {
    for (const m of GAME_MODES) {
      const title = getModeTitle(m.id, lang);
      const desc = getModeDesc(m.id, lang);
      assert.ok(!title.startsWith('mode.'), `Raw key leaked: ${title}`);
      assert.ok(!desc.startsWith('mode.'), `Raw key leaked: ${desc}`);
    }
    for (const cat of ['leksika', 'grammatika', 'maqal', 'tarih', 'geografiya'] as const) {
      const label = getCategoryLabel(cat, lang);
      assert.ok(!label.startsWith('category.'), `Raw key leaked: ${label}`);
    }
  }
});

test('Kazakh dictionary preserves all 9 Kazakh-specific letters', () => {
  const allKk = Object.values(kk).join('');
  for (const glyph of 'әғқңөұүһі') {
    assert.ok(allKk.includes(glyph), `Missing Kazakh glyph "${glyph}" in kk dictionary`);
  }
});
