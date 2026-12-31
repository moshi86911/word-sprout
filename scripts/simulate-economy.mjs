// 主线通关经济模拟：只玩首通主线（不重练刷分），每天 N 个小关，看看四区解锁与试炼大约在第几天。
// 运行：node scripts/simulate-economy.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Core = require('../src/core.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const books = JSON.parse(fs.readFileSync(path.join(root, 'src/wordbooks.json'), 'utf8')).books;

const ZONE_NAME = { garden:'花园区', grassland:'草地区', forest:'森林区', ocean:'海洋区', reserve:'保留区' };
const ALL_CHAPTERS = books.flatMap(book => book.chapters.map(chapter => ({ book, chapter })));
const ALL_LESSONS = [];
ALL_CHAPTERS.forEach(({ book, chapter }) => chapter.lessons.forEach(lesson => ALL_LESSONS.push({
  bookId: book.id,
  lessonId: lesson.id,
  chapterId: chapter.id,
  chapterTitle: chapter.title,
  chapterLessonIds: chapter.lessons.map(l => l.id),
  reward: chapter.reward
})));

function simulate(lessonsPerDay){
  const inv = {};
  const have = (id) => inv[id] || 0;
  const take = (ids, n) => {
    const taken = [];
    for (const id of ids) {
      while (taken.length < n && have(id) > 0) { inv[id]--; taken.push(id); }
    }
    return taken;
  };

  const clearedByBook = {};
  const doneChapters = new Set();
  const events = {};
  const mark = (key, day, text) => { if (!(key in events)) events[key] = { day, text }; };

  let day = 0;
  let cursor = 0;
  let earnedTotal = 0;
  let spentTotal = 0;
  let balance = 0;
  let chaptersDone = 0;
  let badges = 0;
  let trialPassed = false;
  let boughtTurtle = false;

  const project = {
    garden: { planted: 0, species: new Set(), bloomed: 0, pets: 0, decor: 0 },
    grassland: { beds: 0, animals: 0, species: new Set() },
    forest: { shrub: 0, fruit: 0, tall: 0, animals: 0, species: new Set() },
    ocean: { seaweed: 0, coral: 0, cleans: 0, animals: 0, species: new Set() }
  };
  let stars = { garden: 0, grassland: 0, forest: 0, ocean: 0 };

  const applyProgress = () => {
    const g = project.garden;
    const gSeeds = take(['daisy', 'tulip', 'sunflower', 'rose'], Math.max(0, 4 - g.planted));
    gSeeds.forEach(id => { g.planted++; g.species.add(id); g.bloomed++; });
    const gPets = take(['bunny', 'cat'], Math.max(0, 4 - g.pets));
    g.pets += gPets.length;
    if (have('lantern') > 0 || have('butterfly_house') > 0) g.decor = 1;
    stars.garden = [
      g.planted >= 2, g.species.size >= 2, g.bloomed >= 3, g.pets >= 1, g.decor >= 1
    ].filter(Boolean).length;

    const s = project.grassland;
    const sBeds = take(['grape', 'morning_glory', 'pumpkin'], Math.max(0, 2 - s.beds));
    sBeds.forEach(id => { s.beds++; });
    const sAnimals = take(['lamb', 'calf', 'foal'], Math.max(0, 3 - s.animals));
    sAnimals.forEach(id => { s.animals++; s.species.add(id); });
    stars.grassland = [
      s.beds >= 1, s.beds >= 2, s.animals >= 1, s.species.size >= 2, s.beds >= 2 && s.animals >= 3
    ].filter(Boolean).length;

    const f = project.forest;
    take(['berry_bush', 'flower_bush'], Math.max(0, 2 - f.shrub)).forEach(() => { f.shrub++; });
    take(['fruit_tree'], Math.max(0, 2 - f.fruit)).forEach(() => { f.fruit++; });
    take(['tall_tree'], Math.max(0, 2 - f.tall)).forEach(() => { f.tall++; });
    take(['fawn', 'fox', 'bear'], Math.max(0, 3 - f.animals)).forEach(id => { f.animals++; f.species.add(id); });
    stars.forest = [
      f.shrub >= 2,
      f.tall >= 1,
      f.species.size >= 2,
      (f.shrub + f.fruit + f.tall + f.animals) >= 3,
      (f.shrub + f.fruit + f.tall) >= 6
    ].filter(Boolean).length;

    const o = project.ocean;
    take(['kelp', 'seagrass'], Math.max(0, 2 - o.seaweed)).forEach(() => { o.seaweed++; });
    take(['coral'], Math.max(0, 2 - o.coral)).forEach(() => { o.coral++; });
    o.cleans = 3;
    take(['turtle', 'dolphin', 'otter'], Math.max(0, 3 - o.animals)).forEach(id => { o.animals++; o.species.add(id); });
    stars.ocean = [
      o.seaweed >= 2, o.coral >= 1, o.cleans >= 3, o.animals >= 1,
      (o.seaweed + o.coral + o.animals) >= 3
    ].filter(Boolean).length;
  };

  const zoneState = () => ({
    badges: { total: badges },
    zones: {
      garden: { stars: stars.garden },
      grassland: { stars: stars.grassland },
      forest: { stars: stars.forest },
      ocean: { stars: stars.ocean },
      reserve: { trial: { passed: trialPassed, attempts: trialPassed ? 1 : 0, bestCorrect: trialPassed ? 12 : 0 } }
    },
    books: Object.fromEntries(books.map(b => [b.id, { clearedLessons: clearedByBook[b.id] || [] }]))
  });

  const days = [];
  while (cursor < ALL_LESSONS.length) {
    day++;
    let wordsToday = 0;
    let earnedToday = 0;
    let goalAwarded = false;
    const notes = [];

    for (let k = 0; k < lessonsPerDay && cursor < ALL_LESSONS.length; k++) {
      const item = ALL_LESSONS[cursor++];
      earnedToday += 6 * Core.REWARD.first.perCorrect + Core.REWARD.first.complete;
      wordsToday += 6;
      if (!clearedByBook[item.bookId]) clearedByBook[item.bookId] = [];
      clearedByBook[item.bookId].push(item.lessonId);
      badges++;
      const chapterKey = item.bookId + ':' + item.chapterId;
      if (!doneChapters.has(chapterKey) && item.chapterLessonIds.every(id => clearedByBook[item.bookId].includes(id))) {
        doneChapters.add(chapterKey);
        chaptersDone++;
        earnedToday += 20;
        const drops = [];
        Object.entries(item.reward.items || {}).forEach(([id, n]) => { inv[id] = (inv[id] || 0) + n; drops.push(id + '×' + n); });
        notes.push('章节首通「' + item.chapterTitle + '」+20🍃 / ' + drops.join('、'));
      }
      if (wordsToday >= Core.DAILY_GOAL && !goalAwarded) { goalAwarded = true; earnedToday += 15; }
    }

    applyProgress();
    const beforeShop = zoneState();
    if (!boughtTurtle && Core.zoneUnlocked(beforeShop, 'ocean', books) && balance + earnedToday >= 45) {
      balance -= 45;
      spentTotal += 45;
      boughtTurtle = true;
      inv.turtle = (inv.turtle || 0) + 1;
      applyProgress();
      notes.push('工坊兑换小海龟 -45🍃');
    }
    balance += earnedToday;
    earnedTotal += earnedToday;

    const st = zoneState();
    const newly = [];
    ['garden', 'grassland', 'forest', 'ocean'].forEach(z => {
      if (Core.zoneUnlocked(st, z, books)) {
        if (!('unlock:' + z in events)) { events['unlock:' + z] = { day, text:ZONE_NAME[z] + '开放' }; newly.push(ZONE_NAME[z] + '开放'); }
        if (st.zones[z].stars >= 4 && !('star4:' + z in events)) {
          events['star4:' + z] = { day, text:ZONE_NAME[z] + ' 4 星' };
          notes.push(ZONE_NAME[z] + '达到 4 星');
        }
      }
    });
    if (Core.reserveBaseReady(st, books)) {
      if (!('trialReady' in events)) { events.trialReady = { day, text:'满足学业试炼条件（四区 4★ + 3 章）' }; }
      if (!trialPassed) {
        trialPassed = true;
        events.trialPassed = { day, text:'学业试炼通过（12 题 12 对）' };
        events.islandLit = { day, text:'保留区守护完成，全岛点亮' };
        notes.push('通过学业试炼，保留区开放 → 全岛点亮');
      }
    }

    days.push({
      day,
      lessonsDone: cursor,
      chaptersDone,
      earnedToday,
      balance,
      earnedTotal,
      stars: [stars.garden, stars.grassland, stars.forest, stars.ocean],
      notes
    });
  }
  return { days, events };
}

for (const perDay of [2, 3]) {
  const { days, events } = simulate(perDay);
  console.log('\n=== 每天 ' + perDay + ' 小关（只玩首通主线，不重练刷分；每题全对） ===');
  console.log('天 | 已学小关 | 已完章节 | 当日🍃 | 余额🍃 | 四区星数 花/草/森/海 | 事件');
  days.forEach(d => {
    console.log([d.day, d.lessonsDone, d.chaptersDone, '+' + d.earnedToday, d.balance, d.stars.join('/'), d.notes.join('；')].join(' | '));
  });
  console.log('里程碑：');
  const order = ['unlock:garden', 'unlock:grassland', 'unlock:forest', 'unlock:ocean', 'star4:garden', 'star4:grassland', 'star4:forest', 'star4:ocean', 'trialReady', 'trialPassed', 'islandLit'];
  order.forEach(k => { if (events[k]) console.log('  第 ' + events[k].day + ' 天 · ' + events[k].text); });
  const last = days[days.length - 1];
  console.log('  共 ' + days.length + ' 天：累计获得 ' + last.earnedTotal + ' 🍃，累计消费 ' + (last.earnedTotal - last.balance) + ' 🍃，结余 ' + last.balance + ' 🍃');
}
