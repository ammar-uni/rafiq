import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUBLIC_POSTS, DHIKR_CARDS, DAILY_DHIKR, GOOD_DEEDS, OCCASION_CARDS, SEASONAL_CARDS } from '../src/content.mjs';
import { publicPostSourcePayload } from '../src/messages.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const sources = JSON.parse(read('./fixtures/public-posts-381-420-sources.json'));
const added = PUBLIC_POSTS.slice(380, 420);
const normalize = text => text.normalize('NFKC').replaceAll('صلى الله عليه وسلم', '')
  .replace(/[\p{M}\u0640]/gu, '').replaceAll('ى', 'ي').replace(/[^\p{Script=Arabic}]/gu, '');
const quotes = (text, pattern) => [...text.matchAll(pattern)].map(match => normalize(match[1]));
const digits = value => String(value).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const core = ref => ref.collection + ':' + ref.number.replace(/[a-z]$/, '');

// Identify the first event or words of each narration independently of the rendered post.
const opening = [
  'أن رجلا قال يا رسول الله', 'دخل عثمان بن عفان', 'أن أهل قباء اقتتلوا', 'لأن أقول سبحان الله',
  'يعقد الشيطان على قافية', 'من فطر صائما', 'كان رسول الله إذا انصرف', 'من نام عن حزبه',
  'قلت يا رسول الله ألي', 'إذا دخل الرجل بيته', 'من صام يوما في سبيل الله', 'من أصبح منكم اليوم',
  'أن رسول الله سئل أي الكلام', 'دخل النبي فإذا حبل', 'الراحمون يرحمهم الرحمن', 'كنا يوما نصلي',
  'إذا دخل أحدكم المسجد', 'أن أبا قتادة طلب', 'أن رسول الله كان يقول', 'أن رسول الله ذكر يوم الجمعة',
  'لما قدم رسول الله المدينة', 'من سبح الله في دبر', 'من تطهر في بيته', 'جاءتني مسكينة تحمل',
  'أنه شكا إلى رسول الله', 'خير يوم طلعت عليه', 'بينما رجل يمشي بطريق', 'لقيني كعب بن عجرة',
  'إن في الليل لساعة', 'ذكر لرسول الله رجلان', 'كتب المغيرة بن شعبة', 'قال لي رسول الله يا عبد الله',
  'صلى بنا النبي العصر', 'أن النبي كان إذا كان في سفر', 'أحب البلاد إلى الله', 'كنت خلف رسول الله يوما',
  'من قال حين يسمع المؤذن أشهد', 'خرج معاوية على حلقة', 'تصدقوا فإنه يأتي عليكم', 'كان ابن الزبير يقول'
];

test('posts 381–420 preserve each narration, including exchanges, variants and closing words', () => {
  assert.equal(added.length, 40);
  assert.equal(sources.length, 40);
  assert.equal(opening.length, 40);
  const previous = [...PUBLIC_POSTS.slice(0, 380), ...DHIKR_CARDS, ...DAILY_DHIKR, ...GOOD_DEEDS,
    ...Object.values(OCCASION_CARDS), ...Object.values(SEASONAL_CARDS)];
  const references = new Set(previous.flatMap(card => card.source.citations.map(core)));
  const narrations = new Set(previous.map(card => quotes(card.body || card.text || '', /«([^»]+)»/gu).join('')));
  for (const [index, card] of added.entries()) {
    const source = sources[index];
    const [ref] = card.source.citations;
    assert.equal(card.editorialNumber, 381 + index);
    assert.equal(source.editorialNumber, card.editorialNumber);
    assert.equal(card.source.url, source.url);
    assert.equal(ref.url, source.url);
    assert.equal(card.source.checkedOn, source.retrievedOn);
    assert.ok(source.referenceText.endsWith(' ' + ref.number), card.id);
    assert.ok(!references.has(core(ref)), card.id + ': repeated reference');
    references.add(core(ref));

    // The six Tirmidhi reports end immediately before the compiler's judgment.
    const arabic = normalize(source.arabic);
    const start = arabic.indexOf(normalize(opening[index]));
    const end = ref.collection === 'tirmidhi' ? arabic.indexOf(normalize('قال أبو عيسى هذا حديث')) : arabic.length;
    assert.ok(start >= 0 && end > start, card.id);
    const body = normalize(card.body);
    assert.equal(body.slice(body.indexOf(normalize(opening[index]))), arabic.slice(start, end), card.id);
    const words = quotes(card.body, /«([^»]+)»/gu);
    assert.ok(words.length, card.id);
    assert.deepEqual(words, quotes(source.arabic, /"([^"]+)"/gu), card.id + ': quote boundaries');
    assert.ok(!narrations.has(words.join('')), card.id + ': repeated quotation');
    narrations.add(words.join(''));
  }
});

test('each Tirmidhi post shows the compiler’s full judgment after the matn and in its source details', () => {
  const review = read('../docs/reminder-posts-381-420.md').replaceAll('\r\n', '\n');
  const numbers = [];
  for (const [index, card] of added.entries()) {
    const [ref] = card.source.citations;
    if (ref.collection !== 'tirmidhi') continue;
    numbers.push(ref.number);
    // Take the whole sentence after the matn, including any qualification.
    const raw = sources[index].arabic.normalize('NFKC').replace(/[\p{M}ـ]/gu, '');
    const ruling = raw.match(/قال أبو عيسى (هذا حديث [^.]+?)\s*\./u)?.[1];
    assert.match(ruling, /^هذا حديث (حسن غريب من هذا الوجه|حسن صحيح(?: غريب)?|صحيح)$/u);
    assert.equal(card.source.reference, 'رواه الترمذي وقال: «' + ruling + '».');
    assert.doesNotMatch(card.body, /قال أبو عيسى|قال الترمذي|هذا حديث/u);
    const payload = JSON.stringify(publicPostSourcePayload(card.id));
    const section = review.split('## ' + digits(card.editorialNumber) + ' · ')[1].split('\n## ')[0];
    for (const part of ['قال الترمذي: «' + ruling + '».', ref.url]) {
      assert.ok(payload.includes(part) && section.includes(part), card.id);
    }
    assert.doesNotMatch(payload + section, /الألباني|صحيح الترمذي/u);
  }
  assert.deepEqual(numbers, ['3375', '807', '1924', '2485', '2685', '2516']);
});
