/* ============================================================
   芽芽岛 · 核心规则（纯函数，浏览器与 Node 测试共用）
   - 积分经济与每日上限 / 重练收益递减
   - 间隔复习排期（1 / 3 / 7 天）
   - 分区解锁链与章节统计
   - 存档规范化、v2 迁移与导入校验
   ============================================================ */
(function(root, factory){
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WordSproutCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(){
  'use strict';

  const DAY_MS = 24 * 60 * 60 * 1000;
  const DAILY_CAP = 160;
  const DAILY_GOAL = 10;
  const REPLAY_DAILY_CAP = 24;
  const REVIEW_INTERVALS = [1, 3, 7];
  const REWARD = {
    first: { perCorrect: 2, complete: 12 },
    replay: { perCorrect: 1, complete: 4 },
    review: { perCorrect: 2, complete: 6 },
    trial: { perCorrect: 0, complete: 0 }
  };
  const TRIAL_TOTAL = 12;
  const TRIAL_PASS = 0.8;
  const HABITAT_ZONES = ['garden', 'grassland', 'forest', 'ocean'];

  const GARDEN_MISSIONS = [
    { key:'plant2',     label:'种下 2 株植物' },
    { key:'twoSpecies', label:'收集 2 种不同的花' },
    { key:'bloom3',     label:'让 3 朵花开放' },
    { key:'adopt1',     label:'领养 1 只小动物' },
    { key:'decorate',   label:'放置 1 件花园装饰' }
  ];
  const ZONE_MISSIONS = {
    garden: GARDEN_MISSIONS,
    grassland: [
      { key:'vine1',     label:'搭好 1 个藤架' },
      { key:'vine2',     label:'搭好 2 个藤架' },
      { key:'grow1',     label:'养大 1 只家畜' },
      { key:'twoSpecies', label:'收集 2 种家畜' },
      { key:'fullRanch', label:'完成牧场全景（2 藤架 + 3 畜栏）' }
    ],
    forest: [
      { key:'shrub2',    label:'种下 2 株灌木' },
      { key:'tall1',     label:'种下 1 棵高树' },
      { key:'animals2',  label:'收集 2 种森林动物' },
      { key:'logs3',     label:'完成 3 条观察日志' },
      { key:'fullLayers', label:'形成完整林层（6 个林位）' }
    ],
    ocean: [
      { key:'seaweed2',  label:'种下 2 丛海藻' },
      { key:'coral1',    label:'修复 1 处珊瑚' },
      { key:'clean3',    label:'清理潮池 3 次' },
      { key:'buddyGrow', label:'陪伴 1 位海洋伙伴长大' },
      { key:'bayLog',    label:'完成海湾观察记录（3 条）' }
    ]
  };
  const EMPTY_MISSIONS = (zone) => { const out = {}; (ZONE_MISSIONS[zone || 'garden'] || []).forEach(m => { out[m.key] = false; }); return out; };

  /* ---------- date helpers ---------- */
  function dateStr(d){
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayStr(asOf){ return dateStr(asOf ? new Date(asOf) : new Date()); }
  function shiftDateStr(str, days){
    const parts = String(str).split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + days);
    return dateStr(d);
  }
  function prevDayStr(n){ const d = new Date(); d.setDate(d.getDate() - n); return dateStr(d); }

  /* ---------- 积分经济 ---------- */
  function normalizeWallet(wallet, today){
    const w = wallet || {};
    if (w.dailyDate !== today) { w.dailyDate = today; w.dailyEarned = 0; }
    if (w.replayDate !== today) { w.replayDate = today; w.replayEarned = 0; }
    if (!Number.isFinite(w.starleaf)) w.starleaf = 0;
    if (!Number.isFinite(w.dailyEarned)) w.dailyEarned = 0;
    if (!Number.isFinite(w.replayEarned)) w.replayEarned = 0;
    return w;
  }
  // source: 'first' | 'review' | 'replay' | 'chapter' | 'goal'（只有 'replay' 受每日重练小上限约束）
  function awardPoints(wallet, amount, source, today){
    normalizeWallet(wallet, today);
    let remain = Math.max(0, DAILY_CAP - wallet.dailyEarned);
    if (source === 'replay') remain = Math.min(remain, Math.max(0, REPLAY_DAILY_CAP - wallet.replayEarned));
    const got = Math.max(0, Math.min(amount, remain));
    wallet.starleaf += got;
    wallet.dailyEarned += got;
    if (source === 'replay') wallet.replayEarned += got;
    return got;
  }
  function pointsForCorrect(kind){
    const rule = REWARD[kind] || REWARD.first;
    return { amount:rule.perCorrect, source:kind === 'replay' ? 'replay' : (kind === 'review' ? 'review' : (kind === 'trial' ? null : 'first')) };
  }
  function pointsForComplete(kind){
    const rule = REWARD[kind] || REWARD.first;
    return { amount:rule.complete, source:kind === 'replay' ? 'replay' : (kind === 'review' ? 'review' : (kind === 'trial' ? null : 'first')) };
  }

  /* ---------- 间隔复习 ---------- */
  function defaultWordRec(){
    return { status:'new', correct:0, wrong:0, lastSeen:null, stage:0, dueAt:null, masteredAt:null };
  }
  // 兼容旧版存档记录：老 mastered 直接保留为已掌握；老 review 立即到期；新词保持未学
  function normalizeWordRec(old){
    const rec = defaultWordRec();
    if (!old || typeof old !== 'object') return rec;
    rec.correct = Number(old.correct) || 0;
    rec.wrong = Number(old.wrong) || 0;
    rec.lastSeen = old.lastSeen || null;
    const status = old.status || 'new';
    if (status === 'mastered') {
      rec.status = 'mastered';
      rec.stage = REVIEW_INTERVALS.length;
      rec.dueAt = null;
      rec.masteredAt = old.masteredAt || old.lastSeen || null;
    } else if (status === 'review') {
      rec.status = 'review';
      rec.stage = 0;
      rec.dueAt = (old.dueAt != null) ? old.dueAt : (old.lastSeen || 0);
      rec.masteredAt = null;
    } else if (status === 'learning') {
      rec.status = 'learning';
      rec.stage = Number.isFinite(old.stage) ? old.stage : 0;
      rec.dueAt = (old.dueAt != null) ? old.dueAt : ((old.lastSeen || 0) + REVIEW_INTERVALS[0] * DAY_MS);
      rec.masteredAt = null;
    } else {
      rec.status = 'new';
      rec.stage = 0;
      rec.dueAt = null;
      rec.masteredAt = null;
    }
    return rec;
  }
  function answerCorrect(rec, now){
    const at = Number.isFinite(now) ? now : Date.now();
    rec.correct = (rec.correct || 0) + 1;
    rec.lastSeen = at;
    if (rec.status === 'new' || rec.status === 'review') {
      rec.status = 'learning';
      rec.stage = 0;
      rec.dueAt = at + REVIEW_INTERVALS[0] * DAY_MS;
      rec.masteredAt = null;
    } else if (rec.status === 'learning') {
      const next = (Number.isFinite(rec.stage) ? rec.stage : 0) + 1;
      if (next >= REVIEW_INTERVALS.length) {
        rec.status = 'mastered';
        rec.stage = REVIEW_INTERVALS.length;
        rec.dueAt = null;
        rec.masteredAt = at;
      } else {
        rec.stage = next;
        rec.dueAt = at + REVIEW_INTERVALS[next] * DAY_MS;
      }
    }
    return rec;
  }
  function answerWrong(rec, now){
    const at = Number.isFinite(now) ? now : Date.now();
    rec.wrong = (rec.wrong || 0) + 1;
    rec.lastSeen = at;
    rec.status = 'review';
    rec.stage = 0;
    rec.dueAt = at;
    rec.masteredAt = null;
    return rec;
  }
  function isWordDue(rec, now){
    if (!rec) return false;
    const at = Number.isFinite(now) ? now : Date.now();
    if (rec.status === 'review') return true;
    if (rec.status === 'learning') return rec.dueAt != null && rec.dueAt <= at;
    return false;
  }

  /* ---------- 岛屿状态 ---------- */
  function fitArr(arr, len){
    const out = Array.isArray(arr) ? arr.slice(0, len) : [];
    while (out.length < len) out.push(null);
    return out;
  }
  function defaultZoneState(zone){
    if (zone === 'garden') return { unlocked:false, stars:0, plots:fitArr([], 6), pets:[], missions:EMPTY_MISSIONS('garden') };
    if (zone === 'grassland') return { stars:0, beds:fitArr([], 2), animals:[], logs:[], missions:EMPTY_MISSIONS('grassland') };
    if (zone === 'forest') return { stars:0, beds:fitArr([], 6), animals:[], logs:[], missions:EMPTY_MISSIONS('forest') };
    return { stars:0, beds:fitArr([], 4), animals:[], logs:[], tidalCleans:0, missions:EMPTY_MISSIONS('ocean') };
  }
  function defaultReserveState(){
    return {
      observed:{}, sites:{}, ancientSeeds:0, ferns:fitArr([], 3), logs:[],
      trial:{ passed:false, bestCorrect:0, attempts:0 }, lit:false, guardianBadge:false
    };
  }
  function ensureReserveState(r){
    const base = defaultReserveState();
    const out = Object.assign({}, base, r || {});
    out.observed = (out.observed && typeof out.observed === 'object') ? out.observed : {};
    out.sites = (out.sites && typeof out.sites === 'object') ? out.sites : {};
    out.ancientSeeds = Math.max(0, Number(out.ancientSeeds) || 0);
    out.ferns = fitArr(out.ferns, 3);
    out.logs = Array.isArray(out.logs) ? out.logs : [];
    out.trial = Object.assign({ passed:false, bestCorrect:0, attempts:0 }, out.trial || {});
    out.trial.passed = !!out.trial.passed;
    out.trial.bestCorrect = Math.max(0, Number(out.trial.bestCorrect) || 0);
    out.trial.attempts = Math.max(0, Number(out.trial.attempts) || 0);
    out.lit = !!out.lit;
    out.guardianBadge = !!out.guardianBadge;
    return out;
  }
  function freshState(today){
    const t = today || todayStr();
    return {
      version:3,
      activeBookId:'starter',
      wallet:{ starleaf:0, dailyEarned:0, dailyDate:t, replayEarned:0, replayDate:t },
      badges:{ total:0, lessonFirstClears:[] },
      daily:{ date:t, goal:DAILY_GOAL, words:[], goalAwarded:false },
      streak:{ count:0, lastGoalDate:null },
      books:{},
      zones:{
        garden:defaultZoneState('garden'),
        grassland:defaultZoneState('grassland'),
        forest:defaultZoneState('forest'),
        ocean:defaultZoneState('ocean'),
        reserve:defaultReserveState()
      },
      inventory:{ seeds:{ daisy:1 }, tools:{ watering_can:1 }, cubs:{}, decor:{}, feed:{} },
      collection:{ plants:[], animals:[], meta:{} },
      companion:null,
      session:null,
      settings:{ sound:true, restReminder:true },
      meta:{ createdAt:Date.now(), savedAt:null, migratedFromV1:false }
    };
  }
  function ensureBooks(s, books){
    if (!s.books || typeof s.books !== 'object') s.books = {};
    const kept = {};
    (books || []).forEach(book => {
      const old = s.books[book.id] || {};
      const lessonIds = new Set();
      const bp = {
        words:{},
        clearedLessons:Array.isArray(old.clearedLessons) ? old.clearedLessons.slice() : [],
        chapters:{}
      };
      book.chapters.forEach(chapter => chapter.lessons.forEach(lesson => {
        lessonIds.add(lesson.id);
        bp.chapters[chapter.id] = { rewardClaimed: !!(old.chapters && old.chapters[chapter.id] && old.chapters[chapter.id].rewardClaimed) };
        lesson.words.forEach(w => {
          bp.words[w.id] = normalizeWordRec(old.words && old.words[w.id]);
        });
      }));
      bp.clearedLessons = bp.clearedLessons.filter(id => lessonIds.has(id));
      kept[book.id] = bp;
    });
    s.books = kept;
    return s;
  }
  function normalizeState(saved, books, today){
    const t = today || todayStr();
    const base = freshState(t);
    const src = (saved && typeof saved === 'object') ? saved : {};
    const s = Object.assign(base, src);
    s.version = 3;
    s.wallet = Object.assign({}, base.wallet, src.wallet || {});
    normalizeWallet(s.wallet, t);
    s.badges = Object.assign({}, base.badges, src.badges || {});
    if (!Array.isArray(s.badges.lessonFirstClears)) s.badges.lessonFirstClears = [];
    s.badges.total = Math.max(Number(s.badges.total) || 0, s.badges.lessonFirstClears.length);
    s.daily = Object.assign({}, base.daily, src.daily || {});
    if (!Array.isArray(s.daily.words)) s.daily.words = [];
    s.streak = Object.assign({}, base.streak, src.streak || {});
    const savedZones = src.zones || {};
    const gz = Object.assign({}, defaultZoneState('garden'), savedZones.garden || {});
    gz.plots = fitArr(gz.plots, 6);
    gz.pets = Array.isArray(gz.pets) ? gz.pets.slice(0, 4) : [];
    gz.missions = Object.assign(EMPTY_MISSIONS('garden'), gz.missions || {});
    const gs = Object.assign({}, defaultZoneState('grassland'), savedZones.grassland || {});
    gs.beds = fitArr(gs.beds, 2);
    gs.animals = Array.isArray(gs.animals) ? gs.animals.slice(0, 3) : [];
    gs.logs = Array.isArray(gs.logs) ? gs.logs : [];
    gs.missions = Object.assign(EMPTY_MISSIONS('grassland'), gs.missions || {});
    const fs = Object.assign({}, defaultZoneState('forest'), savedZones.forest || {});
    fs.beds = fitArr(fs.beds, 6);
    fs.animals = Array.isArray(fs.animals) ? fs.animals.slice(0, 3) : [];
    fs.logs = Array.isArray(fs.logs) ? fs.logs : [];
    fs.missions = Object.assign(EMPTY_MISSIONS('forest'), fs.missions || {});
    const oc = Object.assign({}, defaultZoneState('ocean'), savedZones.ocean || {});
    oc.beds = fitArr(oc.beds, 4);
    oc.animals = Array.isArray(oc.animals) ? oc.animals.slice(0, 3) : [];
    oc.logs = Array.isArray(oc.logs) ? oc.logs : [];
    oc.tidalCleans = Number(oc.tidalCleans) || 0;
    oc.missions = Object.assign(EMPTY_MISSIONS('ocean'), oc.missions || {});
    const rv = ensureReserveState(savedZones.reserve);
    s.zones = { garden:gz, grassland:gs, forest:fs, ocean:oc, reserve:rv };
    s.inventory = { seeds:{}, tools:{}, cubs:{}, decor:{}, feed:{} };
    ['seeds', 'tools', 'cubs', 'decor', 'feed'].forEach(k => {
      s.inventory[k] = Object.assign({}, base.inventory[k], (src.inventory && src.inventory[k]) || {});
    });
    const coll = Object.assign({}, base.collection, src.collection || {});
    coll.plants = Array.isArray(coll.plants) ? coll.plants : [];
    coll.animals = Array.isArray(coll.animals) ? coll.animals : [];
    coll.meta = (coll.meta && typeof coll.meta === 'object') ? coll.meta : {};
    s.collection = coll;
    s.companion = (typeof s.companion === 'string' && s.companion) ? s.companion : null;
    s.settings = Object.assign({}, base.settings, src.settings || {});
    s.meta = Object.assign({}, base.meta, src.meta || {});
    s.books = src.books || {};
    ensureBooks(s, books);
    if (!books || !books.some(b => b.id === s.activeBookId)) s.activeBookId = 'starter';
    if (s.session && (!Array.isArray(s.session.questions) || !s.session.questions.length || !s.session.step)) s.session = null;
    return s;
  }
  function migrateV1(v1, books, today){
    const t = today || todayStr();
    const s = freshState(t);
    ensureBooks(s, books);
    s.meta.migratedFromV1 = true;
    s.wallet.starleaf = Math.min(DAILY_CAP, Math.max(0, Number(v1.xp) || 0));
    s.settings.sound = !(v1.settings && v1.settings.sound === false);
    if (v1.streak) {
      s.streak = { count:Number(v1.streak.count) || 0, lastGoalDate:v1.streak.lastGoalDate || null };
    }
    const starter = (books || []).find(b => b.id === 'starter');
    if (!starter) return s;
    const starterWords = new Set();
    starter.chapters.forEach(c => c.lessons.forEach(l => l.words.forEach(w => starterWords.add(w.id))));
    if (v1.daily && v1.daily.date === t) {
      const words = (v1.daily.words || []).filter(id => starterWords.has(id)).map(id => 'starter:' + id);
      s.daily = { date:t, goal:DAILY_GOAL, words, goalAwarded:false };
    }
    const sb = s.books.starter;
    starter.chapters[0].lessons.forEach(l => {
      l.words.forEach(w => {
        const old = v1.words && v1.words[w.id];
        if (old) sb.words[w.id] = normalizeWordRec(old);
      });
      if (l.words.every(w => sb.words[w.id] && sb.words[w.id].status === 'mastered')) {
        sb.clearedLessons.push(l.id);
        s.badges.lessonFirstClears.push(l.id);
      }
    });
    s.badges.total = s.badges.lessonFirstClears.length;
    if (sb.clearedLessons.length === 3) sb.chapters['starter-c1'].rewardClaimed = true;
    s.zones.garden.unlocked = s.badges.total >= 1;
    return s;
  }
  function normalizeDay(target, today, yesterday){
    const t = today || todayStr();
    const y = yesterday || shiftDateStr(t, -1);
    normalizeWallet(target.wallet, t);
    if (target.daily.date !== t) {
      target.daily = { date:t, goal:DAILY_GOAL, words:[], goalAwarded:false };
    }
    if (target.streak.lastGoalDate && target.streak.lastGoalDate !== t && target.streak.lastGoalDate !== y) {
      target.streak.count = 0;
    }
    return target;
  }

  /* ---------- 解锁链 ---------- */
  function chapterCompleteCount(state, books){
    let n = 0;
    (books || []).forEach(book => {
      const bp = state.books && state.books[book.id];
      if (!bp) return;
      book.chapters.forEach(ch => {
        if (ch.lessons.every(l => bp.clearedLessons.includes(l.id))) n++;
      });
    });
    return n;
  }
  function trialPassed(state){
    return !!(state.zones && state.zones.reserve && state.zones.reserve.trial && state.zones.reserve.trial.passed);
  }
  function reserveBaseReady(state, books, habitatZones){
    const zones = habitatZones || HABITAT_ZONES;
    return zones.every(z => ((state.zones[z] && state.zones[z].stars) || 0) >= 4) && chapterCompleteCount(state, books) >= 3;
  }
  function zoneUnlocked(state, zone, books, habitatZones){
    const zones = habitatZones || HABITAT_ZONES;
    const z = state.zones || {};
    const stars = (id) => (z[id] && z[id].stars) || 0;
    if (zone === 'school') return true;
    if (zone === 'home' || zone === 'garden') return state.badges.total >= 1;
    if (zone === 'grassland') return stars('garden') >= 1 && state.badges.total >= 2;
    if (zone === 'forest') return stars('grassland') >= 1 && state.badges.total >= 3;
    if (zone === 'ocean') return stars('forest') >= 1 && chapterCompleteCount(state, books) >= 1;
    if (zone === 'reserve') return reserveBaseReady(state, books, zones) && trialPassed(state);
    return false;
  }
  function unlockChecklist(state, zone, books, habitatZones){
    const zones = habitatZones || HABITAT_ZONES;
    const z = state.zones || {};
    const stars = (id) => (z[id] && z[id].stars) || 0;
    if (zone === 'school') return [{ label:'默认开放', done:true }];
    if (zone === 'home' || zone === 'garden') {
      return [{ label:'学识徽章 ≥ 1（当前 ' + state.badges.total + '）', done:state.badges.total >= 1 }];
    }
    if (zone === 'grassland') {
      return [
        { label:'花园区生态星 ≥ 1（当前 ' + stars('garden') + '）', done:stars('garden') >= 1 },
        { label:'学识徽章 ≥ 2（当前 ' + state.badges.total + '）', done:state.badges.total >= 2 }
      ];
    }
    if (zone === 'forest') {
      return [
        { label:'草地区生态星 ≥ 1（当前 ' + stars('grassland') + '）', done:stars('grassland') >= 1 },
        { label:'学识徽章 ≥ 3（当前 ' + state.badges.total + '）', done:state.badges.total >= 3 }
      ];
    }
    if (zone === 'ocean') {
      return [
        { label:'森林区生态星 ≥ 1（当前 ' + stars('forest') + '）', done:stars('forest') >= 1 },
        { label:'完成任意 1 个章节（当前 ' + chapterCompleteCount(state, books) + ' / 3）', done:chapterCompleteCount(state, books) >= 1 }
      ];
    }
    const fourStar = zones.filter(id => stars(id) >= 4).length;
    const trial = (z.reserve && z.reserve.trial) || {};
    const trialNote = trial.passed ? '，已通过' : (trial.attempts ? '，最佳 ' + trial.bestCorrect + ' / ' + TRIAL_TOTAL : '');
    return [
      { label:'四个主分区各 ≥ 4 星（当前 ' + fourStar + ' / 4）', done:fourStar >= 4 },
      { label:'完成任意 3 个章节（当前 ' + chapterCompleteCount(state, books) + ' / 3）', done:chapterCompleteCount(state, books) >= 3 },
      { label:'通过学业试炼（12 题，正确率 ≥ 80%' + trialNote + '）', done:!!trial.passed }
    ];
  }
  function totalStars(state, habitatZones){
    const zones = habitatZones || HABITAT_ZONES;
    return zones.reduce((sum, z) => sum + ((state.zones[z] && state.zones[z].stars) || 0), 0);
  }

  /* ---------- 存档导出 / 导入 ---------- */
  const SAVE_SCHEMA = 'wordsprout.save';
  const SAVE_VERSION = 3;
  function buildSaveFile(state, nowIso){
    return {
      app:'wordsprout',
      schema:SAVE_SCHEMA,
      version:SAVE_VERSION,
      exportedAt: nowIso || new Date().toISOString(),
      state: state
    };
  }
  function parseSaveFile(text, books, today){
    if (typeof text !== 'string' || !text.trim()) return { ok:false, error:'存档文件是空的。' };
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok:false, error:'存档文件不是有效的 JSON。' }; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok:false, error:'存档文件格式不正确。' };
    let payload = obj;
    if (obj.schema === SAVE_SCHEMA) {
      if (obj.version !== 2 && obj.version !== SAVE_VERSION) return { ok:false, error:'不支持的存档版本。' };
      payload = obj.state;
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { ok:false, error:'存档内容缺失。' };
    if (payload.version !== 2 && payload.version !== SAVE_VERSION) {
      return { ok:false, error:'不支持的存档版本：' + (payload.version === undefined ? '未知' : payload.version) + '。' };
    }
    if (!payload.wallet || typeof payload.wallet !== 'object') return { ok:false, error:'存档缺少积分数据。' };
    if (!payload.books || typeof payload.books !== 'object') return { ok:false, error:'存档缺少词书进度。' };
    if (!payload.zones || typeof payload.zones !== 'object') return { ok:false, error:'存档缺少岛屿进度。' };
    const normalized = normalizeState(payload, books, today || todayStr());
    return { ok:true, state: normalized };
  }

  return {
    DAY_MS, DAILY_CAP, DAILY_GOAL, REPLAY_DAILY_CAP, REVIEW_INTERVALS, REWARD,
    TRIAL_TOTAL, TRIAL_PASS, HABITAT_ZONES,
    GARDEN_MISSIONS, ZONE_MISSIONS, EMPTY_MISSIONS,
    dateStr, todayStr, prevDayStr, shiftDateStr,
    normalizeWallet, awardPoints, pointsForCorrect, pointsForComplete,
    defaultWordRec, normalizeWordRec, answerCorrect, answerWrong, isWordDue,
    defaultZoneState, defaultReserveState, ensureReserveState,
    freshState, ensureBooks, normalizeState, migrateV1, normalizeDay,
    chapterCompleteCount, trialPassed, reserveBaseReady, zoneUnlocked, unlockChecklist, totalStars,
    SAVE_SCHEMA, SAVE_VERSION, buildSaveFile, parseSaveFile
  };
});
