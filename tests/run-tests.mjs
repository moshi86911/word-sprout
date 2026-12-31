import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Core = require('../src/core.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wordbooks = JSON.parse(fs.readFileSync(path.join(root, 'src/wordbooks.json'), 'utf8'));
const books = wordbooks.books;
const appSource = fs.readFileSync(path.join(root, 'src/app.js'), 'utf8');
const TODAY = '2026-12-31';
const DAY = Core.DAY_MS;

let passed = 0;
let failed = 0;
function test(name, fn){
  try {
    fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (e) {
    failed++;
    console.error('  ✗ ' + name);
    console.error('    ' + String(e && e.message || e).split('\n').join('\n    '));
  }
}
function section(title){ console.log('\n' + title); }

function freshState(){
  const s = Core.freshState(TODAY);
  Core.ensureBooks(s, books);
  return s;
}
function freshWallet(){
  return { starleaf:0, dailyEarned:0, dailyDate:TODAY, replayEarned:0, replayDate:TODAY };
}

/* ---------- 1. 词库数据完整性 ---------- */
section('1. 词库数据完整性');
const itemZone = {};
{
  const idRe = /^ {2}([a-z_]+):\s*\{ id:/gm;
  let m;
  while ((m = idRe.exec(appSource))) itemZone[m[1]] = 'garden';
  const re = /^ {2}([a-z_]+):\s*\{[^\n]*?zone:'([a-z]+)'/gm;
  while ((m = re.exec(appSource))) itemZone[m[1]] = m[2];
}
const zonesOfItem = (id) => itemZone[id] || 'garden';

test('词书结构：4 本原创儿童词书，已移除 CET-4 / IELTS', () => {
  assert.deepEqual(books.map(b => b.id), ['starter', 'campus', 'life', 'world']);
  assert.ok(!books.some(b => b.id === 'cet4' || b.id === 'ielts'));
  assert.ok(!/cet4|ielts|CET-4|IELTS/i.test(JSON.stringify(wordbooks.books.map(b => ({ id:b.id, title:b.title, source:b.source })))));
});

test('总词量至少 200 词（实际 216 词）', () => {
  const total = books.reduce((n, b) => n + b.chapters.reduce((m, c) => m + c.lessons.reduce((k, l) => k + l.words.length, 0), 0), 0);
  assert.ok(total >= 200, '总词量 ' + total + ' 不足 200');
  assert.equal(total, 216);
});

test('每本词书的词量、关数、章数与结构声明一致', () => {
  books.forEach(book => {
    const lessons = book.chapters.flatMap(c => c.lessons);
    const words = lessons.flatMap(l => l.words);
    assert.equal(book.wordCount, words.length, book.id + ' wordCount');
    assert.equal(book.lessonCount, lessons.length, book.id + ' lessonCount');
    assert.equal(book.chapterCount, book.chapters.length, book.id + ' chapterCount');
    assert.ok(book.chapters.length >= 1);
    book.chapters.forEach(ch => {
      assert.equal(ch.lessons.length, 3, ch.id + ' 每章应有 3 关');
      ch.lessons.forEach(l => assert.equal(l.words.length, 6, l.id + ' 每关应有 6 词'));
      assert.ok(ch.reward && ch.reward.points > 0 && ch.reward.items);
      Object.keys(ch.reward.items).forEach(id => {
        assert.ok(itemZone[id], '章节奖励引用了不存在的物品 ' + id + ' @ ' + ch.id);
        assert.ok(ch.reward.items[id] > 0);
      });
    });
  });
});

test('每个词字段齐全（音标 / 中文 / 例句与翻译 / emoji / 搭配与中文）', () => {
  const fields = ['id', 'word', 'ipa', 'pos', 'cn', 'exampleEn', 'exampleZh', 'emoji', 'phrase', 'phraseZh'];
  books.forEach(book => book.chapters.forEach(ch => ch.lessons.forEach(l => l.words.forEach(w => {
    fields.forEach(f => {
      assert.ok(typeof w[f] === 'string' && w[f].trim().length > 0, book.id + '/' + l.id + '/' + w.id + ' 缺字段 ' + f);
    });
    assert.ok(/^\/.+\/$/.test(w.ipa), w.word + ' 音标格式不对：' + w.ipa);
    assert.ok(w.exampleEn.toLowerCase().includes(w.word.toLowerCase()), w.word + ' 的例句没有包含该词：' + w.exampleEn);
    assert.ok(/[\u4e00-\u9fff]/.test(w.exampleZh), w.word + ' 缺少中文翻译');
    assert.ok(/[\u4e00-\u9fff]/.test(w.phraseZh), w.word + ' 缺少搭配中文');
  }))));
});

test('词条 id 与单词全局无重复', () => {
  const ids = new Set();
  const words = new Set();
  books.forEach(book => book.chapters.forEach(ch => ch.lessons.forEach(l => l.words.forEach(w => {
    assert.ok(!ids.has(w.id), '重复 id: ' + w.id);
    ids.add(w.id);
    const wl = w.word.toLowerCase();
    assert.ok(!words.has(wl), '重复单词: ' + w.word);
    words.add(wl);
  }))));
});

test('章节奖励掉落与分区解锁顺序匹配（不提前掉未开放分区的关键物品）', () => {
  const allChapters = books.flatMap(b => b.chapters);
  allChapters.forEach((ch, i) => {
    const zones = Object.keys(ch.reward.items).map(zonesOfItem);
    let allowed;
    if (i <= 1) allowed = ['garden'];
    else if (i <= 6) allowed = ['garden', 'grassland'];
    else if (i === 7) allowed = ['garden', 'grassland', 'forest'];
    else allowed = ['garden', 'grassland', 'forest', 'ocean'];
    zones.forEach(z => assert.ok(allowed.includes(z), ch.id + ' 掉落了尚未开放分区的物品（' + z + '）'));
  });
});

/* ---------- 2. 积分与每日上限 ---------- */
section('2. 积分与每日上限');
test('每日学习积分上限 160，超出部分不再计入', () => {
  const w = freshWallet();
  assert.equal(Core.awardPoints(w, 150, 'first', TODAY), 150);
  assert.equal(Core.awardPoints(w, 50, 'chapter', TODAY), 10);
  assert.equal(w.dailyEarned, 160);
  assert.equal(w.starleaf, 160);
  assert.equal(Core.awardPoints(w, 20, 'first', TODAY), 0);
  assert.equal(w.starleaf, 160);
});

test('跨天重置每日额度与重练额度', () => {
  const w = freshWallet();
  Core.awardPoints(w, 160, 'first', TODAY);
  Core.awardPoints(w, 24, 'replay', TODAY);
  assert.equal(Core.awardPoints(w, 100, 'first', '2027-01-01'), 100);
  assert.equal(w.dailyEarned, 100);
  assert.equal(w.replayEarned, 0);
  assert.equal(w.dailyDate, '2027-01-01');
});

test('重练收益明显递减：答对 +1、完成 +4（首次为 +2、+12）', () => {
  assert.deepEqual(Core.pointsForCorrect('first'), { amount:2, source:'first' });
  assert.deepEqual(Core.pointsForComplete('first'), { amount:12, source:'first' });
  assert.deepEqual(Core.pointsForCorrect('replay'), { amount:1, source:'replay' });
  assert.deepEqual(Core.pointsForComplete('replay'), { amount:4, source:'replay' });
  assert.ok(Core.REWARD.replay.perCorrect < Core.REWARD.first.perCorrect);
  assert.ok(Core.REWARD.replay.complete < Core.REWARD.first.complete);
});

test('反复刷最简单一关不能顶满每日 160：重练每日最多 24 星叶', () => {
  const w = freshWallet();
  let total = 0;
  for (let i = 0; i < 40; i++) {
    total += Core.awardPoints(w, 6, 'replay', TODAY);
    total += Core.awardPoints(w, 4, 'replay', TODAY);
  }
  assert.equal(total, Core.REPLAY_DAILY_CAP);
  assert.equal(w.replayEarned, 24);
  assert.equal(w.dailyEarned, 24);
  assert.ok(w.dailyEarned < Core.DAILY_CAP);
  assert.equal(Core.awardPoints(w, 6, 'replay', TODAY), 0);
  // 正常学习和到期复习收益不受重练上限影响
  assert.equal(Core.awardPoints(w, 2, 'review', TODAY), 2);
  assert.equal(Core.awardPoints(w, 12, 'first', TODAY), 12);
  assert.equal(w.dailyEarned, 38);
});

test('到期复习仍有正反馈（答对 +2、完成 +6）', () => {
  const w = freshWallet();
  const c = Core.pointsForCorrect('review');
  const d = Core.pointsForComplete('review');
  assert.equal(Core.awardPoints(w, c.amount, c.source, TODAY), 2);
  assert.equal(Core.awardPoints(w, d.amount, d.source, TODAY), 6);
  assert.equal(w.dailyEarned, 8);
  assert.equal(w.replayEarned, 0);
});

/* ---------- 3. 解锁链 ---------- */
section('3. 解锁链与章节条件');
test('学院与花园区：1 枚徽章开放', () => {
  const s = freshState();
  assert.equal(Core.zoneUnlocked(s, 'school', books), true);
  assert.equal(Core.zoneUnlocked(s, 'garden', books), false);
  s.badges.total = 1;
  assert.equal(Core.zoneUnlocked(s, 'garden', books), true);
  assert.equal(Core.zoneUnlocked(s, 'home', books), true);
});

test('草地区：花园 1 星 + 2 枚徽章', () => {
  const s = freshState();
  s.badges.total = 2;
  assert.equal(Core.zoneUnlocked(s, 'grassland', books), false);
  s.zones.garden.stars = 1;
  assert.equal(Core.zoneUnlocked(s, 'grassland', books), true);
});

test('森林区：草地 1 星 + 3 枚徽章', () => {
  const s = freshState();
  s.zones.grassland.stars = 1;
  s.badges.total = 2;
  assert.equal(Core.zoneUnlocked(s, 'forest', books), false);
  s.badges.total = 3;
  assert.equal(Core.zoneUnlocked(s, 'forest', books), true);
});

test('海洋区：森林 1 星 + 完成任意 1 个章节', () => {
  const s = freshState();
  s.zones.forest.stars = 1;
  assert.equal(Core.zoneUnlocked(s, 'ocean', books), false);
  assert.equal(Core.chapterCompleteCount(s, books), 0);
  const ch = books[0].chapters[0];
  s.books[books[0].id].clearedLessons = ch.lessons.map(l => l.id);
  assert.equal(Core.chapterCompleteCount(s, books), 1);
  assert.equal(Core.zoneUnlocked(s, 'ocean', books), true);
});

test('保留区：四区各 ≥4 星 + 3 章 + 学业试炼通过', () => {
  const s = freshState();
  Core.HABITAT_ZONES.forEach(z => { s.zones[z].stars = 4; });
  // 取前 3 个章节（每章 3 关）
  const firstThree = books.flatMap(b => b.chapters.map(ch => ({ book:b, ch }))).slice(0, 3);
  firstThree.forEach(({ book, ch }) => {
    s.books[book.id].clearedLessons.push(...ch.lessons.map(l => l.id));
  });
  assert.equal(Core.chapterCompleteCount(s, books), 3);
  assert.equal(Core.reserveBaseReady(s, books), true);
  assert.equal(Core.zoneUnlocked(s, 'reserve', books), false);
  s.zones.reserve.trial.passed = true;
  assert.equal(Core.zoneUnlocked(s, 'reserve', books), true);
  // 把一区降到 3 星就不满足
  s.zones.ocean.stars = 3;
  assert.equal(Core.reserveBaseReady(s, books), false);
});

test('避免 4 星 + 3 章后仍能通过条件清单检查', () => {
  const s = freshState();
  Core.HABITAT_ZONES.forEach(z => { s.zones[z].stars = 4; });
  const checks = Core.unlockChecklist(s, 'reserve', books);
  assert.equal(checks.length, 3);
  assert.equal(checks[0].done, true);
  assert.equal(checks[1].done, false);
  assert.equal(checks[2].done, false);
});

/* ---------- 4. 间隔复习 ---------- */
section('4. 间隔复习排期');
const T0 = 1800000000000;

test('答对 1 次不再直接「已掌握」，按 1 / 3 / 7 天排期，最后一次才掌握', () => {
  const rec = Core.normalizeWordRec(null);
  Core.answerCorrect(rec, T0);
  assert.equal(rec.status, 'learning');
  assert.equal(rec.stage, 0);
  assert.equal(rec.dueAt, T0 + 1 * DAY);
  assert.equal(Core.isWordDue(rec, T0), false);
  assert.equal(Core.isWordDue(rec, T0 + 1 * DAY), true);

  Core.answerCorrect(rec, T0 + 1 * DAY);
  assert.equal(rec.status, 'learning');
  assert.equal(rec.stage, 1);
  assert.equal(rec.dueAt, T0 + 1 * DAY + 3 * DAY);

  Core.answerCorrect(rec, rec.dueAt);
  assert.equal(rec.status, 'learning');
  assert.equal(rec.stage, 2);
  assert.equal(rec.dueAt, T0 + 1 * DAY + 3 * DAY + 7 * DAY);

  Core.answerCorrect(rec, rec.dueAt);
  assert.equal(rec.status, 'mastered');
  assert.equal(rec.dueAt, null);
  assert.ok(rec.masteredAt > 0);
});

test('答错立即进入错词复习并缩短间隔', () => {
  const rec = Core.normalizeWordRec(null);
  Core.answerCorrect(rec, T0);
  Core.answerCorrect(rec, T0 + 1 * DAY);
  assert.equal(rec.stage, 1);
  Core.answerWrong(rec, T0 + 2 * DAY);
  assert.equal(rec.status, 'review');
  assert.equal(rec.stage, 0);
  assert.equal(rec.dueAt, T0 + 2 * DAY);
  assert.equal(Core.isWordDue(rec, T0 + 2 * DAY), true);
  // 复习答对后重新从 1 天开始
  Core.answerCorrect(rec, T0 + 2 * DAY);
  assert.equal(rec.status, 'learning');
  assert.equal(rec.stage, 0);
  assert.equal(rec.dueAt, T0 + 2 * DAY + 1 * DAY);
});

test('旧存档的 mastered / review 状态迁移不丢', () => {
  const mastered = Core.normalizeWordRec({ status:'mastered', correct:4, wrong:0, lastSeen:T0 });
  assert.equal(mastered.status, 'mastered');
  assert.equal(mastered.stage, Core.REVIEW_INTERVALS.length);
  assert.equal(mastered.dueAt, null);
  assert.equal(mastered.correct, 4);

  const review = Core.normalizeWordRec({ status:'review', correct:1, wrong:2, lastSeen:T0 });
  assert.equal(review.status, 'review');
  assert.equal(review.wrong, 2);
  assert.equal(Core.isWordDue(review, T0 + 1), true);

  const fresh = Core.normalizeWordRec({ status:'new', correct:0, wrong:0, lastSeen:null });
  assert.equal(fresh.status, 'new');
  assert.equal(Core.isWordDue(fresh, T0), false);
});

/* ---------- 5. 存档迁移与导入校验 ---------- */
section('5. 存档迁移与导入校验');
const legacyV2 = {
  version: 2,
  activeBookId: 'cet4',
  wallet: { starleaf: 123, dailyEarned: 20, dailyDate: TODAY },
  badges: { total: 9, lessonFirstClears: ['starter-c1-l1', 'cet4-c1-l1', 'ielts-c1-l1'] },
  daily: { date: TODAY, goal: 10, words: ['cet4:abandon'], goalAwarded: false },
  streak: { count: 3, lastGoalDate: '2026-12-30' },
  books: {
    starter: {
      words: { tiger: { status:'mastered', correct:3, wrong:0, lastSeen: 1000 } },
      clearedLessons: ['starter-c1-l1'],
      chapters: { 'starter-c1': { rewardClaimed: true } }
    },
    cet4: {
      words: { abandon: { status:'mastered', correct:1, wrong:0, lastSeen: 999 } },
      clearedLessons: ['cet4-c1-l1'],
      chapters: {}
    },
    ielts: { words: {}, clearedLessons: [], chapters: {} }
  },
  zones: {
    garden: { unlocked: true, stars: 4, plots: [{ species:'daisy', care:3, plantedAt:1 }, null, null, null, null, null], pets: [], missions: {} },
    grassland: { stars: 3, beds: [], animals: [], logs: [], missions: {} },
    forest: { stars: 2, beds: [], animals: [], logs: [], missions: {} },
    ocean: { stars: 1, beds: [], animals: [], logs: [], tidalCleans: 1, missions: {} },
    reserve: { observed: {}, sites: {}, ancientSeeds: 0, ferns: [], logs: [], trial: { passed:false, bestCorrect:0, attempts:0 }, lit:false, guardianBadge:false }
  },
  inventory: { seeds: { daisy: 1 }, tools: { watering_can: 1 }, cubs: {}, decor: {}, feed: {} },
  collection: { plants: ['daisy'], animals: [], meta: {} },
  companion: null,
  session: null,
  settings: { sound: false, restReminder: true },
  meta: { createdAt: 1, savedAt: 2, migratedFromV1: false }
};

test('旧 v2 存档（含 CET-4 / IELTS 进度）迁移不崩：积分、徽章、四区进度保留，已移除词书忽略', () => {
  const s = Core.normalizeState(legacyV2, books, TODAY);
  assert.equal(s.version, 3);
  assert.equal(s.wallet.starleaf, 123);
  assert.equal(s.badges.total, 9);
  assert.equal(s.zones.garden.stars, 4);
  assert.equal(s.zones.grassland.stars, 3);
  assert.equal(s.zones.forest.stars, 2);
  assert.equal(s.zones.ocean.stars, 1);
  assert.equal(s.books.cet4, undefined);
  assert.equal(s.books.ielts, undefined);
  assert.deepEqual(Object.keys(s.books).sort(), ['campus', 'life', 'starter', 'world']);
  assert.equal(s.activeBookId, 'starter');
  assert.ok(s.books.starter.clearedLessons.includes('starter-c1-l1'));
  assert.equal(s.books.starter.words.tiger.status, 'mastered');
  assert.equal(s.books.starter.words.tiger.stage, Core.REVIEW_INTERVALS.length);
  assert.equal(s.settings.sound, false);
  assert.equal(s.wallet.replayEarned, 0);
  assert.equal(s.wallet.replayDate, TODAY);
});

test('导出存档 → 导入恢复：进度一致', () => {
  const migrated = Core.normalizeState(legacyV2, books, TODAY);
  migrated.wallet.starleaf = 88;
  const text = JSON.stringify(Core.buildSaveFile(migrated, '2026-12-31T00:00:00Z'));
  const res = Core.parseSaveFile(text, books, TODAY);
  assert.equal(res.ok, true);
  assert.equal(res.state.wallet.starleaf, 88);
  assert.equal(res.state.badges.total, 9);
  assert.equal(res.state.zones.garden.stars, 4);
});

test('导入坏 JSON / 不兼容版本 / 缺字段都会报错且不改动现有进度', () => {
  const existing = freshState();
  existing.wallet.starleaf = 50;
  const snapshot = JSON.stringify(existing);

  const badJson = Core.parseSaveFile('{not json', books, TODAY);
  assert.equal(badJson.ok, false);
  assert.match(badJson.error, /JSON/);

  const empty = Core.parseSaveFile('', books, TODAY);
  assert.equal(empty.ok, false);

  const wrongShape = Core.parseSaveFile('[]', books, TODAY);
  assert.equal(wrongShape.ok, false);

  const wrongVersion = Core.parseSaveFile(JSON.stringify({ version: 99, wallet: {}, books: {}, zones: {} }), books, TODAY);
  assert.equal(wrongVersion.ok, false);
  assert.match(wrongVersion.error, /版本/);

  const missingFields = Core.parseSaveFile(JSON.stringify({ version: 3 }), books, TODAY);
  assert.equal(missingFields.ok, false);

  const wrappedBad = Core.parseSaveFile(JSON.stringify({ schema:'wordsprout.save', version: 99, state: {} }), books, TODAY);
  assert.equal(wrappedBad.ok, false);

  assert.equal(JSON.stringify(existing), snapshot, '现有进度不应被修改');
});

test('裸 v2 存档文件也能直接导入', () => {
  const res = Core.parseSaveFile(JSON.stringify(legacyV2), books, TODAY);
  assert.equal(res.ok, true);
  assert.equal(res.state.wallet.starleaf, 123);
});

test('normalizeDay 跨天会重置每日积分、每日单词与连续学习', () => {
  const s = freshState();
  s.wallet.dailyEarned = 100;
  s.wallet.replayEarned = 20;
  s.daily.words = ['starter:tiger'];
  s.streak.count = 3;
  s.streak.lastGoalDate = '2026-12-20';
  Core.normalizeDay(s, '2027-01-05');
  assert.equal(s.wallet.dailyEarned, 0);
  assert.equal(s.wallet.replayEarned, 0);
  assert.equal(s.daily.words.length, 0);
  assert.equal(s.streak.count, 0);
});

/* ---------- 汇总 ---------- */
console.log('\n' + (failed ? '✗' : '✓') + ' 测试结果：' + passed + ' 通过，' + failed + ' 失败');
if (failed) process.exit(1);
