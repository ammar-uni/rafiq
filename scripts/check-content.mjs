import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DHIKR_CARDS, GOOD_DEEDS, OCCASION_CARDS, DAILY_DHIKR, SEASONAL_CARDS, PUBLIC_POSTS } from '../src/content.mjs';
import { assertReviewedContent, assertBalancedQuotationMarks } from '../src/content-review.mjs';
assertReviewedContent();
for (const file of ['reminder-posts.md', 'reminder-posts-21-40.md', 'reminder-posts-41-60.md', 'reminder-posts-61-85.md', 'reminder-posts-86-110.md', 'reminder-posts-111-160.md', 'reminder-posts-161-210.md', 'reminder-posts-211-260.md', 'reminder-posts-261-310.md', 'reminder-posts-311-360.md', 'reminder-posts-361-380.md', 'reminder-posts-381-420.md', 'hadith-reaudit-2026-10-28.md']) {
  assertBalancedQuotationMarks(readFileSync(new URL(`../docs/${file}`, import.meta.url), 'utf8'), `docs/${file}`);
}
const ids = new Set();
for (const card of [...DHIKR_CARDS, ...GOOD_DEEDS, ...Object.values(OCCASION_CARDS), ...DAILY_DHIKR, ...Object.values(SEASONAL_CARDS), ...PUBLIC_POSTS]) {
  assert.ok(!ids.has(card.id)); ids.add(card.id);
  assert.ok(/^[a-z-]+$/.test(card.id));
  assert.ok(card.title && (card.text || card.body || (card.morning && card.evening)));
  assert.ok(card.source.reference && card.source.publisher && /^\d{4}-\d{2}-\d{2}$/.test(card.source.checkedOn));
  const url = new URL(card.source.url);
  assert.equal(url.protocol, 'https:');
  assert.ok(['binbaz.org.sa', 'sunnah.com'].includes(url.hostname));
  if (url.hostname === 'binbaz.org.sa') assert.ok(/^\/(fatwas|audios)\/\d+\//.test(url.pathname));
  else assert.ok(card.source.citations.some(ref => ref.url === card.source.url));
}
console.log(`${DHIKR_CARDS.length} dhikr cards, ${GOOD_DEEDS.length} good-deed suggestions ${Object.keys(OCCASION_CARDS).length} occasion reminders and ${DAILY_DHIKR.length} morning/evening selections and ${Object.keys(SEASONAL_CARDS).length} seasonal cards and ${PUBLIC_POSTS.length} source-reviewed public posts match the source-review record. This detects unreviewed changes, not religious authenticity.`);
