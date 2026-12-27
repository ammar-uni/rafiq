import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUBLIC_POSTS, DHIKR_CARDS, DAILY_DHIKR, GOOD_DEEDS, OCCASION_CARDS, SEASONAL_CARDS } from '../src/content.mjs';

const sources = JSON.parse(readFileSync(new URL('./fixtures/public-posts-361-380-sources.json', import.meta.url), 'utf8'));
// Match the complete narration while ignoring vowel marks and typography only.
const normalize = text => text.normalize('NFKC').replaceAll('صلى الله عليه وسلم', '')
  .replace(/[\p{M}\u0640]/gu, '').replaceAll('ى', 'ي').replace(/[^\p{Script=Arabic}]/gu, '');
const quotes = (text, pattern) => [...text.matchAll(pattern)].map(match => normalize(match[1]));
const coreReference = ref => `${ref.collection}:${ref.number.replace(/[a-z]$/u, '')}`;

// Boundaries were identified in each source before comparing the bot's copy.
// Starting at the first event or spoken words excludes the isnad without losing the matn.
const opening = [
  'كان رسول الله يسير', 'كان لرجل على النبي', 'من تعار من الليل', 'قلت يا نبي الله',
  'من قال حين يصبح', 'أيكم مال وارثه', 'المستبان ما قالا', 'أتى النبي',
  'حجبت النار', 'مدح رجل رجلا', 'أن زيد بن خالد', 'قال الله ثلاثة',
  'إن الله يقول لأهل الجنة', 'إذا قال الرجل', 'اللهم إني أعوذ بك من الكسل',
  'لله تسعة وتسعون', 'إذا أقبل الليل', 'إذا سمعتم صياح الديكة',
  'إن الله عز وجل يملي للظالم', 'إن أحب أسمائكم'
];

test('posts 361–380 preserve the complete selected narrations and quote boundaries without repeating earlier references', () => {
  const added = PUBLIC_POSTS.filter(card => card.editorialNumber >= 361 && card.editorialNumber <= 380);
  assert.equal(added.length, 20);
  assert.equal(sources.length, 20);
  const previous = [...PUBLIC_POSTS.slice(0, 360), ...DHIKR_CARDS, ...DAILY_DHIKR, ...GOOD_DEEDS, ...Object.values(OCCASION_CARDS), ...Object.values(SEASONAL_CARDS)];
  const references = new Set(previous.flatMap(card => card.source.citations.map(coreReference)));
  const narrations = new Set(previous.map(card => quotes(card.body || card.text || '', /«([^»]+)»/gu).join('')).filter(Boolean));

  for (const [index, card] of added.entries()) {
    const source = sources[index];
    const [reference] = card.source.citations;
    assert.equal(card.editorialNumber, 361 + index);
    assert.equal(source.editorialNumber, card.editorialNumber);
    assert.equal(card.source.url, source.url);
    assert.equal(card.source.checkedOn, source.retrievedOn);
    assert.ok(source.referenceText.endsWith(` ${reference.number}`), card.id);
    assert.ok(!references.has(coreReference(reference)), `${card.id}: repeated reference`);
    references.add(coreReference(reference));

    const arabic = normalize(source.arabic);
    const start = arabic.indexOf(normalize(opening[index]));
    assert.ok(start >= 0, `${card.id}: missing matn in source`);
    assert.ok(normalize(card.body).endsWith(arabic.slice(start)), `${card.id}: wording or context differs from source`);
    const propheticQuotes = quotes(card.body, /«([^»]+)»/gu);
    assert.deepEqual(propheticQuotes, quotes(source.arabic, /"([^"]+)"/gu), `${card.id}: quote boundaries differ from source`);
    if (propheticQuotes.length) {
      const signature = propheticQuotes.join('');
      assert.ok(!narrations.has(signature), `${card.id}: repeated prophetic wording`);
      narrations.add(signature);
    }
  }
});
