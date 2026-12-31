(function(){
'use strict';

/* ============================================================
   芽芽岛：魔法生态岛 · 阶段 1–3
   - 地图首页、藏书馆、魔法学校、工坊、仓库、玩家之家、花园区、草地区、森林区、海洋区、保留区
   - 四本词书：芽芽启蒙 18 词 / 校园生活体验 54 词 / CET-4 体验 108 词 / IELTS 学术体验 108 词
   - 星叶积分、学识徽章、生态星、学业试炼、全岛点亮、实时保存
   ============================================================ */

const BOOKS = BOOK_DATA.books;
const SOURCES = BOOK_DATA.sources || [];
const DAILY_CAP = 160;
const DAILY_GOAL = 10;
const STORE_KEY = 'wordsprout.state.v2';
const V1_KEY = 'wordsprout.state.v1';
const REST_MS = 20 * 60 * 1000;

const BOOK_MAP = {};
const WORD_MAP = {};
const LESSON_INDEX = {};
const ALL_LESSONS = [];

BOOKS.forEach(book => {
  BOOK_MAP[book.id] = book;
  WORD_MAP[book.id] = {};
  book.chapters.forEach(chapter => {
    chapter.bookId = book.id;
    chapter.lessons.forEach(lesson => {
      lesson.bookId = book.id;
      lesson.chapterId = chapter.id;
      LESSON_INDEX[lesson.id] = { book, chapter, lesson };
      ALL_LESSONS.push(lesson);
      lesson.words.forEach(w => {
        w.bookId = book.id;
        w.lessonId = lesson.id;
        WORD_MAP[book.id][w.id] = w;
      });
    });
  });
});

const ITEMS = {
  daisy:      { id:'daisy', name:'雏菊花种', short:'雏菊', type:'seed', group:'seeds', zone:'garden', emoji:'🌼', price:8,  tone:'#FFF6D8', desc:'种在花圃里，浇水 3 次后开出小白花。' },
  tulip:      { id:'tulip', name:'郁金香花种', short:'郁金香', type:'seed', group:'seeds', zone:'garden', emoji:'🌷', price:12, tone:'#FFE8EE', desc:'粉粉的郁金香，春天最受欢迎。' },
  sunflower:  { id:'sunflower', name:'向日葵花种', short:'向日葵', type:'seed', group:'seeds', zone:'garden', emoji:'🌻', price:16, tone:'#FFF3C2', desc:'追着太阳转的大花盘，需要耐心照顾。' },
  rose:       { id:'rose', name:'玫瑰花种', short:'玫瑰', type:'seed', group:'seeds', zone:'garden', emoji:'🌹', price:20, tone:'#FFE3DD', desc:'花园里最华丽的一朵，适合完成收集。' },
  grape:      { id:'grape', name:'葡萄藤种', short:'葡萄藤', type:'seed', group:'seeds', zone:'grassland', slotKind:'trellis', emoji:'🍇', price:10, tone:'#F1E7FF', stages:['🌱','🌿','🍇'], desc:'搭上藤架后，会结出一串串小葡萄。' },
  morning_glory:{ id:'morning_glory', name:'牵牛花种', short:'牵牛花', type:'seed', group:'seeds', zone:'grassland', slotKind:'trellis', emoji:'🌺', price:10, tone:'#FFE8F0', stages:['🌱','🌿','🌺'], desc:'清晨吹起小喇叭的藤蔓花，喜欢绕着架子爬。' },
  pumpkin:    { id:'pumpkin', name:'南瓜藤种', short:'南瓜藤', type:'seed', group:'seeds', zone:'grassland', slotKind:'trellis', emoji:'🎃', price:12, tone:'#FFF0D2', stages:['🌱','🌿','🎃'], desc:'叶子大大的南瓜藤，能结出圆滚滚的南瓜。' },
  berry_bush: { id:'berry_bush', name:'浆果灌木苗', short:'浆果灌木', type:'seed', group:'seeds', zone:'forest', slotKind:'shrub', emoji:'🫐', price:12, tone:'#ECE7FF', stages:['🌱','🌿','🫐'], desc:'矮矮的灌木丛，是森林里小鸟最爱的点心。' },
  flower_bush: { id:'flower_bush', name:'花灌木苗', short:'花灌木', type:'seed', group:'seeds', zone:'forest', slotKind:'shrub', emoji:'🌼', price:12, tone:'#FFF6D8', stages:['🌱','🌿','🌼'], desc:'开着小花的灌木，给林子添上一层香香的颜色。' },
  fruit_tree: { id:'fruit_tree', name:'苹果树苗', short:'苹果树', type:'seed', group:'seeds', zone:'forest', slotKind:'fruit', emoji:'🍎', price:18, tone:'#FFE8E0', stages:['🌱','🌿','🍎'], desc:'果树带的小主角，成熟后会挂上红红的苹果。' },
  tall_tree:  { id:'tall_tree', name:'古杉树苗', short:'古杉', type:'seed', group:'seeds', zone:'forest', slotKind:'tall', emoji:'🌲', price:22, tone:'#E3F5EA', stages:['🌱','🌿','🌲'], desc:'长得高高的古杉，为森林撑起最上面的一层绿伞。' },
  kelp:       { id:'kelp', name:'海带苗', short:'海带', type:'seed', group:'seeds', zone:'ocean', slotKind:'seaweed', emoji:'🌿', price:10, tone:'#E1F4EE', stages:['🌱','🌿','🌿'], desc:'海藻床里的长条绿带，随着海水慢慢摇摆。' },
  seagrass:   { id:'seagrass', name:'海草苗', short:'海草', type:'seed', group:'seeds', zone:'ocean', slotKind:'seaweed', emoji:'🍃', price:10, tone:'#E3F6E8', stages:['🌱','🌿','🍃'], desc:'海底的小草地，是小鱼和海龟捉迷藏的地方。' },
  coral:      { id:'coral', name:'鹿角珊瑚苗', short:'珊瑚', type:'seed', group:'seeds', zone:'ocean', slotKind:'coral', emoji:'🐚', price:16, tone:'#FFE6E6', stages:['🌱','🐚','🐚'], desc:'像小鹿角一样的珊瑚，需要小心修复与照料。' },
  watering_can:{ id:'watering_can', name:'基础洒水壶', short:'洒水壶', type:'tool', group:'tools', emoji:'🚿', price:0, tone:'#E3F5FB', desc:'花园入门工具，可以让花圃里的植物成长。' },
  sprinkler:  { id:'sprinkler', name:'自动洒水壶', short:'自动洒水壶', type:'tool', group:'tools', emoji:'💦', price:40, max:1, tone:'#DDF3F8', desc:'照顾升级工具：浇花或照料草地藤蔓时，每次多增加 1 点成长。' },
  shears:     { id:'shears', name:'修枝剪', short:'修枝剪', type:'tool', group:'tools', emoji:'✂️', price:35, max:1, tone:'#EEF3F8', desc:'森林工具：修剪灌木、果树和高树时，每次多增加 1 点成长。' },
  telescope:  { id:'telescope', name:'观测镜', short:'观测镜', type:'tool', group:'tools', emoji:'🔭', price:50, max:1, tone:'#EEF0FF', desc:'森林工具：用来观察动物朋友，陪伴时每次多增加 1 点成长。' },
  net:        { id:'net', name:'清洁网', short:'清洁网', type:'tool', group:'tools', emoji:'🧹', price:30, max:1, tone:'#E6F6F4', desc:'海洋工具：清理潮池时，每次多增加 1 次清理进度。' },
  bunny:      { id:'bunny', name:'小兔幼崽', short:'小兔', type:'cub', group:'cubs', zone:'garden', emoji:'🐰', price:40, max:2, tone:'#FFF1EC', desc:'温顺的小兔，领养后可以住在花园区。' },
  cat:        { id:'cat', name:'小猫幼崽', short:'小猫', type:'cub', group:'cubs', zone:'garden', emoji:'🐱', price:60, max:2, tone:'#FFF4DE', desc:'好奇的小猫，会在花园里追蝴蝶。' },
  calf:       { id:'calf', name:'小牛幼崽', short:'小牛', type:'cub', group:'cubs', zone:'grassland', emoji:'🐮', price:45, max:3, tone:'#FFF3E4', desc:'慢吞吞的小牛，喜欢在牧场晒太阳。' },
  lamb:       { id:'lamb', name:'小羊幼崽', short:'小羊', type:'cub', group:'cubs', zone:'grassland', emoji:'🐑', price:40, max:3, tone:'#F6F6EC', desc:'软绵绵的小羊，叫声轻轻柔柔的。' },
  foal:       { id:'foal', name:'小马幼崽', short:'小马', type:'cub', group:'cubs', zone:'grassland', emoji:'🐴', price:55, max:3, tone:'#F8EADF', desc:'爱跑爱跳的小马，是牧场里最机灵的小伙伴。' },
  fawn:       { id:'fawn', name:'梅花鹿幼崽', short:'梅花鹿', type:'cub', group:'cubs', zone:'forest', emoji:'🦌', price:50, max:3, tone:'#FFF0DF', desc:'身上有小花点儿的梅花鹿，喜欢安静地观察森林。' },
  fox:        { id:'fox', name:'小狐狸幼崽', short:'小狐狸', type:'cub', group:'cubs', zone:'forest', emoji:'🦊', price:55, max:3, tone:'#FFEADF', desc:'聪明又好奇的小狐狸，尾巴像一团小火苗。' },
  bear:       { id:'bear', name:'小熊幼崽', short:'小熊', type:'cub', group:'cubs', zone:'forest', emoji:'🐻', price:65, max:3, tone:'#F6EADF', desc:'圆滚滚的小熊，最喜欢在树荫下打滚。' },
  turtle:     { id:'turtle', name:'小海龟', short:'海龟', type:'cub', group:'cubs', zone:'ocean', emoji:'🐢', price:45, max:3, tone:'#E5F6EC', desc:'慢慢游的小海龟，会记得回珊瑚湾的路。' },
  dolphin:    { id:'dolphin', name:'小海豚', short:'海豚', type:'cub', group:'cubs', zone:'ocean', emoji:'🐬', price:65, max:3, tone:'#E4F4FB', desc:'爱跃出水面的小海豚，笑声像银铃一样。' },
  otter:      { id:'otter', name:'小海獭', short:'海獭', type:'cub', group:'cubs', zone:'ocean', emoji:'🦦', price:50, max:3, tone:'#F1ECE6', desc:'仰着漂在水面上的小海獭，会把小贝壳当宝贝。' },
  lantern:    { id:'lantern', name:'花园小夜灯', short:'小夜灯', type:'decor', group:'decor', emoji:'🏮', price:20, max:2, tone:'#FFE8D2', desc:'挂在花园里的小夜灯，点亮布置目标。' },
  butterfly_house:{ id:'butterfly_house', name:'蝴蝶小屋', short:'蝴蝶小屋', type:'decor', group:'decor', emoji:'🦋', price:25, max:1, tone:'#F0EAFF', desc:'给蝴蝶休息的小木屋，点亮布置目标。' },
  feed:       { id:'feed', name:'牧草捆', short:'牧草', type:'feed', group:'feed', emoji:'🌾', price:4, max:99, tone:'#FFF4D8', desc:'草地区家畜最爱的干草，喂草时每次多增加 1 点成长。' }
};
const SPECIES = {
  daisy:     { id:'daisy', name:'雏菊', emoji:'🌼', petal:'#FFF2BF', pot:'#E39A76' },
  tulip:     { id:'tulip', name:'郁金香', emoji:'🌷', petal:'#FFA6BC', pot:'#E58C8B' },
  sunflower: { id:'sunflower', name:'向日葵', emoji:'🌻', petal:'#FFD45E', pot:'#D99859' },
  rose:      { id:'rose', name:'玫瑰', emoji:'🌹', petal:'#FF8B78', pot:'#CF7E6C' }
};
const PET_SPECIES = {
  bunny: { id:'bunny', name:'小兔', emoji:'🐰' },
  cat:   { id:'cat', name:'小猫', emoji:'🐱' }
};
const SHOP_ORDER = ['daisy','tulip','sunflower','rose','grape','morning_glory','pumpkin','berry_bush','flower_bush','fruit_tree','tall_tree','kelp','seagrass','coral','sprinkler','shears','telescope','net','bunny','cat','calf','lamb','foal','fawn','fox','bear','turtle','dolphin','otter','lantern','butterfly_house','feed'];
const TYPE_LABEL = { seed:'植物', tool:'工具', cub:'动物', decor:'装饰', feed:'饲料' };
const ZONE_LABEL = { garden:'花园区', grassland:'草地区', forest:'森林区', ocean:'海洋区' };
const HABITAT_ZONES = ['garden','grassland','forest','ocean'];
function itemZone(id){ const it = ITEMS[id]; return (it && it.zone) || 'garden'; }
function itemName(id){ const it = ITEMS[id]; return it ? it.short || it.name : id; }
function itemEmoji(id){ const it = ITEMS[id]; return it ? it.emoji : '🌱'; }
function bookGlyph(id){ return ({ starter:'🌱', campus:'🎒', cet4:'🎓', ielts:'🌍' })[id] || '📘'; }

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

const RESERVE_OBSERVATIONS = [
  { key:'ancient_tree', name:'千年古树', emoji:'🌳', tone:'#E8F5E4', desc:'树冠像一把大伞，为整片原始森林遮雨。' },
  { key:'ancient_fern', name:'原始蕨类', emoji:'🌿', tone:'#E3F4E6', desc:'恐龙时代就存在的蕨类，叶尖还挂着露珠。' },
  { key:'owl', name:'林间猫头鹰', emoji:'🦉', tone:'#EDE9F8', desc:'白天安静睡觉，傍晚负责巡视森林。' },
  { key:'deer', name:'林间鹿群', emoji:'🦌', tone:'#FFF2E2', desc:'它们只在远处吃草，我们安静看着就好。' }
];
const RESERVE_SITES = [
  { key:'trilobite', name:'三叶虫化石', emoji:'🐚', tone:'#EFE9E1', steps:['清理岩层','拼接化石'], desc:'藏在岩层里的三叶虫，是世界上古老的小居民。' },
  { key:'footprint', name:'长颈恐龙足迹', emoji:'🦕', tone:'#E7F3E8', steps:['清扫浮土','记录足迹'], desc:'一串深深浅浅的脚印，记录着远古巨人的脚步。' },
  { key:'amber', name:'远古琥珀', emoji:'🔶', tone:'#FFF3CC', steps:['擦亮表面','记录纹理'], desc:'透亮的琥珀里，封存着远古森林的一小块时光。' }
];
const RESERVE_FERN_COUNT = 3;
const TRIAL_TOTAL = 12;
const TRIAL_PASS = 0.8;

const ZONE_INFO = {
  school: {
    kicker:'LEARNING HUB · 学习与积分起点', name:'魔法学校',
    tagline:'学习的起点，也是整座岛的资源发动机。星叶积分只能在这里通过闯关获得。',
    actions:['在藏书馆挑选词书，查看词量与来源','完成 6 题小关：认词、答题、即时反馈','首次通关得学识徽章；章节首通得固定资源包','去星叶工坊兑换种子、工具和动物幼崽'],
    resources:['星叶积分','学识徽章','种子 / 工具 / 幼崽'],
    unlock:'默认开放。第一枚学识徽章会解锁玩家之家与花园区。'
  },
  home: {
    kicker:'PLAYER HOME · 大本营', name:'玩家之家',
    tagline:'收纳、展示与陪伴的地方。它不生产积分，只把“我学会了什么”变成看得见的收藏。',
    actions:['查看徽章、已开花的植物与收集进度','看看花园里领养的小伙伴','整理仓库，决定下一站去学校还是工坊'],
    resources:['徽章与证书','图鉴','随行伙伴'],
    unlock:'完成任意 1 节 6 词小关，获得第 1 枚学识徽章后开放。'
  },
  garden: {
    kicker:'FLOWER GARDEN · 入门生态区', name:'花园区',
    tagline:'最先恢复的花园。在这里认识种子、照顾生命，也第一次看到“学习让岛变绿”。',
    actions:['用花种在花圃里种花，浇水让它们长大','领养小兔、小猫，陪它们玩耍','完成 5 个恢复目标，点亮 1–5 颗生态星'],
    resources:['花种','洒水壶','小兔 / 小猫'],
    unlock:'完成任意 1 节 6 词小关后开放。初始会有 1 颗雏菊种子和基础洒水壶。'
  },
  grassland: {
    kicker:'GRASSLAND · 牧场与藤架', name:'草地区',
    tagline:'面积更大、节奏更慢的成长区：藤蔓向上爬，牛羊马在牧场上交朋友。',
    actions:['搭起藤架，种葡萄藤和牵牛花','养牛、羊、马，喂草、梳毛、陪伴','完成牧场恢复目标'],
    resources:['藤种','牧草','牛 / 羊 / 马幼崽'],
    unlock:'花园区达到 1 星 + 累计 2 枚学识徽章。'
  },
  forest: {
    kicker:'ENCHANTED FOREST · 林层与大型动物', name:'森林区',
    tagline:'从灌木到高树，搭出完整的林层；鹿、狐狸和小熊会把这里当成家。',
    actions:['种灌木、果树与高树','照顾鹿、狐狸、小熊，完成观察日志','用修枝剪整理枝叶，用观测镜记录森林'],
    resources:['灌木苗 / 树苗','修枝剪 / 观测镜','大型动物幼崽'],
    unlock:'草地区达到 1 星 + 累计 3 枚学识徽章。'
  },
  ocean: {
    kicker:'OCEAN COVE · 珊瑚湾与潮间带', name:'海洋区',
    tagline:'潮水、珊瑚与海藻构成的蓝色家园。这里的关键词是“守护”，不是“占有”。',
    actions:['种海藻、修复珊瑚，清理潮池','陪伴海龟、海豚、海獭等海洋伙伴','完成海洋守护任务'],
    resources:['海藻 / 珊瑚苗','清洁网','海龟 / 海豚 / 海獭'],
    unlock:'森林区达到 1 星 + 任意词书完成 1 个章节（3 节小关）。'
  },
  reserve: {
    kicker:'PROTECTED RESERVE · 只观察，不打扰', name:'保留区',
    tagline:'原始森林与远古陆地。没有采集、没有兑换，只有修复、观察和一张张守护记录。',
    actions:['进入原始森林，记录古树、蕨类与珍稀动物','修复远古陆地，发现化石与远古蕨林','完成生态守护考核，点亮整座岛'],
    resources:['观察日志','远古种子','生态守护徽章'],
    unlock:'四个主分区各达到 4 星 + 完成任意 3 个章节 + 通过学业试炼（12 题，正确率 ≥ 80%）。'
  }
};

/* ---------- tiny utilities ---------- */
function dateStr(d){
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function todayStr(){ return dateStr(new Date()); }
function prevDayStr(n){ const d = new Date(); d.setDate(d.getDate()-n); return dateStr(d); }
function formatTime(ts){
  try{ return new Date(ts).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}); }
  catch(e){ return ''; }
}
function esc(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escRe(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; }
  return a;
}
function ttsAvailable(){ return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined'; }

function icon(name, size){
  const s = size || 18;
  const paths = {
    map:'<path d="M4 6.5 9 4l6 2.5L20 4v13.5L15 20l-6-2.5L4 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>',
    school:'<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M9 10h.01M15 10h.01"/>',
    shop:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-5h6v5"/>',
    box:'<path d="M4 8h16v12H4zM4 8l2-4h12l2 4M9 12h6"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h.1a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    arrowRight:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
    speaker:'<path d="M4 9.5v5h3.5l4.5 3.8V5.7L7.5 9.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9c1.4 1.6 1.4 4.4 0 6"/><path d="M18.5 6.5c3 3 3 8 0 11"/>',
    lock:'<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>'
  };
  return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
}

function mascotSVG(mood){
  const cheer = mood === 'cheer';
  const arms = cheer
    ? '<path d="M52 112 C32 104 22 86 24 68" fill="none" stroke="#3D322C" stroke-width="17" stroke-linecap="round"/><path d="M52 112 C32 104 22 86 24 68" fill="none" stroke="#FFF2D8" stroke-width="10" stroke-linecap="round"/><path d="M168 112 C188 104 198 86 196 68" fill="none" stroke="#3D322C" stroke-width="17" stroke-linecap="round"/><path d="M168 112 C188 104 198 86 196 68" fill="none" stroke="#FFF2D8" stroke-width="10" stroke-linecap="round"/>'
    : '<path d="M46 122 C26 126 18 138 20 150" fill="none" stroke="#3D322C" stroke-width="17" stroke-linecap="round"/><path d="M46 122 C26 126 18 138 20 150" fill="none" stroke="#FFF2D8" stroke-width="10" stroke-linecap="round"/><path d="M174 118 C192 106 198 88 192 72" fill="none" stroke="#3D322C" stroke-width="17" stroke-linecap="round"/><path d="M174 118 C192 106 198 88 192 72" fill="none" stroke="#FFF2D8" stroke-width="10" stroke-linecap="round"/>';
  const eyes = cheer
    ? '<path d="M73 106 Q82 96 91 106" fill="none" stroke="#3D322C" stroke-width="5.5" stroke-linecap="round"/><path d="M129 106 Q138 96 147 106" fill="none" stroke="#3D322C" stroke-width="5.5" stroke-linecap="round"/>'
    : '<circle cx="82" cy="105" r="8.5" fill="#3D322C"/><circle cx="138" cy="105" r="8.5" fill="#3D322C"/><circle cx="85" cy="102" r="2.6" fill="#FFFDF8"/><circle cx="141" cy="102" r="2.6" fill="#FFFDF8"/>';
  const mouth = cheer
    ? '<path d="M93 124 Q110 149 127 124 Q110 132 93 124Z" fill="#7B3F35" stroke="#3D322C" stroke-width="4.5" stroke-linejoin="round"/><path d="M101 137 Q110 132 119 137 Q110 144 101 137Z" fill="#FF8B78"/>'
    : '<path d="M99 126 Q110 136 121 126" fill="none" stroke="#3D322C" stroke-width="5" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 220 220" class="mascot-svg" aria-hidden="true">' +
    '<ellipse cx="110" cy="205" rx="58" ry="7" fill="rgba(61,50,44,.12)"/>' + arms +
    '<ellipse cx="72" cy="190" rx="24" ry="13" fill="#FFF2D8" stroke="#3D322C" stroke-width="5"/>' +
    '<ellipse cx="148" cy="190" rx="24" ry="13" fill="#FFF2D8" stroke="#3D322C" stroke-width="5"/>' +
    '<path d="M110 38 C150 36 183 64 186 112 C189 156 164 188 110 188 C56 188 31 156 34 112 C37 64 70 36 110 38Z" fill="#FFF2D8" stroke="#3D322C" stroke-width="5.5" stroke-linejoin="round"/>' +
    '<ellipse cx="110" cy="148" rx="45" ry="29" fill="#FFE7B8" opacity=".72"/>' +
    '<path d="M110 41 C108 32 110 24 117 19" fill="none" stroke="#3D8F63" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M117 21 C129 7 147 10 151 14 C145 28 131 32 119 27Z" fill="#72C58F" stroke="#2E7C56" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M111 30 C96 16 80 18 76 22 C84 36 98 38 111 34Z" fill="#93D7A5" stroke="#2E7C56" stroke-width="4" stroke-linejoin="round"/>' +
    '<ellipse cx="60" cy="130" rx="12" ry="8" fill="#FFB2A8" opacity=".82"/><ellipse cx="160" cy="130" rx="12" ry="8" fill="#FFB2A8" opacity=".82"/>' +
    eyes + mouth + '</svg>';
}
function brandMark(){
  return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-8"/><path d="M12 14c0-4 2.5-7 7-7.5.5 4.5-2 7.5-7 7.5Z" fill="currentColor" stroke="none" opacity=".95"/><path d="M12 16C12 12.5 9.8 10 6 9.6 5.6 13.2 7.8 15.7 12 16Z" fill="currentColor" stroke="none" opacity=".72"/></svg>';
}

/* ---------- state ---------- */
let state;
let ui;
let storageOk = true;
let hadSaved = false;
let restoredThisLoad = false;
let audioCtx = null;
let chipTimer = null;
let nextReminderAt = Date.now() + REST_MS;

function fitArr(arr, len){
  const out = Array.isArray(arr) ? arr.slice(0, len) : [];
  while(out.length < len) out.push(null);
  return out;
}
function defaultZoneState(zone){
  if(zone === 'garden') return { unlocked:false, stars:0, plots:fitArr([], 6), pets:[], missions:EMPTY_MISSIONS('garden') };
  if(zone === 'grassland') return { stars:0, beds:fitArr([], 2), animals:[], logs:[], missions:EMPTY_MISSIONS('grassland') };
  if(zone === 'forest') return { stars:0, beds:fitArr([], 6), animals:[], logs:[], missions:EMPTY_MISSIONS('forest') };
  return { stars:0, beds:fitArr([], 4), animals:[], logs:[], tidalCleans:0, missions:EMPTY_MISSIONS('ocean') };
}
function defaultReserveState(){
  return {
    observed:{}, sites:{}, ancientSeeds:0, ferns:fitArr([], RESERVE_FERN_COUNT), logs:[],
    trial:{ passed:false, bestCorrect:0, attempts:0 }, lit:false, guardianBadge:false
  };
}
function ensureReserveState(r){
  const base = defaultReserveState();
  const out = Object.assign({}, base, r || {});
  out.observed = (out.observed && typeof out.observed === 'object') ? out.observed : {};
  out.sites = (out.sites && typeof out.sites === 'object') ? out.sites : {};
  out.ancientSeeds = Math.max(0, Number(out.ancientSeeds) || 0);
  out.ferns = fitArr(out.ferns, RESERVE_FERN_COUNT);
  out.logs = Array.isArray(out.logs) ? out.logs : [];
  out.trial = Object.assign({ passed:false, bestCorrect:0, attempts:0 }, out.trial || {});
  out.trial.passed = !!out.trial.passed;
  out.trial.bestCorrect = Math.max(0, Number(out.trial.bestCorrect) || 0);
  out.trial.attempts = Math.max(0, Number(out.trial.attempts) || 0);
  out.lit = !!out.lit;
  out.guardianBadge = !!out.guardianBadge;
  return out;
}
function freshState(){
  return {
    version:2,
    activeBookId:'starter',
    wallet:{ starleaf:0, dailyEarned:0, dailyDate:todayStr() },
    badges:{ total:0, lessonFirstClears:[] },
    daily:{ date:todayStr(), goal:DAILY_GOAL, words:[], goalAwarded:false },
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
function ensureBooks(s){
  BOOKS.forEach(book => {
    if(!s.books[book.id]) s.books[book.id] = { words:{}, clearedLessons:[], chapters:{} };
    const bp = s.books[book.id];
    if(!bp.words) bp.words = {};
    if(!Array.isArray(bp.clearedLessons)) bp.clearedLessons = [];
    if(!bp.chapters) bp.chapters = {};
    book.chapters.forEach(chapter => {
      if(!bp.chapters[chapter.id]) bp.chapters[chapter.id] = { rewardClaimed:false };
      chapter.lessons.forEach(lesson => {
        lesson.words.forEach(w => {
          const old = bp.words[w.id];
          bp.words[w.id] = old ? Object.assign({ status:'new', correct:0, wrong:0, lastSeen:null }, old) : { status:'new', correct:0, wrong:0, lastSeen:null };
        });
      });
    });
  });
}
function normalizeState(saved){
  const base = freshState();
  const s = Object.assign(base, saved || {});
  s.version = 2;
  s.wallet = Object.assign({}, base.wallet, saved.wallet || {});
  s.badges = Object.assign({}, base.badges, saved.badges || {});
  if(!Array.isArray(s.badges.lessonFirstClears)) s.badges.lessonFirstClears = [];
  s.daily = Object.assign({}, base.daily, saved.daily || {});
  if(!Array.isArray(s.daily.words)) s.daily.words = [];
  s.streak = Object.assign({}, base.streak, saved.streak || {});
  const savedZones = (saved && saved.zones) || {};
  const gz = Object.assign({}, defaultZoneState('garden'), savedZones.garden || {});
  gz.plots = fitArr(gz.plots, 6);
  gz.pets = Array.isArray(gz.pets) ? gz.pets.slice(0,4) : [];
  gz.missions = Object.assign(EMPTY_MISSIONS('garden'), gz.missions || {});
  const gs = Object.assign({}, defaultZoneState('grassland'), savedZones.grassland || {});
  gs.beds = fitArr(gs.beds, 2);
  gs.animals = Array.isArray(gs.animals) ? gs.animals.slice(0,3) : [];
  gs.logs = Array.isArray(gs.logs) ? gs.logs : [];
  gs.missions = Object.assign(EMPTY_MISSIONS('grassland'), gs.missions || {});
  const fs = Object.assign({}, defaultZoneState('forest'), savedZones.forest || {});
  fs.beds = fitArr(fs.beds, 6);
  fs.animals = Array.isArray(fs.animals) ? fs.animals.slice(0,3) : [];
  fs.logs = Array.isArray(fs.logs) ? fs.logs : [];
  fs.missions = Object.assign(EMPTY_MISSIONS('forest'), fs.missions || {});
  const oc = Object.assign({}, defaultZoneState('ocean'), savedZones.ocean || {});
  oc.beds = fitArr(oc.beds, 4);
  oc.animals = Array.isArray(oc.animals) ? oc.animals.slice(0,3) : [];
  oc.logs = Array.isArray(oc.logs) ? oc.logs : [];
  oc.tidalCleans = Number(oc.tidalCleans) || 0;
  oc.missions = Object.assign(EMPTY_MISSIONS('ocean'), oc.missions || {});
  const rv = ensureReserveState(savedZones.reserve);
  s.zones = { garden:gz, grassland:gs, forest:fs, ocean:oc, reserve:rv };
  s.inventory = { seeds:{}, tools:{}, cubs:{}, decor:{}, feed:{} };
  ['seeds','tools','cubs','decor','feed'].forEach(k => {
    s.inventory[k] = Object.assign({}, base.inventory[k], (saved.inventory && saved.inventory[k]) || {});
  });
  const coll = Object.assign({}, base.collection, saved.collection || {});
  coll.plants = Array.isArray(coll.plants) ? coll.plants : [];
  coll.animals = Array.isArray(coll.animals) ? coll.animals : [];
  coll.meta = (coll.meta && typeof coll.meta === 'object') ? coll.meta : {};
  s.collection = coll;
  s.companion = (typeof s.companion === 'string' && s.companion) ? s.companion : null;
  s.settings = Object.assign({}, base.settings, saved.settings || {});
  s.meta = Object.assign({}, base.meta, saved.meta || {});
  s.books = saved.books || {};
  ensureBooks(s);
  if(!BOOK_MAP[s.activeBookId]) s.activeBookId = 'starter';
  if(s.session && (!Array.isArray(s.session.questions) || !s.session.questions.length || !s.session.step)) s.session = null;
  return s;
}
function migrateV1(v1){
  const s = freshState();
  ensureBooks(s);
  s.meta.migratedFromV1 = true;
  s.wallet.starleaf = Math.min(DAILY_CAP, Math.max(0, Number(v1.xp) || 0));
  s.settings.sound = !(v1.settings && v1.settings.sound === false);
  if(v1.streak){
    s.streak = { count:Number(v1.streak.count) || 0, lastGoalDate:v1.streak.lastGoalDate || null };
  }
  if(v1.daily && v1.daily.date === todayStr()){
    const words = (v1.daily.words || []).filter(id => WORD_MAP.starter[id]).map(id => 'starter:' + id);
    s.daily = { date:todayStr(), goal:DAILY_GOAL, words, goalAwarded:false };
  }
  const starter = s.books.starter;
  BOOK_MAP.starter.chapters[0].lessons.forEach(l => {
    l.words.forEach(w => {
      const old = v1.words && v1.words[w.id];
      if(old){
        starter.words[w.id] = {
          status: old.status || 'new',
          correct: Number(old.correct) || 0,
          wrong: Number(old.wrong) || 0,
          lastSeen: old.lastSeen || null
        };
      }
    });
    if(l.words.every(w => starter.words[w.id].status === 'mastered')){
      starter.clearedLessons.push(l.id);
      s.badges.lessonFirstClears.push(l.id);
    }
  });
  s.badges.total = s.badges.lessonFirstClears.length;
  if(starter.clearedLessons.length === 3) starter.chapters['starter-c1'].rewardClaimed = true;
  s.zones.garden.unlocked = s.badges.total >= 1;
  return s;
}
function normalizeDay(s){
  const target = s || state;
  const today = todayStr();
  if(target.wallet.dailyDate !== today){ target.wallet.dailyDate = today; target.wallet.dailyEarned = 0; }
  if(target.daily.date !== today){ target.daily = { date:today, goal:DAILY_GOAL, words:[], goalAwarded:false }; }
  const yesterday = prevDayStr(1);
  if(target.streak.lastGoalDate && target.streak.lastGoalDate !== today && target.streak.lastGoalDate !== yesterday){
    target.streak.count = 0;
  }
}
function loadState(){
  let saved = null, v1 = null;
  try{
    const raw = window.localStorage.getItem(STORE_KEY);
    if(raw){ saved = JSON.parse(raw); hadSaved = true; }
    if(!saved){
      const raw1 = window.localStorage.getItem(V1_KEY);
      if(raw1) v1 = JSON.parse(raw1);
    }
  }catch(e){ storageOk = false; }
  if(saved && saved.version === 2) return normalizeState(saved);
  if(v1 && v1.version === 1){ setTimeout(() => toast('已把旧版学习进度迁移到新岛，欢迎回来！','success'), 500); return migrateV1(v1); }
  return freshState();
}

function saveChipState(){
  if(ui.saveStatus === 'saving') return 'is-saving';
  if(ui.saveStatus === 'memory') return 'is-memory';
  return 'is-saved';
}
function saveChipLabel(){
  if(ui.saveStatus === 'saving') return '正在保存…';
  if(ui.saveStatus === 'memory') return '本次会话已保存';
  return '已保存 ' + formatTime(state.meta.savedAt || Date.now());
}
function updateSaveChip(){
  const chip = document.getElementById('saveChip');
  const text = document.getElementById('saveText');
  if(!chip || !text) return;
  chip.className = 'save-chip ' + saveChipState();
  text.textContent = saveChipLabel();
}
function saveState(silent){
  state.meta.savedAt = Date.now();
  let ok = true;
  try{ window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); storageOk = true; }
  catch(e){ ok = false; storageOk = false; }
  ui.saveStatus = ok ? 'saving' : 'memory';
  updateSaveChip();
  if(chipTimer) clearTimeout(chipTimer);
  if(ok) chipTimer = setTimeout(() => { ui.saveStatus = 'saved'; updateSaveChip(); }, 250);
  if(!silent && !ok && !saveState.warned){
    saveState.warned = true;
    toast('当前环境不开放本地存储；把 HTML 文件直接打开即可长期保存。','warn');
  }
  return ok;
}
saveState.warned = false;

/* ---------- audio ---------- */
function speak(word, force){
  if(!force && !state.settings.sound) return false;
  if(!ttsAvailable()){
    if(force) toast('这个浏览器暂时不能朗读，可以看看音标哦。','info');
    return false;
  }
  try{
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US'; u.rate = 0.82; u.pitch = 1.08;
    window.speechSynthesis.speak(u);
    return true;
  }catch(e){
    if(force) toast('朗读没有成功，再点一次试试看。','info');
    return false;
  }
}
function playSfx(kind){
  if(!state.settings.sound) return;
  try{
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if(!Ctx) return;
    if(!audioCtx) audioCtx = new Ctx();
    if(audioCtx.state === 'suspended') audioCtx.resume();
    const notes = kind === 'correct' ? [[660,0,.11],[880,.1,.16]]
      : kind === 'wrong' ? [[300,0,.13],[240,.12,.18]]
      : kind === 'complete' ? [[523,0,.12],[659,.12,.12],[784,.24,.12],[1047,.36,.3]]
      : kind === 'coin' ? [[988,0,.08],[1318,.07,.13]]
      : [];
    const t0 = audioCtx.currentTime + 0.02;
    notes.forEach(([f,start,dur]) => {
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = kind === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t0 + start);
      gain.gain.exponentialRampToValueAtTime(kind === 'wrong' ? 0.028 : 0.055, t0 + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t0 + start); osc.stop(t0 + start + dur + 0.03);
    });
  }catch(e){}
}
function launchConfetti(){
  try{
    if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = document.createElement('div');
    layer.className = 'confetti-layer'; layer.setAttribute('aria-hidden','true');
    const colors = ['#FF8B78','#FFD45E','#7DCB9A','#85D3EC','#B7A4FF','#FFABC0'];
    for(let i=0;i<32;i++){
      const p = document.createElement('i'); p.className = 'confetti';
      p.style.left = (Math.random()*100) + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.width = (6 + Math.random()*6) + 'px';
      p.style.height = (10 + Math.random()*8) + 'px';
      p.style.animationDelay = (Math.random()*0.35) + 's';
      p.style.animationDuration = (1.7 + Math.random()*1.1) + 's';
      p.style.setProperty('--rot', (Math.random()*800 - 400) + 'deg');
      p.style.setProperty('--drift', (Math.random()*140 - 70) + 'px');
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 3400);
  }catch(e){}
}
function toast(message, tone){
  try{
    let stack = document.querySelector('.toast-stack');
    if(!stack){
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role','status'); stack.setAttribute('aria-live','polite');
      document.body.appendChild(stack);
    }
    while(stack.children.length >= 2) stack.removeChild(stack.firstChild);
    const el = document.createElement('div');
    el.className = 'toast' + (tone === 'success' ? ' is-success' : tone === 'warn' ? ' is-warn' : '');
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => { if(el.parentNode) el.parentNode.removeChild(el); }, 220);
    }, 2800);
  }catch(e){}
}

/* ---------- economy & progress ---------- */
function normalizeWalletDate(){
  const today = todayStr();
  if(state.wallet.dailyDate !== today){ state.wallet.dailyDate = today; state.wallet.dailyEarned = 0; }
}
function addPoints(amount){
  normalizeWalletDate();
  const remain = Math.max(0, DAILY_CAP - state.wallet.dailyEarned);
  const got = Math.min(amount, remain);
  state.wallet.starleaf += got;
  state.wallet.dailyEarned += got;
  if(state.session && state.session.step !== 'result'){
    state.session.earnedPoints = (state.session.earnedPoints || 0) + got;
    if(got < amount) state.session.capped = true;
  }
  return got;
}
function itemCount(id){
  const it = ITEMS[id]; if(!it) return 0;
  return Number(state.inventory[it.group][id]) || 0;
}
function addItem(id, qty){
  const it = ITEMS[id]; if(!it) return;
  state.inventory[it.group][id] = (Number(state.inventory[it.group][id]) || 0) + qty;
}
function removeItem(id, qty){
  const it = ITEMS[id]; if(!it) return false;
  const have = Number(state.inventory[it.group][id]) || 0;
  if(have < qty) return false;
  state.inventory[it.group][id] = have - qty;
  return true;
}
function maxFor(id){ const it = ITEMS[id]; return (it && it.max) ? it.max : 99; }
function getBookProgress(bookId){ return state.books[bookId]; }
function getWordRec(bookId, wordId){
  const bp = state.books[bookId];
  if(!bp.words[wordId]) bp.words[wordId] = { status:'new', correct:0, wrong:0, lastSeen:null };
  return bp.words[wordId];
}
function getWord(bookId, wordId){ return WORD_MAP[bookId] && WORD_MAP[bookId][wordId]; }
function allWordsOfBook(book){ return book.chapters.flatMap(c => c.lessons.flatMap(l => l.words)); }
function bookStats(bookId){
  const book = BOOK_MAP[bookId], bp = state.books[bookId];
  let mastered = 0, reviews = 0, total = 0;
  allWordsOfBook(book).forEach(w => {
    total++;
    const st = getWordRec(bookId, w.id).status;
    if(st === 'mastered') mastered++;
    if(st === 'review') reviews++;
  });
  return { cleared: bp.clearedLessons.length, lessons: book.lessonCount, chapters: book.chapterCount, mastered, reviews, total, words: total };
}
function findNextLesson(bookId){
  const book = BOOK_MAP[bookId], bp = state.books[bookId];
  for(const c of book.chapters) for(const l of c.lessons) if(!bp.clearedLessons.includes(l.id)) return { chapter:c, lesson:l };
  return null;
}
function reviewWordsForBook(bookId){
  const book = BOOK_MAP[bookId];
  return allWordsOfBook(book).filter(w => getWordRec(bookId, w.id).status === 'review');
}
function gardenUnlocked(){ return state.zones.garden.unlocked || state.badges.total >= 1; }
function homeUnlocked(){ return state.badges.total >= 1; }
function chapterCompleteCount(){
  let n = 0;
  BOOKS.forEach(book => {
    const bp = state.books[book.id];
    if(!bp) return;
    book.chapters.forEach(ch => {
      if(ch.lessons.every(l => bp.clearedLessons.includes(l.id))) n++;
    });
  });
  return n;
}
function zonePets(zone){
  return zone === 'garden' ? state.zones.garden.pets : (state.zones[zone] ? state.zones[zone].animals : []);
}
function reserveBaseReady(){
  return HABITAT_ZONES.every(z => (state.zones[z].stars || 0) >= 4) && chapterCompleteCount() >= 3;
}
function trialPassed(){ return !!(state.zones.reserve && state.zones.reserve.trial.passed); }
function zoneUnlocked(zone){
  if(zone === 'school') return true;
  if(zone === 'home' || zone === 'garden') return state.badges.total >= 1;
  if(zone === 'grassland') return state.zones.garden.stars >= 1 && state.badges.total >= 2;
  if(zone === 'forest') return state.zones.grassland.stars >= 1 && state.badges.total >= 3;
  if(zone === 'ocean') return state.zones.forest.stars >= 1 && chapterCompleteCount() >= 1;
  if(zone === 'reserve') return reserveBaseReady() && trialPassed();
  return false;
}
function unlockChecklist(zone){
  if(zone === 'school') return [{ label:'默认开放', done:true }];
  if(zone === 'home' || zone === 'garden'){
    return [{ label:'学识徽章 ≥ 1（当前 ' + state.badges.total + '）', done:state.badges.total >= 1 }];
  }
  if(zone === 'grassland'){
    return [
      { label:'花园区生态星 ≥ 1（当前 ' + state.zones.garden.stars + '）', done:state.zones.garden.stars >= 1 },
      { label:'学识徽章 ≥ 2（当前 ' + state.badges.total + '）', done:state.badges.total >= 2 }
    ];
  }
  if(zone === 'forest'){
    return [
      { label:'草地区生态星 ≥ 1（当前 ' + state.zones.grassland.stars + '）', done:state.zones.grassland.stars >= 1 },
      { label:'学识徽章 ≥ 3（当前 ' + state.badges.total + '）', done:state.badges.total >= 3 }
    ];
  }
  if(zone === 'ocean'){
    return [
      { label:'森林区生态星 ≥ 1（当前 ' + state.zones.forest.stars + '）', done:state.zones.forest.stars >= 1 },
      { label:'完成任意 1 个章节（当前 ' + chapterCompleteCount() + ' / 3）', done:chapterCompleteCount() >= 1 }
    ];
  }
  const fourStar = HABITAT_ZONES.filter(z => state.zones[z].stars >= 4).length;
  const trial = state.zones.reserve.trial;
  const trialNote = trial.passed ? '，已通过' : (trial.attempts ? '，最佳 ' + trial.bestCorrect + ' / ' + TRIAL_TOTAL : '');
  return [
    { label:'四个主分区各 ≥ 4 星（当前 ' + fourStar + ' / 4）', done:fourStar >= 4 },
    { label:'完成任意 3 个章节（当前 ' + chapterCompleteCount() + ' / 3）', done:chapterCompleteCount() >= 3 },
    { label:'通过学业试炼（12 题，正确率 ≥ 80%' + trialNote + '）', done:!!trial.passed }
  ];
}
function totalStars(){
  return HABITAT_ZONES.reduce((sum, z) => sum + (state.zones[z].stars || 0), 0);
}
function recordCollection(kind, species, zone){
  if(!kind || !species) return;
  const arr = state.collection[kind];
  if(!Array.isArray(arr)) state.collection[kind] = [];
  if(state.collection[kind].indexOf(species) < 0) state.collection[kind].push(species);
  if(!state.collection.meta || typeof state.collection.meta !== 'object') state.collection.meta = {};
  if(!state.collection.meta[species]){
    state.collection.meta[species] = { kind, firstAt:Date.now(), zone:zone || itemZone(species) };
  }
}
function petCareStage(care){ return care >= 5 ? 2 : care >= 2 ? 1 : 0; }
function allPets(){
  const out = [];
  HABITAT_ZONES.forEach(z => {
    zonePets(z).forEach(p => { if(p && ITEMS[p.species]) out.push({ zone:z, pet:p }); });
  });
  return out;
}
function findPet(petId){
  const list = allPets();
  for(const entry of list) if(entry.pet.id === petId) return entry;
  return null;
}
function ensureLogs(zone){
  const z = state.zones[zone];
  if(!z) return;
  if(!Array.isArray(z.logs)) z.logs = [];
  const seen = new Set(z.logs.map(l => l.key));
  const add = (key, species, text) => {
    if(seen.has(key)) return;
    z.logs.push({ key, species, text, at:Date.now() });
    seen.add(key);
  };
  (z.beds || []).forEach((p, i) => {
    if(p && p.care >= 1 && ITEMS[p.species]) add('bed-' + i, p.species, ITEMS[p.species].name + '：' + ITEMS[p.species].desc);
  });
  (z.animals || []).forEach(a => {
    if(a && (a.care || 0) >= 2 && ITEMS[a.species]) add('animal-' + a.id, a.species, ITEMS[a.species].name + '：' + ITEMS[a.species].desc);
  });
}
function updateHabitatMissions(zone, silent){
  const z = state.zones[zone];
  if(!z) return 0;
  const before = z.stars || 0;
  ensureLogs(zone);
  const beds = (z.beds || []).filter(Boolean);
  let m = {};
  if(zone === 'grassland'){
    const adults = z.animals.filter(a => (a.care || 0) >= 5).length;
    const species = new Set(z.animals.map(a => a.species)).size;
    m = { vine1:beds.length >= 1, vine2:beds.length >= 2, grow1:adults >= 1, twoSpecies:species >= 2, fullRanch:beds.length >= 2 && z.animals.length >= 3 };
  }else if(zone === 'forest'){
    const shrubs = beds.filter(p => p.kind === 'shrub').length;
    const tall = beds.filter(p => p.kind === 'tall').length;
    const species = new Set(z.animals.map(a => a.species)).size;
    m = { shrub2:shrubs >= 2, tall1:tall >= 1, animals2:species >= 2, logs3:(z.logs || []).length >= 3, fullLayers:beds.length >= 6 };
  }else if(zone === 'ocean'){
    const seaweed = beds.filter(p => p.kind === 'seaweed').length;
    const coral = beds.filter(p => p.kind === 'coral' && (p.care || 0) >= 3).length;
    const adult = z.animals.some(a => (a.care || 0) >= 5);
    m = { seaweed2:seaweed >= 2, coral1:coral >= 1, clean3:(z.tidalCleans || 0) >= 3, buddyGrow:adult, bayLog:(z.logs || []).length >= 3 };
  }
  z.missions = m;
  z.stars = (ZONE_MISSIONS[zone] || []).filter(x => m[x.key]).length;
  if(!silent && z.stars > before) setTimeout(() => toast('✨ ' + ZONE_LABEL[zone] + '升到 ' + z.stars + ' 星！','success'), 100);
  return z.stars;
}
function bedKindAt(zone, index){
  if(zone === 'grassland') return 'trellis';
  if(zone === 'forest') return index < 2 ? 'shrub' : index < 4 ? 'fruit' : 'tall';
  if(zone === 'ocean') return index < 2 ? 'seaweed' : 'coral';
  return 'plot';
}
function validSeedForSlot(zone, index, seedId){
  const it = ITEMS[seedId];
  if(!it || it.type !== 'seed' || it.zone !== zone) return false;
  if(zone === 'forest' || zone === 'ocean') return it.slotKind === bedKindAt(zone, index);
  return true;
}

function plotUnlocked(index, stars){
  if(index < 4) return true;
  if(index === 4) return stars >= 2;
  return stars >= 4;
}
function updateGardenMissions(silent){
  const z = state.zones.garden;
  if(!z) return 0;
  const before = z.stars || 0;
  const planted = z.plots.filter(Boolean);
  const bloomed = planted.filter(p => p.care >= 3);
  const m = {
    plant2: planted.length >= 2,
    twoSpecies: new Set(planted.map(p => p.species)).size >= 2,
    bloom3: bloomed.length >= 3,
    adopt1: z.pets.length >= 1,
    decorate: (itemCount('lantern') + itemCount('butterfly_house')) >= 1
  };
  z.missions = m;
  z.stars = GARDEN_MISSIONS.filter(x => m[x.key]).length;
  if(!silent && z.stars > before) setTimeout(() => toast('✨ 花园升到 ' + z.stars + ' 星！新的花圃可能会开放。','success'), 100);
  return z.stars;
}

/* ---------- reserve observation logic ---------- */
function addReserveLog(key, text){
  const r = state.zones.reserve;
  if(!Array.isArray(r.logs)) r.logs = [];
  if(r.logs.some(l => l.key === key)) return;
  r.logs.push({ key, text, at:Date.now() });
}
function reserveStatus(){
  const r = state.zones.reserve;
  const observed = RESERVE_OBSERVATIONS.filter(o => r.observed[o.key]).length;
  const sitesDone = RESERVE_SITES.filter(site => (Number(r.sites[site.key]) || 0) >= 2).length;
  const fernsMature = (r.ferns || []).filter(f => f && (f.care || 0) >= 2).length;
  const logs = (r.logs || []).length;
  const trialDone = !!r.trial.passed;
  const tasks = [
    { key:'observe3', label:'记录 3 处原始森林观察', done:observed >= 3, current:observed + ' / 3' },
    { key:'restore2', label:'修复 2 处远古遗迹', done:sitesDone >= 2, current:sitesDone + ' / 2' },
    { key:'fern1', label:'照料 1 株远古蕨', done:fernsMature >= 1, current:fernsMature + ' / 1' },
    { key:'logs3', label:'完成 3 条守护记录', done:logs >= 3, current:logs + ' / 3' },
    { key:'trial', label:'通过学业试炼', done:trialDone, current:trialDone ? '已通过' : '待通过' }
  ];
  return { tasks, lit:tasks.every(t => t.done), observed, sitesDone, fernsMature, logs };
}
function updateReserveMissions(silent){
  const r = state.zones.reserve;
  if(!r) return null;
  const before = !!r.lit;
  const st = reserveStatus();
  r.lit = st.lit;
  r.guardianBadge = st.lit;
  if(!silent && r.lit && !before) setTimeout(() => toast('🌟 全岛点亮！你成为了芽芽岛的生态守护者。','success'), 120);
  return st;
}

/* ---------- view helpers ---------- */
function go(view){
  if(state.session && state.session.step === 'result'){ state.session = null; ui.lastSpokenKey = null; ui.autoSpeakPending = null; }
  ui.view = view; ui.modal = null; ui.settingsOpen = false;
  saveState(true);
  render(); window.scrollTo(0, 0);
}
function activeSession(){ return state.session && (state.session.step === 'intro' || state.session.step === 'quiz') ? state.session : null; }
function saveChipMarkup(){
  return '<button class="save-chip ' + saveChipState() + '" id="saveChip" type="button" data-action="save-now" title="学习进度实时保存在本机浏览器，点击可立即保存"><span class="save-dot"></span><span id="saveText">' + saveChipLabel() + '</span></button>';
}
function bookProgressBar(bookId){
  const st = bookStats(bookId);
  const pct = st.lessons ? Math.round(st.cleared / st.lessons * 100) : 0;
  return '<div class="bar"><i style="width:' + pct + '%"></i></div>';
}

/* ---------- topbar / bottom nav ---------- */
function navBtn(view, label, iconName){
  const active = (ui.view === view) || (ui.view === 'map' && view === 'map');
  return '<button class="nav-btn' + (active ? ' is-active' : '') + '" type="button" data-action="go" data-view="' + view + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(iconName,17) + '<span>' + label + '</span></button>';
}
function bottomBtn(view, label, iconName){
  const active = ui.view === view;
  return '<button class="bottom-btn' + (active ? ' is-active' : '') + '" type="button" data-action="go" data-view="' + view + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(iconName,21) + '<span>' + label + '</span></button>';
}
function topbarView(){
  const book = BOOK_MAP[state.activeBookId];
  return '<header class="topbar"><div class="topbar-inner">' +
    '<button class="brand" type="button" data-action="go" data-view="map" aria-label="芽芽岛地图首页"><span class="brand-mark">' + brandMark() + '</span><span><span class="brand-name">芽芽岛</span><span class="brand-sub">MAGIC ECO-ISLE</span></span></button>' +
    '<button class="book-pill" type="button" data-action="open-library" aria-label="当前词书：' + esc(book.title) + '，点击打开藏书馆"><span>📚</span><span class="book-title">' + esc(book.title) + '</span><span class="book-lv">' + book.levelLabel + '</span><span class="chev">切换 ›</span></button>' +
    '<nav class="main-nav" aria-label="主导航">' + navBtn('map','地图','map') + navBtn('school','学校','school') + navBtn('workshop','工坊','shop') + navBtn('warehouse','仓库','box') + '</nav>' +
    '<div class="topbar-right">' +
      '<button class="points-pill" type="button" data-action="go" data-view="workshop" aria-label="星叶积分 ' + state.wallet.starleaf + '，点击进入工坊">🍃 <b>' + state.wallet.starleaf + '</b></button>' +
      saveChipMarkup() +
      '<button class="icon-btn" type="button" data-action="open-settings" aria-label="打开设置">' + icon('gear',18) + '</button>' +
    '</div>' +
  '</div></header>';
}
function bottomNavView(){
  return '<nav class="bottom-nav" aria-label="底部导航"><div class="bottom-nav-inner">' +
    bottomBtn('map','地图','map') + bottomBtn('school','学校','school') + bottomBtn('workshop','工坊','shop') + bottomBtn('warehouse','仓库','box') +
  '</div></nav>';
}

/* ---------- map view ---------- */
function zoneStatusLabel(zone){
  if(zoneUnlocked(zone)) return '已开放';
  if(zone === 'reserve') return reserveBaseReady() ? '学业试炼开放' : '未解锁';
  return '未解锁';
}
function pinMarkup(zone){
  const info = ZONE_INFO[zone];
  const unlocked = zoneUnlocked(zone);
  const pos = {
    school:[38,4.5], reserve:[83,3.5], forest:[66,23.5], garden:[16,39.5], grassland:[43,52.5], ocean:[78,61.5], home:[9.5,68]
  }[zone];
  const bg = { school:'#FFE4DD', reserve:'#E7E1F7', forest:'#DFF4E7', garden:'#FFE4DD', grassland:'#FFF1C4', ocean:'#E3F5FB', home:'#FFF1C4' }[zone];
  const ico = { school:'🏫', reserve:'🦕', forest:'🌲', garden:'🌷', grassland:'🐑', ocean:'🐢', home:'🏡' }[zone];
  const title = unlocked ? '前往' + info.name : info.name + '：' + zoneStatusLabel(zone);
  return '<button class="pin' + (ui.selectedZone === zone ? ' is-active' : '') + (unlocked ? '' : ' is-locked') + '" type="button" data-action="jump-zone" data-zone="' + zone + '" title="' + title + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%;--pin-bg:' + bg + '"><span class="pin-ico">' + ico + '</span>' + info.name + (unlocked ? '' : '<span class="pin-lock">·</span>') + '</button>';
}
const MAP_HOTSPOTS = [
  ['school', '540,20 820,90 880,270 820,430 600,450 420,390 440,150'],
  ['garden', '70,380 420,360 590,420 630,560 480,620 130,620'],
  ['home', '50,660 380,620 520,690 480,850 380,900 80,900 30,800'],
  ['grassland', '380,560 700,500 900,540 940,760 800,840 480,820 350,700'],
  ['ocean', '1030,600 1300,560 1580,620 1600,860 1400,950 1100,950 980,830 980,700'],
  ['forest', '870,140 1160,120 1210,300 1150,440 940,470 780,390 790,250'],
  ['reserve', '1240,20 1590,20 1600,300 1320,350 1180,250 1160,100']
];
function mapHotspotsMarkup(){
  return '<div class="map-hotspots" aria-hidden="true"><svg viewBox="0 0 1600 960" preserveAspectRatio="none">' +
    MAP_HOTSPOTS.map(([z, pts]) => '<path d="M' + pts.split(' ').join(' L') + ' Z" data-action="jump-zone" data-zone="' + z + '"' + (zoneUnlocked(z) ? '' : ' class="is-locked"') + '><title>' + ZONE_INFO[z].name + (zoneUnlocked(z) ? '：点击前往' : '：' + zoneStatusLabel(z)) + '</title></path>').join('') +
  '</svg></div>';
}
function mapView(){
  const zone = ZONE_INFO[ui.selectedZone] ? ui.selectedZone : 'school';
  const info = ZONE_INFO[zone];
  const dailyCount = state.daily.words.length;
  const goal = state.daily.goal || DAILY_GOAL;
  const pct = Math.min(100, Math.round(dailyCount / goal * 100));
  const pins = ['school','reserve','forest','garden','grassland','ocean','home'].map(pinMarkup).join('');
  const comp = state.companion ? findPet(state.companion) : null;
  const compChip = comp ? '<div class="companion-chip" aria-label="随行伙伴">随行 · ' + itemEmoji(comp.pet.species) + ' ' + itemName(comp.pet.species) + '</div>' : '';
  return '<div class="map-layout">' +
    '<section class="map-stage" aria-label="魔法生态岛地图">' +
      '<div class="map-banner"><span>今日单词</span><div class="bar"><i style="width:' + pct + '%"></i></div><b>' + dailyCount + ' / ' + goal + '</b><span class="streak">' + (state.streak.count > 0 ? '🔥 连续 ' + state.streak.count + ' 天' : '🌱 今天开始积累') + '</span><span class="map-stars">⭐ 生态 ' + totalStars() + ' / 20</span><span class="map-tip">点区域前往</span></div>' +
      '<div class="map-viewport"><div class="map-frame">' + MAP_SVG.replace('<svg ', '<svg class="map-art" ') + '<div class="map-vignette"></div>' + mapHotspotsMarkup() + '<div class="map-pins" role="group" aria-label="地图分区">' + pins + '</div>' + compChip + '</div></div>' +
      '<div class="map-swipe-hint" aria-hidden="true">← 左右滑动看完整小岛 →</div>' +
      '<div class="loop-strip"><span class="loop-cap">核心循环</span><span class="loop-step">🏫 学校闯关</span><span class="loop-arrow">→</span><span class="loop-step">🍃 星叶积分 + 掉落</span><span class="loop-arrow">→</span><span class="loop-step">🛠️ 工坊兑换</span><span class="loop-arrow">→</span><span class="loop-step">🌱 分区养成</span><span class="loop-arrow">→</span><span class="loop-step">⭐ 生态星</span></div>' +
    '</section>' +
    '<aside class="map-side" aria-label="分区情报">' + mapSideMarkup(zone, info) + '</aside>' +
  '</div>';
}
function lockedZoneCta(zone){
  const prev = { grassland:'garden', forest:'grassland', ocean:'forest' }[zone];
  if(zone === 'reserve') return { view:'school', label:'先去准备开放条件' };
  if(prev && zoneUnlocked(prev) && (state.zones[prev].stars || 0) < 1){
    return { view:prev, label:'去' + ZONE_LABEL[prev] + '拿 1 星' };
  }
  if(prev && !zoneUnlocked(prev)){
    if(prev === 'garden' && state.badges.total >= 1) return { view:'garden', label:'去花园区拿 1 星' };
    return { view:'school', label:'先去学校学习' };
  }
  if(zone === 'ocean') return { view:'school', label:'去学校完成 1 个章节' };
  return { view:'school', label:'去学校攒徽章' };
}
function mapSideMarkup(zone, info){
  const book = BOOK_MAP[state.activeBookId];
  const unlocked = zoneUnlocked(zone);
  const status = zoneStatusLabel(zone);
  const chips = info.resources.map((r, i) => '<span class="chip ' + ['green','yellow','coral'][i % 3] + '">' + r + '</span>').join('');
  let cta = '';
  if(zone === 'school'){
    const st = bookStats(state.activeBookId);
    let label = '去魔法学校';
    let action = 'map-cta'; let dataView = 'school';
    if(state.session && state.session.step === 'result') { label = '查看上次闯关成果'; action = 'resume-session'; dataView = ''; }
    else if(activeSession()){ label = '继续上次闯关'; action = 'resume-session'; dataView = ''; }
    cta = '<div class="zone-cta"><button class="btn btn-primary btn-block" type="button" data-action="' + action + '"' + (dataView ? ' data-view="' + dataView + '"' : '') + '>' + label + ' ' + icon('arrowRight',17) + '</button>' +
      '<button class="btn btn-secondary btn-block" type="button" data-action="open-library">📚 打开藏书馆 · 换一本词书</button></div>';
    const bookMini = '<div class="book-mini"><span class="emoji-tile">' + bookGlyph(book.id) + '</span><span><b>' + esc(book.title) + '</b><span>' + book.levelLabel + ' · 已学 ' + st.cleared + ' / ' + st.lessons + ' 关 · 已掌握 ' + st.mastered + ' / ' + st.total + ' 词</span></span></div>';
    return '<div class="map-side-card"><p class="zone-kicker">' + info.kicker + '</p><div class="zone-head"><h2>' + info.name + '</h2><span class="zone-status">' + status + '</span></div><p class="zone-tagline">' + info.tagline + '</p>' + bookMini +
      '<div class="zone-rule"></div><div class="zone-block"><h3>在这里做什么</h3><ul>' + info.actions.map(a => '<li>' + a + '</li>').join('') + '</ul></div>' +
      '<div class="zone-block"><h3>关键产出</h3><div class="chips">' + chips + '</div></div>' + cta + '</div>';
  }
  if(unlocked){
    const labels = { garden:'进入花园区', home:'回家看看', grassland:'进入草地区', forest:'进入森林区', ocean:'进入海洋区', reserve:'进入保留区' };
    cta = '<div class="zone-cta"><button class="btn btn-primary btn-block" type="button" data-action="map-cta" data-view="' + zone + '">' + (labels[zone] || '进入') + ' ' + icon('arrowRight',17) + '</button></div>';
  }else if(zone === 'reserve'){
    if(reserveBaseReady()){
      cta = '<div class="zone-cta"><button class="btn btn-primary btn-block" type="button" data-action="start-trial">🎓 ' + (state.zones.reserve.trial.attempts ? '再次挑战学业试炼' : '开始学业试炼 · 12 题') + '</button><button class="btn btn-secondary btn-block" type="button" data-action="map-cta" data-view="school">回学校复习</button></div>';
    }else{
      cta = '<div class="zone-cta"><button class="btn btn-secondary btn-block" type="button" disabled>' + icon('lock',16) + ' 先完成开放条件</button><button class="btn btn-primary btn-block" type="button" data-action="map-cta" data-view="school">去学校学习</button></div>';
    }
  }else{
    const target = lockedZoneCta(zone);
    const targetUnlocked = target.view === 'school' || zoneUnlocked(target.view);
    cta = '<div class="zone-cta"><button class="btn btn-secondary btn-block" type="button" disabled>' + icon('lock',16) + ' 尚未解锁</button><button class="btn btn-primary btn-block" type="button" data-action="map-cta" data-view="' + (targetUnlocked ? target.view : 'school') + '">' + target.label + '</button></div>';
  }
  const checks = unlockChecklist(zone).map(c => '<span class="unlock-check' + (c.done ? ' is-done' : '') + '">' + (c.done ? '✓' : '○') + ' ' + c.label + '</span>').join('');
  return '<div class="map-side-card"><p class="zone-kicker">' + info.kicker + '</p><div class="zone-head"><h2>' + info.name + '</h2><span class="zone-status ' + (unlocked ? '' : 'locked') + '">' + status + '</span></div><p class="zone-tagline">' + info.tagline + '</p>' +
    '<div class="zone-rule"></div><div class="zone-block"><h3>在这里做什么</h3><ul>' + info.actions.map(a => '<li>' + a + '</li>').join('') + '</ul></div>' +
    '<div class="zone-block"><h3>关键产出与投入</h3><div class="chips">' + chips + '</div></div>' +
    '<div class="unlock-box"><span>开放条件</span><div class="unlock-checks">' + checks + '</div></div>' + cta + '</div>';
}

/* ---------- school view ---------- */
function schoolView(){
  const book = BOOK_MAP[state.activeBookId];
  const bp = state.books[state.activeBookId];
  const st = bookStats(state.activeBookId);
  const pct = st.lessons ? Math.round(st.cleared / st.lessons * 100) : 0;
  const next = findNextLesson(state.activeBookId);
  const reviewCount = st.reviews;
  const s = state.session;
  let ctaLabel = '开始学习';
  let ctaAction = 'start-next';
  if(s){
    ctaAction = 'resume-session';
    ctaLabel = s.step === 'result' ? '查看上次闯关成果' : (s.step === 'intro' ? '继续认识新单词' : '继续闯关 · 第 ' + (s.index + 1) + ' 题');
  }else if(next){
    ctaLabel = '开始「' + next.lesson.title + '」';
  }else{
    ctaLabel = '复习本词书第一关';
    ctaAction = 'start-next';
  }
  const sessionBanner = s ? '<div class="session-banner"><span>📌 你有一节小关还没完成：' + esc(s.mode === 'review' ? '错词复习' : s.title) + (s.paused ? '（已暂停）' : '') + '</span><button class="btn btn-sun" type="button" data-action="resume-session">继续</button></div>' : '';
  const chapters = book.chapters.map((chapter, ci) => {
    const rec = bp.chapters[chapter.id] || { rewardClaimed:false };
    const rewardItems = Object.entries(chapter.reward.items || {}).map(([id, qty]) => ITEMS[id] ? ITEMS[id].emoji + ' ' + ITEMS[id].short + ' ×' + qty : '').filter(Boolean).join(' · ');
    const doneLessons = chapter.lessons.filter(l => bp.clearedLessons.includes(l.id)).length;
    const lessons = chapter.lessons.map((lesson, li) => {
      const cleared = bp.clearedLessons.includes(lesson.id);
      const wordsPreview = lesson.words.slice(0,3).map(w => w.word).join(' · ') + ' …';
      return '<div class="lesson-row' + (cleared ? ' is-cleared' : '') + '">' +
        '<div class="lesson-dot">' + (cleared ? '✓' : (lesson.emoji || (li + 1))) + '</div>' +
        '<div class="lesson-info"><b>' + esc(lesson.title) + '</b><span>' + esc(wordsPreview) + '</span></div>' +
        '<span class="lesson-state">' + (cleared ? '已学成' : '可学习') + '</span>' +
        '<button class="btn ' + (cleared ? 'btn-secondary' : 'btn-primary') + ' btn-sm" type="button" data-action="start-lesson" data-lesson="' + lesson.id + '">' + (cleared ? '再练一次' : '开始') + '</button>' +
      '</div>';
    }).join('');
    return '<section class="chapter-card">' +
      '<div class="chapter-head"><div class="chapter-title"><span class="chapter-num">' + String(ci + 1).padStart(2,'0') + '</span><div><h3>' + esc(chapter.title) + '</h3><p>' + esc(chapter.subtitle) + ' · 已学 ' + doneLessons + ' / 3 关</p></div></div>' +
      '<div class="chapter-reward"><span class="chip ' + (rec.rewardClaimed ? 'green' : 'yellow') + '">' + (rec.rewardClaimed ? '章节奖励已领' : '首通 +' + chapter.reward.points + ' 星叶' + (rewardItems ? ' · ' + rewardItems : '')) + '</span></div></div>' +
      lessons +
    '</section>';
  }).join('');
  return '<div class="page-head"><div><p class="kicker">MAGIC SCHOOL</p><h1>魔法学校</h1><p>每一节 6 题小关结束后，都能带走星叶积分；第一次完成还会得到学识徽章。</p></div>' +
    '<div class="page-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="open-library">📚 藏书馆</button><button class="btn btn-secondary btn-sm" type="button" data-action="start-review"' + (reviewCount ? '' : ' disabled') + '>🔁 错词复习' + (reviewCount ? ' · ' + reviewCount : '') + '</button></div></div>' +
    sessionBanner +
    '<section class="school-hero"><div class="school-hero-copy"><div class="school-hero-meta"><span class="chip coral">' + book.levelLabel + '</span><span class="chip">' + esc(book.title) + '</span><span class="chip ' + (st.cleared >= st.lessons ? 'green' : 'yellow') + '">' + (st.cleared >= st.lessons ? '本书已学完' : '进行中') + '</span></div>' +
      '<h2>' + (next ? '下一站：' + esc(next.lesson.title) : '这一本已经学完啦，再复习一遍吧') + '</h2>' +
      '<p>' + esc(book.description) + '</p>' +
      '<div class="school-hero-actions"><button class="btn btn-primary" type="button" data-action="' + ctaAction + '">' + esc(ctaLabel) + ' ' + icon('arrowRight',17) + '</button><button class="btn btn-secondary" type="button" data-action="go" data-view="workshop">🛠️ 去工坊</button></div></div>' +
      '<div class="school-side"><div class="school-side-row"><span>已学小关</span><b>' + st.cleared + ' / ' + st.lessons + '</b></div><div class="bar"><i style="width:' + pct + '%"></i></div><div class="school-side-row"><span>已掌握单词</span><b>' + st.mastered + ' / ' + st.total + '</b></div><div class="school-side-row"><span>学识徽章</span><b>' + state.badges.total + ' 枚</b></div><div class="school-side-row"><span>星叶积分</span><b>' + state.wallet.starleaf + '</b></div></div>' +
    '</section>' +
    '<div class="chapter-list">' + chapters + '</div>';
}

/* ---------- library view ---------- */
function libraryView(){
  const activeId = state.activeBookId;
  if(!ui.librarySelected || !BOOK_MAP[ui.librarySelected]) ui.librarySelected = activeId;
  const selected = BOOK_MAP[ui.librarySelected];
  const cards = BOOKS.map(book => {
    const st = bookStats(book.id);
    const pct = st.lessons ? Math.round(st.cleared / st.lessons * 100) : 0;
    return '<button class="book-card book-' + book.id + (ui.librarySelected === book.id ? ' is-selected' : '') + (book.id === activeId ? ' is-active' : '') + '" type="button" data-action="select-book" data-book="' + book.id + '">' +
      '<span class="book-cover"><span>' + bookGlyph(book.id) + '</span><b>' + book.levelLabel + '</b></span>' +
      '<span class="book-card-main"><span class="book-card-title"><b>' + esc(book.title) + '</b>' + (book.id === activeId ? '<span class="book-tag current">当前词书</span>' : '<span class="book-tag">' + book.levelLabel + '</span>') + '</span>' +
      '<span class="book-card-sub">' + esc(book.subtitle) + '</span>' +
      '<span class="book-card-meta"><span>' + book.wordCount + ' 词</span><span>·</span><span>' + book.lessonCount + ' 关</span>' + (st.cleared ? '<span>·</span><span>已学 ' + st.cleared + ' 关</span>' : '') + '</span>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div></span></button>';
  }).join('');
  const st = bookStats(selected.id);
  const pct = st.lessons ? Math.round(st.cleared / st.lessons * 100) : 0;
  const src = selected.source;
  const sample = selected.chapters[0].lessons[0].words.slice(0,6).map(w => '<span class="chip">' + esc(w.word) + '</span>').join('');
  const sourceLink = src.url ? '<a href="' + esc(src.url) + '" target="_blank" rel="noopener">打开来源仓库 ↗</a>' : '';
  return '<div class="page-head"><div><p class="kicker">WORD LIBRARY</p><h1>藏书馆</h1><p>选一本适合现在水平的词书。四本词书的进度与错词分开保存，换书不会丢掉之前学过的内容。</p></div></div>' +
    '<div class="library-layout"><div class="book-list">' + cards + '</div>' +
    '<aside class="book-detail book-' + selected.id + '">' +
      '<div class="book-detail-top"><span class="book-cover"><span>' + bookGlyph(selected.id) + '</span><b>' + selected.levelLabel + '</b></span><div><h2>' + esc(selected.title) + '</h2><p class="sub">' + esc(selected.subtitle) + '</p></div></div>' +
      '<p class="desc">' + esc(selected.description) + '</p>' +
      '<div class="book-stat-row"><div class="book-stat"><b>' + selected.wordCount + '</b><span>单词</span></div><div class="book-stat"><b>' + selected.chapterCount + '</b><span>章节</span></div><div class="book-stat"><b>' + selected.lessonCount + '</b><span>小关</span></div><div class="book-stat"><b>' + st.mastered + '</b><span>已掌握</span></div></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="detail-block"><h3>这本词书会练什么</h3><p>' + (selected.level === 'L1' ? '看图选词、听音选词、拼写补全、词义辨认。' : '词义辨认、听音选词、拼写补全、语境填空、搭配选择。') + '</p></div>' +
      '<div class="detail-block"><h3>先看看 6 个词</h3><div class="chips">' + sample + '</div></div>' +
      '<div class="source-box"><div class="src-line"><span>内容来源</span><b>' + esc(src.name) + '</b><span class="lic">' + esc(src.license) + '</span></div><p>' + esc(src.note || '') + (src.version ? ' · 版本：' + esc(src.version) : '') + '</p>' + (sourceLink ? '<p>' + sourceLink + '</p>' : '') + '</div>' +
      (selected.level === 'L1' ? '' : '<p class="zone-foot">体验词书仅为抽样内容，不代表完整考试大纲；不同考试请以官方要求为准。</p>') +
      '<div class="book-detail-actions">' + (selected.id === activeId ? '<button class="btn btn-primary" type="button" data-action="go" data-view="school">回到魔法学校 ' + icon('arrowRight',16) + '</button>' : '<button class="btn btn-primary" type="button" data-action="use-book" data-book="' + selected.id + '">设为当前词书</button>') + '</div>' +
    '</aside></div>';
}

/* ---------- workshop view ---------- */
function shopView(){
  const tabs = [['all','全部'],['seed','植物'],['tool','工具'],['cub','动物'],['decor','装饰'],['feed','牧草']];
  if(!ui.shopTab) ui.shopTab = 'all';
  const items = SHOP_ORDER.filter(id => ui.shopTab === 'all' || ITEMS[id].type === ui.shopTab);
  const cards = items.map(id => {
    const it = ITEMS[id];
    const owned = itemCount(id);
    const capped = owned >= maxFor(id);
    const short = state.wallet.starleaf < it.price;
    const buyLabel = capped ? '已拥有' : '兑换';
    return '<article class="shop-card"><div class="shop-art" style="background:' + it.tone + '">' + it.emoji + '</div><span class="shop-type">' + TYPE_LABEL[it.type] + (it.zone ? ' · ' + ZONE_LABEL[it.zone] : ' · 通用') + '</span><h3>' + it.name + '</h3><p>' + it.desc + '</p>' +
      '<div class="shop-owned">已拥有 ' + owned + (it.max ? ' / ' + it.max : '') + '</div>' +
      '<div class="shop-buy-row"><span class="price">🍃 <b>' + it.price + '</b> 星叶</span><button class="btn btn-primary btn-sm" type="button" data-action="buy-item" data-item="' + id + '"' + (capped || short ? ' disabled' : '') + '>' + buyLabel + '</button></div>' +
      (short && !capped ? '<div class="shop-owned" style="margin:5px 0 0;color:#A13D31">还差 ' + (it.price - state.wallet.starleaf) + ' 星叶，去学校闯关吧</div>' : '') +
    '</article>';
  }).join('');
  const pct = Math.min(100, Math.round(state.wallet.dailyEarned / DAILY_CAP * 100));
  return '<div class="page-head"><div><p class="kicker">STARLEAF WORKSHOP</p><h1>星叶工坊</h1><p>用学习赚来的星叶积分，兑换植物、工具、动物和牧场装饰。所有商品明码标价，没有抽卡与限时礼包。</p></div>' +
    '<div class="page-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="go" data-view="warehouse">📦 打开仓库</button>' + (gardenUnlocked() ? '<button class="btn btn-secondary btn-sm" type="button" data-action="go" data-view="garden">🌷 去花园</button>' : '') + '</div></div>' +
    '<div class="shop-layout"><div><div class="shop-tabs" role="group" aria-label="商品分类">' + tabs.map(([k,label]) => '<button class="shop-tab' + (ui.shopTab === k ? ' is-active' : '') + '" type="button" data-action="shop-tab" data-tab="' + k + '">' + label + '</button>').join('') + '</div><div class="shop-grid">' + cards + '</div></div>' +
    '<aside class="shop-side"><div class="wallet-card"><div class="k">我的星叶积分</div><div class="big">' + state.wallet.starleaf + ' <span>星叶</span></div><div class="bar"><i style="width:' + pct + '%"></i></div><small>今日已通过学习获得 ' + state.wallet.dailyEarned + ' / ' + DAILY_CAP + ' 星叶。达到上限后仍可学习，但不再增加积分。</small></div>' +
    '<div class="rule-card"><b>积分从哪里来？</b>答对 1 题 +2；完成小关 +12；章节首通 +20；每日 10 词目标 +15。积分只能通过学习获得，不能充值、交易或由花园产出。</div>' +
    '<div class="rule-card"><b>小提示</b>先完成 1 节小关拿到第 1 枚徽章，再回花园种下第一颗种子；拿到 1 星与 2 枚徽章后，草地区也会开放。</div></aside></div>';
}

/* ---------- warehouse view ---------- */
function warehouseView(){
  const groups = [
    ['seeds','🌱','植物与树苗','在花圃、藤架、林位或海藻床里种下，照料 3 次后成熟。', SHOP_ORDER.filter(id => ITEMS[id].group === 'seeds')],
    ['tools','🧰','工具','工具永久保留：洒水壶、修枝剪、观测镜和清洁网会帮助各个分区。', SHOP_ORDER.filter(id => ITEMS[id].group === 'tools')],
    ['cubs','🐾','动物幼崽','在花园区、草地区、森林区或海洋区领养，成为分区里的小伙伴。', SHOP_ORDER.filter(id => ITEMS[id].group === 'cubs')],
    ['decor','🎀','装饰','拥有后自动摆进花园区，点亮花园的布置目标。', SHOP_ORDER.filter(id => ITEMS[id].group === 'decor')],
    ['feed','🌾','牧草','在草地区喂家畜时消耗；即使没有牧草，也可以免费陪伴它们成长。', SHOP_ORDER.filter(id => ITEMS[id].group === 'feed')]
  ];
  const cards = groups.map(([key, ico, title, hint, ids]) => {
    const rows = ids.filter(id => itemCount(id) > 0).map(id => {
      const it = ITEMS[id];
      return '<div class="storage-row"><span class="item-emoji">' + it.emoji + '</span><span><b>' + it.name + '</b><small>' + it.desc + '</small></span><span class="count">×' + itemCount(id) + '</span></div>';
    }).join('');
    return '<section class="storage-card"><div class="storage-head"><span class="emoji-tile">' + ico + '</span><h2>' + title + '</h2><span>' + key + '</span></div><p class="storage-empty" style="padding-top:0">' + hint + '</p><div class="storage-list">' + (rows || '<div class="empty-note">这里还空空的，去工坊或学校章节奖励里找找吧。</div>') + '</div></section>';
  }).join('');
  return '<div class="page-head"><div><p class="kicker">MY STORAGE</p><h1>我的仓库</h1><p>学习与兑换得到的资源都会存放在这里。它们只用于照顾四个生态分区，不会被交易或出售。</p></div>' +
    '<div class="page-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="go" data-view="workshop">🛠️ 去工坊</button>' + (gardenUnlocked() ? '<button class="btn btn-primary btn-sm" type="button" data-action="go" data-view="garden">🌷 去花园</button>' : '<button class="btn btn-primary btn-sm" type="button" data-action="go" data-view="school">去学校解锁花园</button>') + '</div></div>' +
    '<div class="warehouse-grid">' + cards + '</div>';
}

/* ---------- home view ---------- */
function homeView(){
  if(!homeUnlocked()){
    return '<div class="lock-panel"><div class="emoji-tile">🏡</div><h2>玩家之家还没准备好</h2><p>完成任意 1 节 6 词小关，获得第 1 枚学识徽章，就能回到温暖的小屋，也能一起解锁花园区。</p><button class="btn btn-primary" type="button" data-action="go" data-view="school">去魔法学校 ' + icon('arrowRight',16) + '</button></div>';
  }
  const st = bookStats(state.activeBookId);
  const allPetsList = allPets();
  const comp = state.companion ? findPet(state.companion) : null;
  const totalCol = state.collection.plants.length + state.collection.animals.length;
  const totalSpecies = SHOP_ORDER.filter(id => ITEMS[id].type === 'seed' || ITEMS[id].type === 'cub').length;
  const badgeIcons = state.badges.total ? Array.from({length: Math.min(state.badges.total, 9)}).map(() => '🎖️').join('') : '还没有';
  const buddies = allPetsList.slice(0, 8).map(e => '<span class="buddy">' + itemEmoji(e.pet.species) + ' ' + itemName(e.pet.species) + '</span>').join('');
  const zoneCards = HABITAT_ZONES.map(z => {
    const unlocked = zoneUnlocked(z);
    const stars = state.zones[z].stars || 0;
    const ico = { garden:'🌷', grassland:'🐑', forest:'🌲', ocean:'🐢' }[z];
    const names = { garden:'花园区', grassland:'草地区', forest:'森林区', ocean:'海洋区' };
    const sub = { garden:'花圃与小伙伴', grassland:'藤架与家畜', forest:'林层与观察日志', ocean:'珊瑚与海洋伙伴' }[z];
    return '<article class="home-zone-card' + (unlocked ? '' : ' is-locked') + '"><span class="home-zone-ico">' + ico + '</span><div class="home-zone-main"><b>' + names[z] + '</b><small>' + (unlocked ? sub : '尚未解锁') + '</small><div class="mini-stars" aria-label="' + stars + ' 星">' + [0,1,2,3,4].map(i => '<i class="' + (i < stars ? 'on' : '') + '">★</i>').join('') + '</div></div>' + (unlocked ? '<button class="btn btn-secondary btn-sm" type="button" data-action="go" data-view="' + z + '">前往</button>' : '<span class="home-zone-lock">' + icon('lock',14) + '</span>') + '</article>';
  }).join('');
  const collectedEmojis = state.collection.plants.concat(state.collection.animals).slice(0, 10).map(id => '<span class="atlas-mini">' + itemEmoji(id) + '</span>').join('') || '<span class="zone-foot">还没有收集到物种，先去花园种一朵花吧。</span>';
  const reserveUnlocked = zoneUnlocked('reserve');
  const reserveSt = reserveStatus();
  const reserveDone = reserveSt.tasks.filter(t => t.done).length;
  const reserveSub = reserveUnlocked ? '守护进度 ' + reserveDone + ' / 5' + (reserveSt.lit ? ' · 全岛已点亮' : '') : (reserveBaseReady() ? '学业试炼等待挑战' : '四个分区各 4 星 + 完成 3 章 + 学业试炼');
  const reserveCard = '<section class="home-reserve-card"><div class="home-reserve-main"><span class="emoji-tile">🦕</span><div><p class="kicker">PROTECTED RESERVE</p><h2>保留区 · 只观察，不打扰</h2><small>' + reserveSub + '</small></div></div><button class="btn ' + (reserveUnlocked ? 'btn-primary' : 'btn-secondary') + ' btn-sm" type="button" data-action="' + (reserveUnlocked ? 'go' : 'jump-zone') + '"' + (reserveUnlocked ? ' data-view="reserve"' : ' data-zone="reserve"') + '>' + (reserveUnlocked ? '进入保留区' : '查看守护计划') + '</button></section>';
  return '<div class="page-head"><div><p class="kicker">PLAYER HOME</p><h1>玩家之家</h1><p>这里不生产积分，只用来收藏你一路学到的词、种下的植物和遇见的小伙伴。</p></div>' +
    '<div class="page-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="open-atlas">📖 打开图鉴</button><button class="btn btn-secondary btn-sm" type="button" data-action="open-companion-pick">🐾 随行伙伴</button></div></div>' +
    '<section class="home-hero"><div><span class="chip yellow">🏡 我的大本营</span><h2>欢迎回家，小探险家</h2><p>每次回到这里，都能看到自己让这座岛发生了什么变化。准备好后，从地图出发去学校或生态分区吧。</p>' +
    '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="go" data-view="school">去魔法学校</button>' + HABITAT_ZONES.filter(zoneUnlocked).map(z => '<button class="btn btn-secondary" type="button" data-action="go" data-view="' + z + '">' + { garden:'🌷 花园区', grassland:'🐑 草地区', forest:'🌲 森林区', ocean:'🐢 海洋区' }[z] + '</button>').join('') + '<button class="btn btn-secondary" type="button" data-action="go" data-view="warehouse">📦 打开仓库</button></div></div>' +
    '<div class="home-art" aria-hidden="true"><span class="big-emoji">🏡</span><span class="mini m1">🌳</span><span class="mini m2">' + (comp ? itemEmoji(comp.pet.species) : allPetsList[0] ? itemEmoji(allPetsList[0].pet.species) : '🌼') + '</span><span class="mini m3">✨</span></div></section>' +
    '<div class="home-grid"><section class="panel"><p class="kicker">MY JOURNEY</p><h2 style="font-family:var(--font-display);font-size:20px;margin:3px 0 4px">我的小岛收藏</h2><div class="home-stats">' +
      '<div class="home-stat"><b>' + state.badges.total + '</b><span>学识徽章</span></div><div class="home-stat"><b>' + totalStars() + ' / 20</b><span>四区生态星</span></div><div class="home-stat"><b>' + totalCol + ' / ' + totalSpecies + '</b><span>图鉴物种</span></div><div class="home-stat"><b>' + allPetsList.length + '</b><span>动物小伙伴</span></div></div>' +
      '<div class="buddy-row"><span class="buddy">当前词书：' + esc(BOOK_MAP[state.activeBookId].title) + '</span><span class="buddy">已掌握 ' + st.mastered + ' / ' + st.total + ' 词</span>' + buddies + '</div>' +
      '<div class="companion-slot"><span class="companion-emoji">' + (comp ? itemEmoji(comp.pet.species) : '🐾') + '</span><div><b>随行伙伴</b><small>' + (comp ? itemEmoji(comp.pet.species) + ' ' + itemName(comp.pet.species) + ' 正在地图上跟着你冒险。' : '从已经领养的小伙伴里选一只，它会出现在地图上陪你。') + '</small></div><button class="btn btn-secondary btn-sm" type="button" data-action="open-companion-pick">' + (comp ? '更换' : '选择') + '</button></div></section>' +
      '<section class="panel"><p class="kicker">BADGE SHELF</p><h2 style="font-family:var(--font-display);font-size:20px;margin:3px 0 4px">徽章与图鉴柜</h2><p style="margin:0 0 9px;font-size:12px;line-height:1.65;color:var(--muted)">首次完成一小关，就能把一枚学识徽章带回家；植物成熟或领养动物后，图鉴会记下它们。</p><div style="font-size:26px;letter-spacing:3px;line-height:1.5">' + badgeIcons + '</div><div class="atlas-strip">' + collectedEmojis + '</div><div class="home-panel-actions"><button class="btn btn-primary btn-sm" type="button" data-action="open-atlas">📖 打开图鉴 ' + totalCol + ' / ' + totalSpecies + '</button><button class="btn btn-secondary btn-sm" type="button" data-action="open-companion-pick">🐾 换随行伙伴</button></div></section></div>' +
    '<section class="home-zones-wrap"><div class="home-zones-head"><div><p class="kicker">MY ZONES</p><h2>我的四个生态分区</h2></div><span class="zone-foot">每个分区有 5 颗生态星，合计 20 星。</span></div><div class="home-zones">' + zoneCards + '</div></section>' + reserveCard;
}

/* ---------- garden view ---------- */
function plantMarkup(plot, index){
  const sp = SPECIES[plot.species];
  if(!sp) return '';
  let stage = plot.care >= 3 ? 3 : plot.care;
  let petals = '';
  if(stage === 3){
    petals = [0,60,120,180,240,300].map(deg => '<span class="petal" style="--r:' + deg + 'deg"></span>').join('');
  }
  return '<div class="plant stage-' + stage + '" style="--petal:' + sp.petal + ';--pot:' + sp.pot + '">' +
    '<div class="pot"></div><div class="stem"></div><div class="leaf left"></div><div class="leaf right"></div>' +
    (stage === 0 ? '<span class="seed-dot"></span>' : '') +
    '<div class="flower">' + petals + (stage === 2 ? sp.emoji : '') + (stage === 3 ? '<span class="flower-core">' + sp.emoji + '</span>' : '') + '</div>' +
  '</div>';
}
function plotCardMarkup(i, stars){
  const z = state.zones.garden;
  const unlocked = plotUnlocked(i, stars);
  const plot = z.plots[i];
  const label = '花圃 ' + String(i + 1).padStart(2,'0');
  if(!unlocked){
    const need = i === 4 ? 2 : 4;
    return '<div class="plot-card is-locked"><div class="plot-top"><span>' + label + '</span><span class="plot-tag">未扩建</span></div><div class="plot-empty-ico">🔒</div><div class="plot-empty-title">达到 ' + need + ' 星后开放</div><div class="plot-empty-sub">先完成左侧的恢复目标吧</div></div>';
  }
  if(!plot){
    return '<div class="plot-card is-empty"><div class="plot-top"><span>' + label + '</span><span class="plot-tag">空地</span></div><div class="plot-empty-ico">🌱</div><div class="plot-empty-title">种下一朵花</div><div class="plot-empty-sub">消耗 1 颗花种</div><button class="btn btn-primary" type="button" data-action="open-seed-pick" data-slot="' + i + '">＋ 种下</button></div>';
  }
  const sp = SPECIES[plot.species];
  const bloom = plot.care >= 3;
  const sub = bloom ? '已开花 · 进入图鉴' : (plot.care === 0 ? '刚种下 · 浇水 1 / 3' : plot.care === 1 ? '发芽啦 · 再浇水 ' + (3 - plot.care) + ' 次' : '长花苞了 · 再浇水 1 次');
  const dots = [0,1,2].map(k => '<i class="' + (k < Math.min(3, plot.care) ? 'on' : '') + '"></i>').join('');
  return '<div class="plot-card"><div class="plot-top"><span>' + label + '</span><span class="plot-tag">' + (bloom ? '已开花' : '成长中') + '</span></div>' + plantMarkup(plot, i) +
    '<div class="plot-name">' + sp.name + '</div><div class="plot-sub">' + sub + '</div><div class="care-dots" aria-hidden="true">' + dots + '</div>' +
    (bloom ? '<button class="btn btn-secondary" type="button" disabled>已开花</button>' : '<button class="btn btn-primary" type="button" data-action="care-plant" data-slot="' + i + '">' + (itemCount('sprinkler') > 0 ? '💦 自动浇水 +2' : '💧 浇水 +1') + '</button>') +
  '</div>';
}
function petCardMarkup(pet){
  const sp = PET_SPECIES[pet.species];
  const care = pet.care || 0;
  const stage = care >= 5 ? 2 : care >= 2 ? 1 : 0;
  const stageName = ['幼崽', '成长期', '成年'][stage];
  const pct = Math.min(100, Math.round(care / 5 * 100));
  const done = care >= 5;
  return '<div class="pet-card"><div class="pet-emoji">' + sp.emoji + '</div><div class="pet-name">' + sp.name + '</div><div class="pet-stage">' + stageName + '</div><div class="pet-care" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' + (done ? '<span class="chip green">长大啦</span>' : '<button class="btn btn-secondary" type="button" data-action="care-pet" data-pet="' + pet.id + '">陪它玩</button>') + '</div>';
}
function gardenView(){
  if(!gardenUnlocked()){
    return '<div class="lock-panel"><div class="emoji-tile">🌷</div><h2>花园区还在等你</h2><p>完成任意 1 节 6 词小关，获得第 1 枚学识徽章，就能进入花园区。初始会送你 1 颗雏菊种子和基础洒水壶。</p><button class="btn btn-primary" type="button" data-action="go" data-view="school">去魔法学校 ' + icon('arrowRight',16) + '</button></div>';
  }
  const z = state.zones.garden;
  const stars = updateGardenMissions(true);
  const plots = z.plots.map((_, i) => plotCardMarkup(i, stars)).join('');
  const petCards = z.pets.map(petCardMarkup).join('');
  const addPet = z.pets.length < 4 ? '<button class="pet-card is-empty" type="button" data-action="open-pet-pick"><div class="pet-emoji">＋</div><div class="pet-name">领养小伙伴</div><div class="pet-stage">去仓库挑一只幼崽</div></button>' : '';
  const missions = GARDEN_MISSIONS.map(m => '<div class="mission-row' + (z.missions[m.key] ? ' is-done' : '') + '"><span class="star">★</span><span>' + m.label + '</span><span class="check">' + (z.missions[m.key] ? '完成' : '待完成') + '</span></div>').join('');
  const seedChips = ['daisy','tulip','sunflower','rose'].map(id => itemCount(id) > 0 ? '<span class="bag-chip">' + ITEMS[id].emoji + ' ' + ITEMS[id].short + ' ×' + itemCount(id) + '</span>' : '').filter(Boolean).join('') || '<span class="bag-chip">还没有种子</span>';
  const decor = (itemCount('lantern') > 0 ? '🏮' : '') + (itemCount('butterfly_house') > 0 ? '🦋' : '');
  return '<div class="page-head"><div><p class="kicker">FLOWER GARDEN</p><h1>花园区</h1><p>第一次照顾生命的地方。种下种子、浇水、领养小动物，把学习得到的资源变成一座会开花的花园。</p></div>' +
    '<div class="garden-head-right"><span class="stat-pill sun">⭐ 生态星 ' + stars + ' / 5</span><span class="stat-pill leaf">🌷 已开花 ' + z.plots.filter(p => p && p.care >= 3).length + ' 朵</span><span class="stat-pill">🐾 小伙伴 ' + z.pets.length + '</span></div></div>' +
    '<div class="garden-layout"><section class="garden-scene"><div class="garden-world"><div class="garden-world-head"><h2>我的小花园</h2><span>' + (itemCount('sprinkler') > 0 ? '💦 自动洒水壶生效中 · 每次浇水 +2 成长' : '💧 每次浇水 +1 成长，3 次后开花') + '</span></div>' +
      (decor ? '<div class="decor-strip" aria-label="已摆放装饰">' + decor + '</div>' : '') +
      '<div class="plots-grid">' + plots + '</div>' +
      '<div class="pets-panel"><div class="pets-head"><h3>小动物乐园</h3><span>领养后可以陪它们玩，长大不需要等待</span></div><div class="pets-grid">' + petCards + addPet + '</div></div>' +
    '</div></section>' +
    '<aside class="garden-aside"><section class="mission-card"><h3>花园恢复目标</h3><p class="mission-sub">每完成 1 项，点亮 1 颗生态星。</p><div class="mission-list">' + missions + '</div></section>' +
    '<section class="garden-bag"><h3>我的种子袋</h3><div class="bag-line">' + seedChips + '</div><p>种子可以在工坊兑换，也会从章节首通奖励里获得。花圃 5 在 2 星开放，花圃 6 在 4 星开放。</p><button class="btn btn-secondary btn-block" type="button" data-action="go" data-view="workshop">🛠️ 去工坊补给</button></section>' +
    '<div class="star-banner">💡 这里不产生星叶积分。花园的回报是生态星、图鉴和一座越来越热闹的小岛。</div></aside></div>';
}

/* ---------- grassland / forest / ocean views ---------- */
function habitatKinds(zone){
  if(zone === 'grassland') return [{ kind:'trellis', title:'藤架', hint:'2 个藤架位 · 照料 3 次后成熟', indexes:[0,1], emptyTitle:'搭起藤架' }];
  if(zone === 'forest') return [
    { kind:'shrub', title:'灌木带', hint:'2 个灌木位 · 照料 3 次后成熟', indexes:[0,1], emptyTitle:'种下灌木' },
    { kind:'fruit', title:'果树带', hint:'2 个果树位 · 照料 3 次后成熟', indexes:[2,3], emptyTitle:'种下果树' },
    { kind:'tall', title:'高树带', hint:'2 个高树位 · 照料 3 次后成熟', indexes:[4,5], emptyTitle:'种下高树' }
  ];
  return [
    { kind:'seaweed', title:'海藻床', hint:'2 个海藻位 · 照料 3 次后成长', indexes:[0,1], emptyTitle:'种下海藻' },
    { kind:'coral', title:'珊瑚礁', hint:'2 个珊瑚位 · 照料 3 次后修复', indexes:[2,3], emptyTitle:'修复珊瑚' }
  ];
}
function bedSlotLabel(zone, index){
  const labels = { trellis:'藤架', shrub:'灌木', fruit:'果树', tall:'高树', seaweed:'海藻', coral:'珊瑚' };
  const kind = bedKindAt(zone, index);
  const local = zone === 'grassland' ? index + 1 : (index % 2) + 1;
  return labels[kind] + ' ' + String(local).padStart(2, '0');
}
function habitatBedCard(zone, slot){
  const z = state.zones[zone];
  const bed = z.beds[slot];
  const kind = bedKindAt(zone, slot);
  const slotLabel = bedSlotLabel(zone, slot);
  const emptyTitles = { trellis:'搭起藤架', shrub:'种下灌木', fruit:'种下果树', tall:'种下高树', seaweed:'种下海藻', coral:'修复珊瑚' };
  if(!bed){
    return '<div class="habitat-card is-empty"><div class="plot-top"><span>' + slotLabel + '</span><span class="plot-tag">空位</span></div>' +
      '<div class="habitat-art is-empty" aria-hidden="true"><span class="habitat-emoji">' + (kind === 'coral' ? '🐚' : '🌱') + '</span></div>' +
      '<div class="plot-name">' + emptyTitles[kind] + '</div><div class="plot-sub">消耗 1 份种苗</div>' +
      '<button class="btn btn-primary" type="button" data-action="open-habitat-seed" data-zone="' + zone + '" data-slot="' + slot + '">＋ ' + (kind === 'coral' ? '修复' : '种下') + '</button></div>';
  }
  const it = ITEMS[bed.species];
  const care = Math.min(3, bed.care || 0);
  const mature = care >= 3;
  const stages = it.stages || ['🌱','🌿',it.emoji];
  const showEmoji = mature ? it.emoji : stages[Math.min(care, stages.length - 1)];
  let part = '再照料 ' + (3 - care) + ' 次就成熟';
  if(mature) part = kind === 'coral' ? '珊瑚修复完成，已进入图鉴' : '已成熟，已加入图鉴';
  else if(kind === 'coral') part = '再照料 ' + (3 - care) + ' 次就修复';
  let careLabel = '🌿 照料 +1';
  if(zone === 'grassland') careLabel = itemCount('sprinkler') > 0 ? '💧 照料 +2' : '💧 照料 +1';
  if(zone === 'forest') careLabel = itemCount('shears') > 0 ? '✂️ 修剪 +2' : '✂️ 修剪 +1';
  if(zone === 'ocean') careLabel = '🐚 照料 +1';
  const dots = [0,1,2].map(k => '<i class="' + (k < care ? 'on' : '') + '"></i>').join('');
  const tag = mature ? (kind === 'coral' ? '已修复' : '已成熟') : '成长中';
  return '<div class="habitat-card"><div class="plot-top"><span>' + slotLabel + '</span><span class="plot-tag">' + tag + '</span></div>' +
    '<div class="habitat-art stage-' + care + (mature ? ' is-mature' : '') + '" style="--tone:' + it.tone + '" aria-hidden="true"><span class="habitat-halo"></span><span class="habitat-emoji">' + showEmoji + '</span>' + (mature ? '<span class="habitat-spark">✦</span>' : '') + '</div>' +
    '<div class="plot-name">' + it.short + '</div><div class="plot-sub">' + part + '</div><div class="care-dots" aria-hidden="true">' + dots + '</div>' +
    (mature ? '<button class="btn btn-secondary" type="button" disabled>' + (kind === 'coral' ? '已修复' : '已成熟') + '</button>' : '<button class="btn btn-primary" type="button" data-action="care-habitat-plant" data-zone="' + zone + '" data-slot="' + slot + '">' + careLabel + '</button>') +
  '</div>';
}
function habitatAnimalCard(zone, pet){
  const it = ITEMS[pet.species];
  const care = pet.care || 0;
  const stage = petCareStage(care);
  const stageName = ['幼崽', '成长期', '成年'][stage];
  const pct = Math.min(100, Math.round(care / 5 * 100));
  const comp = state.companion === pet.id;
  let actions = '';
  if(care >= 5){
    actions = '<span class="chip green">已成年</span>' + (comp ? '<span class="chip yellow">随行中</span>' : '');
  }else if(zone === 'grassland'){
    if(itemCount('feed') > 0){
      actions += '<button class="btn btn-primary btn-sm" type="button" data-action="care-habitat-animal" data-zone="grassland" data-pet="' + pet.id + '" data-mode="feed">🌾 喂草 +2</button>';
    }
    actions += '<button class="btn btn-secondary btn-sm" type="button" data-action="care-habitat-animal" data-zone="grassland" data-pet="' + pet.id + '" data-mode="care">🤝 陪伴 +1</button>';
  }else if(zone === 'forest'){
    const bonus = itemCount('telescope') > 0;
    actions = '<button class="btn btn-primary btn-sm" type="button" data-action="care-habitat-animal" data-zone="forest" data-pet="' + pet.id + '" data-mode="care">' + (bonus ? '🔭 观察 +2' : '🍃 陪伴 +1') + '</button>';
  }else{
    actions = '<button class="btn btn-primary btn-sm" type="button" data-action="care-habitat-animal" data-zone="ocean" data-pet="' + pet.id + '" data-mode="care">🫧 陪伴 +1</button>';
  }
  return '<div class="habitat-animal-card"><div class="plot-top"><span>' + stageName + '</span>' + (comp ? '<span class="chip yellow">随行中</span>' : '<span class="plot-tag">' + Math.min(care, 5) + ' / 5</span>') + '</div>' +
    '<div class="habitat-animal-art stage-' + stage + '" aria-hidden="true"><span>' + it.emoji + '</span></div>' +
    '<div class="plot-name">' + it.short + '</div><div class="plot-sub">' + stageName + ' · 照顾 ' + Math.min(care, 5) + ' / 5 次</div>' +
    '<div class="pet-care" aria-hidden="true"><i style="width:' + pct + '%"></i></div><div class="habitat-actions">' + actions + '</div></div>';
}
function habitatEmptyAnimalCard(zone, index){
  const labels = { grassland:'畜栏', forest:'栖息位', ocean:'海湾' };
  return '<div class="habitat-animal-card is-empty"><div class="plot-top"><span>' + labels[zone] + ' ' + String(index + 1).padStart(2, '0') + '</span><span class="plot-tag">空位</span></div>' +
    '<div class="habitat-animal-art is-empty" aria-hidden="true"><span>＋</span></div><div class="plot-name">领养一只伙伴</div><div class="plot-sub">在工坊兑换幼崽</div>' +
    '<button class="btn btn-primary btn-sm" type="button" data-action="open-habitat-pet" data-zone="' + zone + '">＋ 领养</button></div>';
}
function tidalCardMarkup(z){
  const cleans = z.tidalCleans || 0;
  const step = itemCount('net') > 0 ? 2 : 1;
  const done = cleans >= 3;
  return '<div class="tidal-card"><div class="tidal-art" aria-hidden="true"><span>🪣</span><span>🌊</span></div>' +
    '<div class="tidal-copy"><b>潮池清理</b><small>已清理 ' + Math.min(cleans, 6) + ' / 3 次 · 每次 +' + step + ' 进度</small><div class="pet-care" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(cleans / 3 * 100)) + '%"></i></div></div>' +
    '<button class="btn btn-primary btn-sm" type="button" data-action="clean-tidal"' + (done ? ' disabled' : '') + '>' + (done ? '已清理干净' : '🧹 清理潮池') + '</button></div>';
}
function habitatLogCard(zone){
  const z = state.zones[zone];
  const logs = z.logs || [];
  const title = zone === 'forest' ? '观察日志' : '海湾观察记录';
  const hint = zone === 'forest' ? '照料植物 1 次或陪伴动物 2 次后，会自动记下一条观察。' : '照料海藻 / 珊瑚 1 次或陪伴海洋伙伴 2 次后，会自动记下一条观察。';
  const rows = logs.slice(-3).reverse().map(l => '<div class="log-row"><span>' + itemEmoji(l.species) + '</span><p>' + esc(l.text) + '</p></div>').join('') || '<div class="empty-note">还没有观察记录。先去照料一位植物或动物朋友吧。</div>';
  return '<section class="log-card"><h3>' + title + ' <span>' + logs.length + ' 条</span></h3><p class="mission-sub">' + hint + '</p><div class="log-list">' + rows + '</div></section>';
}
function habitatLockView(zone){
  const info = ZONE_INFO[zone];
  const ico = { grassland:'🐑', forest:'🌲', ocean:'🐢' }[zone] || '🌱';
  const checks = unlockChecklist(zone).map(c => '<span class="unlock-check' + (c.done ? ' is-done' : '') + '">' + (c.done ? '✓' : '○') + ' ' + c.label + '</span>').join('');
  const target = lockedZoneCta(zone);
  const view = target.view === 'school' || zoneUnlocked(target.view) ? target.view : 'school';
  return '<div class="lock-panel"><div class="emoji-tile">' + ico + '</div><h2>' + info.name + '还没准备好</h2><p>' + info.tagline + '</p><div class="unlock-checks is-big">' + checks + '</div><button class="btn btn-primary" type="button" data-action="map-cta" data-view="' + view + '">' + target.label + ' ' + icon('arrowRight',16) + '</button></div>';
}
function habitatView(zone){
  if(!zoneUnlocked(zone)) return habitatLockView(zone);
  const z = state.zones[zone];
  const stars = updateHabitatMissions(zone, true);
  const meta = {
    grassland:{ kicker:'GRASSLAND', title:'草地区', desc:'把藤架搭起来，让牛羊马在牧场上交朋友。这里的节奏比花园慢一点，但会更热闹。', world:'我的牧场', hint:'完成 2 个藤架 + 3 个畜栏，点亮整片牧场', animalTitle:'畜栏', animalHint:'3 个畜栏位 · 陪它们玩 5 次后成年', starNote:'这里不产出星叶积分。草地的回报是生态星、图鉴和一座越来越热闹的牧场。' },
    forest:{ kicker:'ENCHANTED FOREST', title:'森林区', desc:'从灌木到高树，一层一层把森林搭起来。鹿、狐狸和小熊会在这里安家，观察日志也会慢慢变厚。', world:'我的森林', hint:'灌木、果树、高树三层都要有人住哦', animalTitle:'森林朋友', animalHint:'3 个栖息位 · 陪它们玩 5 次后成年', starNote:'这里不产出星叶积分。森林的回报是生态星、观察日志和越来越丰富的林层。' },
    ocean:{ kicker:'OCEAN COVE', title:'海洋区', desc:'潮水、珊瑚与海藻构成的蓝色家园。这里的关键词是“守护”，不是“占有”。', world:'我的珊瑚湾', hint:'种海藻、修珊瑚、清理潮池，守护小海湾', animalTitle:'开放海湾', animalHint:'3 个伙伴位 · 陪伴 5 次后长大', starNote:'这里不产出星叶积分。海洋的回报是生态星、观察记录和一片清澈的海湾。' }
  }[zone];
  const kinds = habitatKinds(zone);
  const totalBeds = z.beds.length;
  const planted = z.beds.filter(Boolean).length;
  const collectedHere = state.collection.plants.concat(state.collection.animals).filter(id => itemZone(id) === zone).length;
  const totalHere = SHOP_ORDER.filter(id => (ITEMS[id].type === 'seed' || ITEMS[id].type === 'cub') && ITEMS[id].zone === zone).length;
  const seedIds = SHOP_ORDER.filter(id => ITEMS[id].type === 'seed' && ITEMS[id].zone === zone);
  const bag = seedIds.filter(id => itemCount(id) > 0).map(id => '<span class="bag-chip">' + ITEMS[id].emoji + ' ' + ITEMS[id].short + ' ×' + itemCount(id) + '</span>').join('') || '<span class="bag-chip">还没有种苗</span>';
  const tools = [];
  if(zone === 'grassland'){
    if(itemCount('sprinkler') > 0) tools.push('💦 自动洒水壶：每次照料 +2 成长');
    tools.push('🌾 牧草 ×' + itemCount('feed') + (itemCount('feed') > 0 ? '：喂草每次 +2 成长' : '：可在工坊兑换'));
  }else if(zone === 'forest'){
    if(itemCount('shears') > 0) tools.push('✂️ 修枝剪：每次修剪 +2 成长');
    if(itemCount('telescope') > 0) tools.push('🔭 观测镜：陪伴动物每次 +2 成长');
    if(!tools.length) tools.push('工具：修枝剪 / 观测镜可在工坊兑换');
  }else{
    if(itemCount('net') > 0) tools.push('🧹 清洁网：每次清理潮池 +2 进度');
    else tools.push('工具：清洁网可在工坊兑换');
  }
  const toolStrip = tools.map(t => '<span class="tool-chip">' + t + '</span>').join('');
  const groups = kinds.map(group => {
    const cards = group.indexes.map(slot => habitatBedCard(zone, slot)).join('');
    return '<div class="habitat-section"><div class="habitat-section-head"><h3>' + group.title + '</h3><span>' + group.hint + '</span></div><div class="habitat-grid cols-' + group.indexes.length + '">' + cards + '</div></div>';
  }).join('');
  const animalCards = [0,1,2].map(i => z.animals[i] ? habitatAnimalCard(zone, z.animals[i]) : habitatEmptyAnimalCard(zone, i)).join('');
  const missions = ZONE_MISSIONS[zone].map(m => '<div class="mission-row' + (z.missions[m.key] ? ' is-done' : '') + '"><span class="star">★</span><span>' + m.label + '</span><span class="check">' + (z.missions[m.key] ? '完成' : '待完成') + '</span></div>').join('');
  const tidal = zone === 'ocean' ? tidalCardMarkup(z) : '';
  const logs = (zone === 'forest' || zone === 'ocean') ? habitatLogCard(zone) : '';
  return '<div class="page-head"><div><p class="kicker">' + meta.kicker + '</p><h1>' + meta.title + '</h1><p>' + meta.desc + '</p></div>' +
    '<div class="garden-head-right"><span class="stat-pill sun">⭐ 生态星 ' + stars + ' / 5</span><span class="stat-pill leaf">🌱 已种下 ' + planted + ' / ' + totalBeds + '</span><span class="stat-pill">🐾 小伙伴 ' + z.animals.length + ' / 3</span><span class="stat-pill">📖 图鉴 ' + collectedHere + ' / ' + totalHere + '</span></div></div>' +
    '<div class="garden-layout"><section class="garden-scene"><div class="garden-world habitat-world is-' + zone + '"><div class="garden-world-head"><h2>' + meta.world + '</h2><span>' + meta.hint + '</span></div>' +
      '<div class="tool-strip">' + toolStrip + '</div>' + groups + tidal +
      '<div class="habitat-section"><div class="habitat-section-head"><h3>' + meta.animalTitle + '</h3><span>' + meta.animalHint + '</span></div><div class="habitat-grid cols-3">' + animalCards + '</div></div>' +
    '</div></section>' +
    '<aside class="garden-aside"><section class="mission-card"><h3>' + meta.title + '恢复目标</h3><p class="mission-sub">每完成 1 项，点亮 1 颗生态星。</p><div class="mission-list">' + missions + '</div></section>' +
    '<section class="garden-bag"><h3>我的' + (zone === 'ocean' ? '海湾物资' : zone === 'forest' ? '林间背包' : '牧场背包') + '</h3><div class="bag-line">' + bag + '</div><p>' + tools.join(' · ') + '</p><div class="aside-actions"><button class="btn btn-secondary btn-block" type="button" data-action="go" data-view="workshop">🛠️ 去工坊补给</button><button class="btn btn-secondary btn-block" type="button" data-action="go" data-view="map">🗺️ 回到地图</button></div></section>' +
    logs + '<div class="star-banner">💡 ' + meta.starNote + '</div></aside></div>';
}

/* ---------- protected reserve view (stage 3) ---------- */
function litIslandMarkup(){
  return '<section class="lit-island" aria-label="全岛点亮">' +
    '<div class="lit-art" aria-hidden="true"><span class="lit-ray r1"></span><span class="lit-ray r2"></span><span class="lit-island-core">🏝️</span><span class="lit-mini m1">🌷</span><span class="lit-mini m2">🌲</span><span class="lit-mini m3">🐢</span><span class="lit-mini m4">🦕</span></div>' +
    '<div class="lit-copy"><p class="kicker">ISLAND LIT</p><h2>全岛点亮！</h2><p>四个生态分区和保留区都恢复了生机。你不只是收集了图鉴，还学会了观察、修复和守护。</p><span class="chip green">🛡️ 生态守护徽章 · 已获得</span></div>' +
  '</section>';
}
function reserveObservationCard(o, idx){
  const r = state.zones.reserve;
  const done = !!r.observed[o.key];
  return '<div class="habitat-card reserve-card' + (done ? ' is-mature-card' : '') + '">' +
    '<div class="plot-top"><span>观察点 ' + String(idx + 1).padStart(2,'0') + '</span><span class="plot-tag">' + (done ? '已记录' : '待观察') + '</span></div>' +
    '<div class="habitat-art' + (done ? ' is-mature' : '') + '" style="--tone:' + o.tone + '" aria-hidden="true"><span class="habitat-halo"></span><span class="habitat-emoji">' + o.emoji + '</span>' + (done ? '<span class="habitat-spark">✦</span>' : '') + '</div>' +
    '<div class="plot-name">' + o.name + '</div><div class="plot-sub">' + o.desc + '</div>' +
    (done ? '<button class="btn btn-secondary" type="button" disabled>已记入观察日志</button>' : '<button class="btn btn-primary" type="button" data-action="observe-reserve" data-key="' + o.key + '">🔭 记录观察</button>') +
  '</div>';
}
function reserveSiteCard(site, idx){
  const r = state.zones.reserve;
  const steps = Number(r.sites[site.key]) || 0;
  const capped = Math.min(2, steps);
  const done = capped >= 2;
  const nextLabel = site.steps[Math.min(capped, 1)];
  const dots = [0,1].map(k => '<i class="' + (k < capped ? 'on' : '') + '"></i>').join('');
  const sub = done ? '修复完成 · 已收藏 1 颗远古蕨种' : (capped === 0 ? '岩层还盖着它，先' + site.steps[0] : '已完成「' + site.steps[0] + '」，再' + site.steps[1]);
  return '<div class="habitat-card reserve-card' + (done ? ' is-mature-card' : '') + '">' +
    '<div class="plot-top"><span>远古遗迹 ' + String(idx + 1).padStart(2,'0') + '</span><span class="plot-tag">' + (done ? '已修复' : capped > 0 ? '修复中' : '未修复') + '</span></div>' +
    '<div class="habitat-art stage-' + capped + (done ? ' is-mature' : '') + '" style="--tone:' + site.tone + '" aria-hidden="true"><span class="habitat-halo"></span><span class="habitat-emoji">' + site.emoji + '</span>' + (done ? '<span class="habitat-spark">✦</span>' : '') + '</div>' +
    '<div class="plot-name">' + site.name + '</div><div class="plot-sub">' + sub + '</div><div class="care-dots" aria-hidden="true">' + dots + '</div>' +
    (done ? '<button class="btn btn-secondary" type="button" disabled>已修复</button>' : '<button class="btn btn-primary" type="button" data-action="restore-reserve-site" data-key="' + site.key + '">✨ ' + nextLabel + '</button>') +
  '</div>';
}
function reserveFernCard(slot){
  const r = state.zones.reserve;
  const f = r.ferns[slot];
  const label = '远古蕨 ' + String(slot + 1).padStart(2,'0');
  if(!f){
    const canPlant = (r.ancientSeeds || 0) > 0;
    return '<div class="habitat-card reserve-card is-empty"><div class="plot-top"><span>' + label + '</span><span class="plot-tag">空地</span></div>' +
      '<div class="habitat-art is-empty" aria-hidden="true"><span class="habitat-emoji">🌱</span></div>' +
      '<div class="plot-name">种下远古蕨</div><div class="plot-sub">' + (canPlant ? '消耗 1 颗远古蕨种' : '修复远古遗迹获得蕨种') + '</div>' +
      '<button class="btn btn-primary" type="button" data-action="plant-reserve-fern" data-slot="' + slot + '"' + (canPlant ? '' : ' disabled') + '>＋ 种下</button></div>';
  }
  const care = Math.min(2, f.care || 0);
  const mature = care >= 2;
  const dots = [0,1].map(k => '<i class="' + (k < care ? 'on' : '') + '"></i>').join('');
  const sub = mature ? '远古蕨已舒展叶片，正在恢复远古蕨林' : (care === 0 ? '刚种下 · 再浇水 2 次' : '长出小叶片 · 再浇水 1 次');
  return '<div class="habitat-card reserve-card' + (mature ? ' is-mature-card' : '') + '"><div class="plot-top"><span>' + label + '</span><span class="plot-tag">' + (mature ? '已成熟' : '成长中') + '</span></div>' +
    '<div class="habitat-art stage-' + care + (mature ? ' is-mature' : '') + '" style="--tone:#E3F4E6" aria-hidden="true"><span class="habitat-halo"></span><span class="habitat-emoji">' + (care === 0 ? '🌱' : '🌿') + '</span>' + (mature ? '<span class="habitat-spark">✦</span>' : '') + '</div>' +
    '<div class="plot-name">远古蕨</div><div class="plot-sub">' + sub + '</div><div class="care-dots" aria-hidden="true">' + dots + '</div>' +
    (mature ? '<button class="btn btn-secondary" type="button" disabled>已成熟</button>' : '<button class="btn btn-primary" type="button" data-action="care-reserve-fern" data-slot="' + slot + '">💧 浇水 +1</button>') + '</div>';
}
function reserveLockView(){
  const info = ZONE_INFO.reserve;
  const checks = unlockChecklist('reserve').map(c => '<span class="unlock-check' + (c.done ? ' is-done' : '') + '">' + (c.done ? '✓' : '○') + ' ' + c.label + '</span>').join('');
  const base = reserveBaseReady();
  const trial = state.zones.reserve.trial;
  const trialNote = trial.attempts
    ? '学业试炼：已尝试 ' + trial.attempts + ' 次，最佳 ' + trial.bestCorrect + ' / ' + TRIAL_TOTAL + '（正确率 ' + Math.round(trial.bestCorrect / TRIAL_TOTAL * 100) + '%）。不限重试次数。'
    : '学业试炼是混合复习 12 题，覆盖已学过的单词，正确率 ≥ 80% 即可通过，不限重试次数。';
  return '<div class="reserve-gate"><div class="lock-panel reserve-lock-panel"><span class="reserve-gate-ico" aria-hidden="true">🦕</span><p class="kicker">PROTECTED RESERVE</p><h1>保留区 · 只观察，不打扰</h1><p>' + info.tagline + '</p>' +
    '<div class="unlock-checks is-big">' + checks + '</div>' +
    '<p class="zone-foot">' + trialNote + '</p>' +
    '<div class="zone-cta">' +
      (base ? '<button class="btn btn-primary btn-block" type="button" data-action="start-trial">🎓 ' + (trial.attempts ? '再次挑战学业试炼' : '开始学业试炼 · 12 题') + '</button>' : '<button class="btn btn-secondary btn-block" type="button" disabled>' + icon('lock',16) + ' 先完成前两项条件</button>') +
      '<button class="btn btn-secondary btn-block" type="button" data-action="map-cta" data-view="school">回学校复习</button>' +
      '<button class="btn btn-secondary btn-block" type="button" data-action="go" data-view="map">回到地图</button>' +
    '</div></div></div>';
}
function reserveView(){
  if(!zoneUnlocked('reserve')) return reserveLockView();
  const r = state.zones.reserve;
  const st = updateReserveMissions(true);
  const tasksDone = st.tasks.filter(t => t.done).length;
  const obsCards = RESERVE_OBSERVATIONS.map((o, i) => reserveObservationCard(o, i)).join('');
  const siteCards = RESERVE_SITES.map((site, i) => reserveSiteCard(site, i)).join('');
  const fernCards = [0,1,2].map(i => reserveFernCard(i)).join('');
  const tasks = st.tasks.map(t => '<div class="mission-row' + (t.done ? ' is-done' : '') + '"><span class="star">★</span><span>' + t.label + '</span><span class="check">' + (t.done ? '完成' : t.current) + '</span></div>').join('');
  const logRows = (r.logs || []).slice().reverse().map(l => '<div class="log-row"><span>📝</span><p>' + esc(l.text) + '</p></div>').join('') || '<div class="empty-note">还没有守护记录。先去原始森林记录一处观察，或修复一处远古遗迹吧。</div>';
  const trial = r.trial;
  const trialNote = trial.passed ? '✅ 学业试炼已通过' : '尚未通过 · 最佳 ' + trial.bestCorrect + ' / ' + TRIAL_TOTAL;
  return '<div class="page-head"><div><p class="kicker">PROTECTED RESERVE</p><h1>保留区</h1><p>原始森林与远古陆地。这里没有采集、没有兑换，也没有星叶积分；只有观察、修复和一张张守护记录。</p></div>' +
    '<div class="garden-head-right"><span class="stat-pill sun">🛡️ 守护进度 ' + tasksDone + ' / 5</span><span class="stat-pill">📝 观察日志 ' + st.logs + ' 条</span><span class="stat-pill leaf">🌱 远古蕨种 ' + r.ancientSeeds + '</span><span class="stat-pill">🏅 ' + (r.lit ? '生态守护徽章' : '守护徽章未点亮') + '</span></div></div>' +
    '<div class="garden-layout reserve-layout"><section class="garden-scene">' +
      (r.lit ? litIslandMarkup() : '') +
      '<div class="reserve-world"><div class="reserve-world-head"><h2>原始森林 · 只观察，不打扰</h2><span>点击“记录观察”，不采集、不带走任何东西</span></div><div class="reserve-grid cols-4">' + obsCards + '</div></div>' +
      '<div class="reserve-world is-ancient"><div class="reserve-world-head"><h2>远古陆地 · 修复与记录</h2><span>修复遗迹获得远古蕨种，再种回远古蕨林</span></div><div class="reserve-grid cols-3">' + siteCards + '</div>' +
        '<div class="reserve-world-head reserve-subhead"><h3>远古蕨林</h3><span>🌱 远古蕨种 ×' + r.ancientSeeds + ' · 每修复 1 处遗迹获得 1 颗</span></div><div class="reserve-grid cols-3">' + fernCards + '</div></div>' +
    '</section>' +
    '<aside class="garden-aside"><section class="mission-card"><h3>生态守护清单</h3><p class="mission-sub">不问拥有多少，只看守护了多少。全部完成后点亮全岛。</p><div class="mission-list">' + tasks + '</div></section>' +
      '<section class="log-card"><h3>守护观察日志 <span>' + st.logs + ' 条</span></h3><p class="mission-sub">每条观察都会自动记下来，不会消失。</p><div class="log-list">' + logRows + '</div></section>' +
      '<section class="garden-bag"><h3>守护者手账</h3><div class="bag-line"><span class="bag-chip">🎓 学业试炼 · ' + trialNote + '</span><span class="bag-chip">🌱 远古蕨种 ×' + r.ancientSeeds + '</span></div><p>保留区不产出星叶积分。想再来一次学业试炼，随时可以在这里重新开始。</p><div class="aside-actions"><button class="btn btn-secondary btn-block" type="button" data-action="start-trial">🎓 再挑战学业试炼 · 12 题</button><button class="btn btn-secondary btn-block" type="button" data-action="go" data-view="map">🗺️ 回到地图</button></div></section>' +
      '<div class="star-banner">💡 这里的关键词是“守护”。修复化石、种远古蕨都不会消耗星叶；观察就是最好的收藏。</div></aside></div>';
}

/* ---------- atlas view ---------- */
function shortDate(ts){
  try{
    const d = new Date(ts);
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  }catch(e){ return '已收集'; }
}
function atlasCardMarkup(id){
  const it = ITEMS[id];
  const kind = it.type === 'cub' ? 'animals' : 'plants';
  const got = state.collection[kind].indexOf(id) >= 0;
  const meta = state.collection.meta && state.collection.meta[id];
  const zone = (meta && meta.zone) || itemZone(id);
  return '<article class="atlas-card' + (got ? '' : ' is-locked') + '"><div class="atlas-art" aria-hidden="true">' + (got ? it.emoji : '❔') + '</div>' +
    '<div class="atlas-copy"><div class="atlas-top"><b>' + it.short + '</b><span class="atlas-kind">' + (kind === 'animals' ? '动物' : '植物') + '</span></div>' +
    '<p>' + (got ? it.desc : '还没收集到。去' + ZONE_LABEL[itemZone(id)] + '照顾一位新朋友，或者去工坊看看。') + '</p>' +
    '<small>' + (got ? '首次收集：' + (meta && meta.firstAt ? shortDate(meta.firstAt) : '已收集') + ' · 来自 ' + ZONE_LABEL[zone] : '获取提示：工坊兑换 / 章节奖励') + '</small></div></article>';
}
function atlasView(){
  const tab = ui.atlasTab || 'all';
  const tabs = [['all','全部'],['plants','植物'],['animals','动物']];
  const totalPlant = SHOP_ORDER.filter(id => ITEMS[id].type === 'seed').length;
  const totalAnimal = SHOP_ORDER.filter(id => ITEMS[id].type === 'cub').length;
  const gotPlant = state.collection.plants.filter(id => ITEMS[id] && ITEMS[id].type === 'seed').length;
  const gotAnimal = state.collection.animals.filter(id => ITEMS[id] && ITEMS[id].type === 'cub').length;
  const sections = HABITAT_ZONES.map(zone => {
    const plantIds = SHOP_ORDER.filter(id => ITEMS[id].type === 'seed' && ITEMS[id].zone === zone);
    const animalIds = SHOP_ORDER.filter(id => ITEMS[id].type === 'cub' && ITEMS[id].zone === zone);
    const ids = tab === 'plants' ? plantIds : tab === 'animals' ? animalIds : plantIds.concat(animalIds);
    const gotHere = ids.filter(id => state.collection.plants.indexOf(id) >= 0 || state.collection.animals.indexOf(id) >= 0).length;
    const ico = { garden:'🌷', grassland:'🐑', forest:'🌲', ocean:'🐢' }[zone];
    const stars = state.zones[zone].stars || 0;
    return '<section class="atlas-zone"><div class="atlas-zone-head"><span class="emoji-tile">' + ico + '</span><div><h2>' + ZONE_LABEL[zone] + '</h2><small>' + gotHere + ' / ' + ids.length + ' 已收集</small></div><span class="atlas-zone-stars" aria-label="' + stars + ' 星">' + [0,1,2,3,4].map(i => '<i class="' + (i < stars ? 'on' : '') + '">★</i>').join('') + '</span></div><div class="atlas-grid">' + ids.map(atlasCardMarkup).join('') + '</div></section>';
  }).join('');
  return '<div class="page-head"><div><p class="kicker">ECOLOGY ATLAS</p><h1>图鉴</h1><p>每一次开花、每一只长大的小伙伴，都会被好好记在这里。未收集的条目只是还没遇见，没有时间限制。</p></div>' +
    '<div class="page-actions"><button class="btn btn-secondary btn-sm" type="button" data-action="go" data-view="home">🏡 回玩家之家</button><button class="btn btn-secondary btn-sm" type="button" data-action="go" data-view="workshop">🛠️ 去工坊</button></div></div>' +
    '<div class="atlas-summary"><div class="atlas-summary-box"><b>' + gotPlant + ' / ' + totalPlant + '</b><span>植物图鉴</span></div><div class="atlas-summary-box"><b>' + gotAnimal + ' / ' + totalAnimal + '</b><span>动物图鉴</span></div><div class="atlas-summary-box"><b>' + totalStars() + ' / 20</b><span>四区生态星</span></div><div class="atlas-tabs" role="group" aria-label="图鉴分类">' + tabs.map(([k,label]) => '<button class="shop-tab' + (tab === k ? ' is-active' : '') + '" type="button" data-action="atlas-tab" data-tab="' + k + '">' + label + '</button>').join('') + '</div></div>' +
    '<div class="atlas-sections">' + sections + '</div>';
}

/* ---------- lesson: question factory ---------- */
function wordHasPhrase(w){ return !!(w && w.phrase); }
function pickCollocationWord(words){
  let best = null, bestScore = -99;
  words.forEach(w => {
    if(!w.phrase) return;
    const parts = w.phrase.trim().split(/\s+/);
    let s = 0;
    if(parts.length === 2) s += 3; else if(parts.length === 3) s += 1; else s -= 3;
    if(parts[0].toLowerCase() === w.word.toLowerCase()) s += 2;
    if(/(with|in|on|to|for|at|of|by|from)$/i.test(parts[parts.length - 1])) s -= 2;
    if(/[，,；;]/.test(w.phraseZh)) s -= 2;
    if(w.phraseZh.length <= 10) s += 1;
    if(s > bestScore){ bestScore = s; best = w; }
  });
  return best;
}
function blankWord(sentence, word){
  return String(sentence).replace(new RegExp('\\b' + escRe(word) + '\\b', 'i'), '____');
}
function spellData(word){
  const chars = word.split('');
  const vowelIdx = chars.map((c,i) => ('aeiou'.indexOf(c) >= 0 && i > 0 && i < chars.length - 1) ? i : -1).filter(i => i >= 0);
  let blankIndex = Math.max(1, Math.floor(chars.length / 2));
  if(vowelIdx.length){
    blankIndex = vowelIdx.reduce((a,b) => Math.abs(b - chars.length/2) < Math.abs(a - chars.length/2) ? b : a);
    if(blankIndex >= chars.length - 1) blankIndex = vowelIdx[0];
  }
  if(blankIndex < 1) blankIndex = 1;
  if(blankIndex > chars.length - 2) blankIndex = Math.max(1, chars.length - 2);
  const correct = chars[blankIndex];
  const extras = shuffle(['a','e','i','o','u'].filter(c => c !== correct)).slice(0,3);
  const options = shuffle([correct].concat(extras)).map(c => ({ value:c.toUpperCase(), label:c.toUpperCase() }));
  return { mask: chars.map((c,i) => ({ char:c, blank:i === blankIndex })), answer:correct.toUpperCase(), options };
}
function buildQuestion(book, word, type, pool){
  const all = allWordsOfBook(book);
  let others = pool.filter(w => w.id !== word.id);
  if(others.length < 3){
    all.forEach(w => { if(w.id !== word.id && !others.some(o => o.id === w.id)) others.push(w); });
  }
  if(type === 'translate'){
    const options = shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.exampleEn, label:w.exampleEn }));
    return { wordId:word.id, type:'translate', options, answer:word.exampleEn, sentenceZh:word.exampleZh };
  }
  if(type === 'collocation'){
    const withPhrase = others.filter(w => w.phrase);
    if(!word.phrase || withPhrase.length < 3) type = 'cloze';
    else {
      const options = shuffle([word].concat(shuffle(withPhrase).slice(0,3))).map(w => ({ value:w.phrase, label:w.phrase }));
      return { wordId:word.id, type:'collocation', options, answer:word.phrase, phraseZh:word.phraseZh };
    }
  }
  if(type === 'cloze'){
    return { wordId:word.id, type:'cloze', options:shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.word, label:w.word })), answer:word.word, sentence:blankWord(word.exampleEn, word.word), hint:word.exampleZh };
  }
  if(type === 'spell'){
    const sp = spellData(word.word);
    return { wordId:word.id, type:'spell', options:sp.options, answer:sp.answer, mask:sp.mask };
  }
  if(type === 'meaning' || type === 'en2zh'){
    return { wordId:word.id, type:'meaning', options:shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.cn, label:w.cn })), answer:word.cn };
  }
  if(type === 'listen'){
    if(!ttsAvailable()) type = 'meaning';
    else return { wordId:word.id, type:'listen', options:shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.word, label:w.word })), answer:word.word };
  }
  if(type === 'meaning'){
    return { wordId:word.id, type:'meaning', options:shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.cn, label:w.cn })), answer:word.cn };
  }
  if(book.level === 'L1' && type === 'zh2en'){
    return { wordId:word.id, type:'zh2en', options:shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.word, label:w.word })), answer:word.word };
  }
  return { wordId:word.id, type:'meaning', options:shuffle([word].concat(shuffle(others).slice(0,3))).map(w => ({ value:w.cn, label:w.cn })), answer:word.cn };
}
function buildQuestionsForLesson(book, lesson){
  const canTts = ttsAvailable();
  if(book.level === 'L1'){
    const types = ['zh2en', canTts ? 'listen' : 'en2zh', 'spell', 'en2zh', 'zh2en', canTts ? 'listen' : 'en2zh'];
    return lesson.words.map((w, i) => buildQuestion(book, w, types[i % types.length], lesson.words));
  }
  const colWord = pickCollocationWord(lesson.words);
  const base = ['meaning', 'cloze', 'collocation', 'listen', 'spell', 'translate'];
  return lesson.words.map((w, i) => {
    let type = base[i];
    if(colWord && w.id === colWord.id) type = 'collocation';
    else if(type === 'collocation') type = 'meaning';
    if(type === 'collocation' && !wordHasPhrase(w)) type = 'cloze';
    if(type === 'listen' && !canTts) type = 'meaning';
    return buildQuestion(book, w, type, lesson.words);
  });
}
function buildReviewQuestions(book, words){
  const canTts = ttsAvailable();
  const pool = words.concat(allWordsOfBook(book));
  return words.map((w, i) => {
    let type;
    if(book.level === 'L1') type = ['zh2en','en2zh','spell', canTts ? 'listen' : 'zh2en','zh2en','en2zh'][i % 6];
    else {
      type = ['meaning','cloze','collocation', canTts ? 'listen' : 'spell','spell','translate'][i % 6];
      if(type === 'collocation' && !wordHasPhrase(w)) type = 'cloze';
    }
    return buildQuestion(book, w, type, pool);
  });
}

function trialWordPool(){
  const pool = [], seen = new Set();
  BOOKS.forEach(book => {
    const bp = state.books[book.id];
    if(!bp) return;
    book.chapters.forEach(chapter => chapter.lessons.forEach(lesson => {
      if(!bp.clearedLessons.includes(lesson.id)) return;
      lesson.words.forEach(w => {
        const key = book.id + ':' + w.id;
        if(seen.has(key)) return;
        seen.add(key); pool.push({ book, word:w });
      });
    }));
  });
  return pool;
}
function buildTrialQuestions(){
  const canTts = ttsAvailable();
  const pool = trialWordPool();
  if(pool.length < TRIAL_TOTAL){
    BOOKS.forEach(book => allWordsOfBook(book).forEach(w => {
      if(pool.length >= TRIAL_TOTAL) return;
      if(pool.some(p => p.book.id === book.id && p.word.id === w.id)) return;
      pool.push({ book, word:w });
    }));
  }
  const l1Types = ['zh2en', canTts ? 'listen' : 'en2zh', 'spell', 'en2zh', 'zh2en', canTts ? 'listen' : 'en2zh'];
  const advTypes = ['meaning', 'cloze', 'collocation', canTts ? 'listen' : 'spell', 'spell', 'translate'];
  const picked = shuffle(pool).slice(0, TRIAL_TOTAL);
  return shuffle(picked.map((entry, i) => {
    const book = entry.book, word = entry.word;
    let type = (book.level === 'L1' ? l1Types : advTypes)[i % 6];
    if(type === 'collocation' && !wordHasPhrase(word)) type = 'cloze';
    const q = buildQuestion(book, word, type, allWordsOfBook(book));
    q.bookId = book.id;
    return q;
  }));
}

/* ---------- lesson: logic ---------- */
function createSession(opts){
  const book = BOOK_MAP[opts.bookId];
  let session;
  if(opts.mode === 'review'){
    const due = reviewWordsForBook(book.id).slice(0,6);
    if(!due.length) return;
    session = {
      mode:'review', bookId:book.id, chapterId:null, lessonId:null, title:'错词复习',
      wordIds: due.map(w => w.id), questions: buildReviewQuestions(book, due),
      index:0, answers:[], step:'quiz', paused:false, startedAt:Date.now(), earnedPoints:0, summary:null, returnView: 'school'
    };
  }else{
    const meta = LESSON_INDEX[opts.lessonId];
    if(!meta) return;
    const chapter = meta.chapter, lesson = meta.lesson;
    if(state.activeBookId !== meta.book.id) state.activeBookId = meta.book.id;
    session = {
      mode:'lesson', bookId:meta.book.id, chapterId:chapter.id, lessonId:lesson.id, title:lesson.title,
      wordIds: lesson.words.map(w => w.id), questions: buildQuestionsForLesson(meta.book, lesson),
      index:0, answers:[], step:'intro', paused:false, startedAt:Date.now(), earnedPoints:0, summary:null, returnView: ui.view === 'lesson' ? 'school' : ui.view
    };
  }
  state.session = session;
  ui.view = 'lesson'; ui.modal = null; ui.lastSpokenKey = null; ui.autoSpeakPending = null;
  saveState(true); render(); window.scrollTo(0,0);
}
function resumeSession(){
  if(!state.session){ ui.view = 'school'; render(); return; }
  state.session.paused = false;
  ui.view = 'lesson'; ui.modal = null;
  saveState(true); render(); window.scrollTo(0,0);
}
function startLesson(lessonId){
  const meta = LESSON_INDEX[lessonId];
  if(!meta) return;
  const s = activeSession();
  if(s){
    if(s.mode === 'lesson' && s.lessonId === lessonId){ resumeSession(); return; }
    ui.modal = { type:'conflict', pending:{ kind:'lesson', lessonId } };
    render(); return;
  }
  createSession({ bookId:meta.book.id, lessonId, mode:'lesson' });
}
function startNextLesson(){
  const s = state.session;
  if(s){ resumeSession(); return; }
  const next = findNextLesson(state.activeBookId);
  if(next) startLesson(next.lesson.id);
  else {
    const book = BOOK_MAP[state.activeBookId];
    startLesson(book.chapters[0].lessons[0].id);
  }
}
function startReview(){
  const due = reviewWordsForBook(state.activeBookId);
  if(!due.length){ toast('当前词书还没有错词，继续保持！','info'); return; }
  const s = activeSession();
  if(s){ ui.modal = { type:'conflict', pending:{ kind:'review' } }; render(); return; }
  createSession({ bookId:state.activeBookId, mode:'review' });
}
function startTrial(){
  if(!reserveBaseReady()){ toast('先把四个生态分区提升到 4 星，并完成任意 3 个章节，再来挑战学业试炼。','info'); return; }
  const s = activeSession();
  if(s){ ui.modal = { type:'conflict', pending:{ kind:'trial' } }; render(); return; }
  const questions = buildTrialQuestions();
  if(questions.length < TRIAL_TOTAL){ toast('试炼题目还不够，先多完成几个章节吧。','info'); return; }
  state.session = {
    mode:'trial', bookId:state.activeBookId, chapterId:null, lessonId:null, title:'学业试炼',
    wordIds:questions.map(q => q.wordId), questions, index:0, answers:[], step:'quiz',
    paused:false, startedAt:Date.now(), earnedPoints:0, summary:null, returnView:'reserve'
  };
  ui.view = 'lesson'; ui.modal = null; ui.lastSpokenKey = null; ui.autoSpeakPending = null;
  saveState(true); render(); window.scrollTo(0,0);
}
function runPending(pending){
  ui.modal = null;
  if(!pending) return;
  state.session = null;
  ui.lastSpokenKey = null; ui.autoSpeakPending = null;
  if(pending.kind === 'lesson') startLesson(pending.lessonId);
  else if(pending.kind === 'review') createSession({ bookId:state.activeBookId, mode:'review' });
  else if(pending.kind === 'trial') startTrial();
  else if(pending.kind === 'switchBook') setActiveBook(pending.bookId, true);
}
function leaveLesson(){
  const s = state.session;
  if(!s){ ui.view = 'school'; render(); return; }
  if(s.step === 'result'){ exitResult(s.mode === 'trial' ? 'reserve' : 'school'); return; }
  s.paused = true;
  ui.view = s.mode === 'trial' ? 'reserve' : 'school'; ui.modal = null;
  saveState(true); render(); window.scrollTo(0,0);
  toast('进度已保存，随时可以回来继续。','success');
}
function introStart(){
  const s = state.session;
  if(!s || s.step !== 'intro') return;
  s.step = 'quiz'; s.index = 0; s.answers = []; s.paused = false;
  ui.lastSpokenKey = null; ui.autoSpeakPending = null; ui.focusAfter = '.option-btn';
  saveState(true); render(); window.scrollTo(0,0);
}
function registerDailyWord(bookId, wordId){
  normalizeDay();
  const key = bookId + ':' + wordId;
  if(state.daily.words.indexOf(key) < 0) state.daily.words.push(key);
  if(state.daily.words.length >= state.daily.goal && !state.daily.goalAwarded){
    state.daily.goalAwarded = true;
    const yesterday = prevDayStr(1);
    state.streak.count = state.streak.lastGoalDate === yesterday ? (state.streak.count || 0) + 1 : 1;
    state.streak.lastGoalDate = todayStr();
    addPoints(15);
    if(state.session) state.session.goalAwarded = true;
    setTimeout(() => toast('今日目标达成！连续学习 ' + state.streak.count + ' 天 🔥','success'), 500);
  }
}
function chooseOption(value){
  const s = state.session;
  if(!s || s.step !== 'quiz' || s.answers[s.index]) return;
  const q = s.questions[s.index];
  if(!q) return;
  const choice = q.options.find(o => String(o.value) === String(value));
  if(!choice) return;
  const correct = String(choice.value) === String(q.answer);
  const qBook = q.bookId || s.bookId;
  const word = getWord(qBook, q.wordId);
  const rec = getWordRec(qBook, q.wordId);
  const isTrial = s.mode === 'trial';
  if(correct){
    rec.status = 'mastered'; rec.correct = (rec.correct || 0) + 1; rec.lastSeen = Date.now();
    if(!isTrial) addPoints(2);
    s.answers.push({ wordId:q.wordId, correct:true, chosen:choice.value });
    playSfx('correct');
    setTimeout(() => { if(state.settings.sound) speak(word.word, false); }, 230);
  }else{
    rec.status = 'review'; rec.wrong = (rec.wrong || 0) + 1; rec.lastSeen = Date.now();
    s.answers.push({ wordId:q.wordId, correct:false, chosen:choice.value });
    playSfx('wrong');
    setTimeout(() => { if(state.settings.sound) speak(word.word, false); }, 250);
  }
  if(!isTrial) registerDailyWord(qBook, q.wordId);
  s.paused = false; ui.autoSpeakPending = null; ui.focusAfter = '.feedback .btn';
  saveState(); render();
}
function nextQuestion(){
  const s = state.session;
  if(!s || s.step !== 'quiz' || !s.answers[s.index]) return;
  if(s.index + 1 < s.questions.length){
    s.index += 1; s.paused = false; ui.lastSpokenKey = null; ui.focusAfter = '.option-btn';
    saveState(true); render(); window.scrollTo(0,0);
  }else{
    finishSession();
  }
}
function finishSession(){
  const s = state.session;
  if(!s) return;
  const beforeUnlocked = new Set(HABITAT_ZONES.concat(['home','reserve']).filter(z => zoneUnlocked(z)));
  const summary = { correct: s.answers.filter(a => a.correct).length, total: s.answers.length, newBadge:false, unlockedGarden:false, unlockedReserve:false, newZones:[], chapterReward:null, lessonBonus:0, chapterBonus:0, drops:[], trial:null };
  if(s.mode === 'lesson'){
    summary.lessonBonus = addPoints(12);
    const bp = state.books[s.bookId];
    if(!bp.clearedLessons.includes(s.lessonId)){
      bp.clearedLessons.push(s.lessonId);
      if(!state.badges.lessonFirstClears.includes(s.lessonId)) state.badges.lessonFirstClears.push(s.lessonId);
      state.badges.total = state.badges.lessonFirstClears.length;
      summary.newBadge = true;
      if(state.badges.total >= 1 && !state.zones.garden.unlocked){
        state.zones.garden.unlocked = true;
        summary.unlockedGarden = true;
      }
      const meta = LESSON_INDEX[s.lessonId];
      const chapter = meta.chapter;
      if(!bp.chapters[chapter.id]) bp.chapters[chapter.id] = { rewardClaimed:false };
      const chapterRec = bp.chapters[chapter.id];
      const allDone = chapter.lessons.every(l => bp.clearedLessons.includes(l.id));
      if(allDone && !chapterRec.rewardClaimed){
        chapterRec.rewardClaimed = true;
        summary.chapterBonus = addPoints(chapter.reward.points || 20);
        Object.entries(chapter.reward.items || {}).forEach(([id, qty]) => {
          addItem(id, qty);
          summary.drops.push({ id, qty });
        });
        summary.chapterReward = { title: chapter.title, points: chapter.reward.points || 20 };
      }
    }
  }else if(s.mode === 'trial'){
    const correct = s.answers.filter(a => a.correct).length;
    const total = s.answers.length || TRIAL_TOTAL;
    const pct = total ? correct / total : 0;
    const passed = pct >= TRIAL_PASS - 1e-9;
    const rz = state.zones.reserve;
    rz.trial.attempts = (rz.trial.attempts || 0) + 1;
    if(correct > (rz.trial.bestCorrect || 0)) rz.trial.bestCorrect = correct;
    if(passed){ rz.trial.passed = true; if(!rz.trial.passedAt) rz.trial.passedAt = Date.now(); }
    summary.trial = { passed, correct, total, pct };
    updateReserveMissions(true);
  }
  const afterUnlocked = HABITAT_ZONES.concat(['home','reserve']).filter(z => zoneUnlocked(z));
  summary.newZones = afterUnlocked.filter(z => !beforeUnlocked.has(z));
  summary.unlockedGarden = summary.newZones.indexOf('garden') >= 0;
  summary.unlockedReserve = summary.newZones.indexOf('reserve') >= 0;
  summary.earnedPoints = s.earnedPoints || 0;
  s.summary = summary; s.step = 'result'; s.paused = false; s.finishedAt = Date.now();
  ui.focusAfter = '.result-actions .btn-primary';
  saveState(); render(); window.scrollTo(0,0);
}
function exitResult(view){
  state.session = null;
  ui.lastSpokenKey = null; ui.autoSpeakPending = null;
  if(['garden','grassland','forest','ocean','reserve'].includes(view) && !zoneUnlocked(view)) view = 'map';
  updateGardenMissions(true);
  ['grassland','forest','ocean'].forEach(z => updateHabitatMissions(z, true));
  updateReserveMissions(true);
  ui.view = view;
  if(view === 'map') ui.selectedZone = gardenUnlocked() ? 'garden' : 'school';
  saveState(true); render(); window.scrollTo(0,0);
}

/* ---------- lesson views ---------- */
function lessonTop(s){
  let title, percent, count, leave;
  if(s.step === 'intro'){
    title = s.title + ' · 认识新词'; percent = 8; count = '准备';
    leave = '<button class="lesson-leave" type="button" data-action="lesson-leave">' + icon('arrowLeft',14) + ' 先离开</button>';
  }else if(s.step === 'quiz'){
    const total = s.questions.length;
    title = (s.mode === 'trial' ? '学业试炼 · 混合复习' : (s.mode === 'review' ? '错词复习' : s.title) + ' · 单词闯关');
    percent = Math.round(s.index / total * 100);
    count = (s.index + 1) + ' / ' + total;
    leave = '<button class="lesson-leave" type="button" data-action="lesson-leave">' + icon('arrowLeft',14) + ' 先离开</button>';
  }else{
    title = s.mode === 'trial' ? '学业试炼成果' : '闯关成果'; percent = 100; count = '完成';
    leave = s.mode === 'trial'
      ? '<button class="lesson-leave" type="button" data-action="result-reserve">' + icon('arrowLeft',14) + ' 回保留区</button>'
      : '<button class="lesson-leave" type="button" data-action="result-map">' + icon('arrowLeft',14) + ' 回到地图</button>';
  }
  return '<div class="lesson-top">' + leave + '<span class="lesson-title">' + esc(title) + '</span><div class="lesson-progress" role="progressbar" aria-label="闯关进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '"><i style="width:' + percent + '%"></i></div><span class="lesson-count">' + count + '</span></div>';
}
function introView(s){
  const book = BOOK_MAP[s.bookId];
  const meta = s.lessonId ? LESSON_INDEX[s.lessonId] : null;
  const lesson = meta ? meta.lesson : null;
  const words = s.wordIds.map(id => getWord(s.bookId, id));
  if(book.level === 'L1'){
    const tints = ['#FFF6E8','#EEF8F1','#F3F0FF','#EAF7FB','#FFF1EE','#FFF8DF'];
    const cards = words.map((w, i) => '<div class="intro-card" style="--card-tint:' + tints[i % tints.length] + '">' +
      '<div class="intro-emoji" aria-hidden="true">' + w.emoji + '</div><div class="intro-word">' + w.word + '</div><div class="intro-ipa">' + w.ipa + '</div><div class="intro-cn">' + w.cn.replace(/^n\.\s*/, '') + '</div>' +
      '<button class="intro-speak" type="button" data-action="speak" data-word="' + w.word + '" aria-label="听 ' + w.word + ' 的发音">' + icon('speaker',16) + '</button></div>').join('');
    return '<div class="intro-heading"><div><p class="kicker">MEET THE WORDS</p><h1>先和 6 个新单词打个招呼</h1><p>' + esc(lesson ? lesson.title : '') + ' · 点小喇叭听发音，跟着读一读，再去闯关。</p></div><div class="intro-mascot" aria-hidden="true">' + mascotSVG('happy') + '</div></div>' +
      '<div class="intro-grid">' + cards + '</div>' +
      '<div class="intro-footer"><span class="intro-hint">💡 答对 +2 星叶，完成小关再 +12 星叶。</span><button class="btn btn-primary" type="button" data-action="intro-start">我记住了，开始挑战 ' + icon('arrowRight',17) + '</button></div>';
  }
  const cards = words.map(w => '<div class="intro-card is-advanced" style="--card-tint:#FFF9EE">' +
    '<div class="adv-top"><b>' + w.word + '</b><span class="ipa">' + w.ipa + '</span></div>' +
    '<div class="adv-cn">' + w.cn + '</div>' +
    '<p class="adv-ex"><en>' + w.exampleEn + '</en>' + w.exampleZh + '</p>' +
    '<button class="intro-speak" type="button" data-action="speak" data-word="' + w.word + '" aria-label="听 ' + w.word + ' 的发音">' + icon('speaker',15) + '</button></div>').join('');
  return '<div class="intro-heading"><div><p class="kicker">MEET THE WORDS</p><h1>先认一认这 6 个词</h1><p>' + esc(lesson ? lesson.title : '') + ' · 看单词、音标和例句，再开始闯关。</p></div><div class="intro-mascot" aria-hidden="true">' + mascotSVG('happy') + '</div></div>' +
    '<div class="intro-grid is-advanced">' + cards + '</div>' +
    '<div class="intro-footer"><span class="intro-hint">💡 进阶词书会考语境与搭配，先读懂例句会更轻松。</span><button class="btn btn-primary" type="button" data-action="intro-start">我准备好了，开始挑战 ' + icon('arrowRight',17) + '</button></div>';
}
function typeMeta(type){
  const map = {
    zh2en:{ label:'看图选词', cls:'', instruction:'选出对应的英文单词' },
    en2zh:{ label:'词义小侦探', cls:'tag-meaning', instruction:'这个单词是什么意思？' },
    meaning:{ label:'词义小侦探', cls:'tag-meaning', instruction:'选出这个单词的正确含义' },
    listen:{ label:'听力小耳朵', cls:'tag-listen', instruction:'听一听，选出你听到的单词' },
    spell:{ label:'拼写修补匠', cls:'tag-spell', instruction:'补全单词，选出缺少的字母' },
    cloze:{ label:'语境小侦探', cls:'tag-cloze', instruction:'选出最适合填入空格的单词' },
    translate:{ label:'句子小侦探', cls:'tag-cloze', instruction:'哪句英文表达了这句话的意思？' },
    collocation:{ label:'搭配小达人', cls:'tag-collocation', instruction:'选出正确的英文搭配' }
  };
  return map[type] || map.meaning;
}
function promptMarkup(q, w){
  if(q.type === 'zh2en'){
    return '<div class="prompt-row"><div class="prompt-emoji" aria-hidden="true">' + w.emoji + '</div><div class="prompt-cn">' + w.cn.replace(/^n\.\s*/, '') + '</div></div>';
  }
  if(q.type === 'meaning' || q.type === 'en2zh'){
    return '<div class="prompt-row"><div class="prompt-words"><div class="prompt-word">' + w.word + '</div><div class="prompt-ipa">' + w.ipa + '</div></div><button class="speak-btn" type="button" data-action="speak" data-word="' + w.word + '" aria-label="听 ' + w.word + ' 的发音">' + icon('speaker',18) + '</button></div>';
  }
  if(q.type === 'listen'){
    return '<div class="prompt-row"><button class="listen-btn" type="button" data-action="speak" data-word="' + w.word + '" aria-label="播放单词发音">' + icon('speaker',36) + '</button><div class="listen-hint"><strong>点这里再听一次</strong><span>可以多听几遍哦</span></div></div>';
  }
  if(q.type === 'spell'){
    const tiles = q.mask.map(m => '<span class="spell-tile' + (m.blank ? ' is-blank' : '') + '">' + (m.blank ? '' : esc(m.char)) + '</span>').join('');
    return '<div class="prompt-row">' + (w.emoji ? '<div class="prompt-emoji prompt-emoji-sm" aria-hidden="true">' + w.emoji + '</div>' : '') + '<div class="spell-stack"><div class="prompt-cn-sm">' + w.cn + '</div><div class="spell-tiles" aria-label="单词拼写提示">' + tiles + '</div></div></div>';
  }
  if(q.type === 'cloze'){
    const sentence = esc(q.sentence).replace('____', '<span class="cloze-blank" aria-label="空格"></span>');
    return '<div class="prompt-row"><div class="cloze-box"><div class="cloze-sentence">' + sentence + '</div><p class="cloze-hint">' + esc(q.hint) + '</p></div></div>';
  }
  if(q.type === 'translate'){
    return '<div class="prompt-row"><div class="cloze-box"><div class="cloze-sentence">' + esc(q.sentenceZh) + '</div><p class="cloze-hint">从四个英文句子中选出意思一致的那一句</p></div></div>';
  }
  if(q.type === 'collocation'){
    return '<div class="prompt-row"><div class="colloc-box"><span class="colloc-word">🎯 目标词：' + w.word + '</span><div class="colloc-cn">' + esc(q.phraseZh) + '</div><p class="colloc-hint">哪个英文搭配表达了这个意思？</p></div></div>';
  }
  return '';
}
function feedbackMarkup(q, given, w, isLast){
  const right = !!given.correct;
  return '<div class="feedback' + (right ? '' : ' is-wrong') + '" role="status" aria-live="polite">' +
    '<div class="feedback-icon" aria-hidden="true">' + (right ? '✓' : '↺') + '</div>' +
    '<div class="feedback-copy"><div class="feedback-title">' + (right ? '答对啦！这节课更稳了' : '没关系，再记一次就好') + '</div>' +
      '<div class="feedback-wordline"><button class="speak-btn" type="button" data-action="speak" data-word="' + w.word + '" aria-label="听 ' + w.word + ' 的发音">' + icon('speaker',14) + '</button><b>' + w.word + '</b><span>' + w.ipa + '</span><span>· ' + w.cn + '</span></div>' +
      '<p class="feedback-example">' + esc(w.exampleEn) + ' <span>' + esc(w.exampleZh) + '</span></p></div>' +
    '<button class="btn btn-primary" type="button" data-action="quiz-next">' + (isLast ? '查看成果' : '下一题') + ' ' + icon('arrowRight',16) + '</button></div>';
}
function quizView(s){
  const q = s.questions[s.index];
  if(!q) return '';
  const w = getWord(q.bookId || s.bookId, q.wordId);
  const given = s.answers[s.index] || null;
  const meta = typeMeta(q.type);
  const isLast = s.index >= s.questions.length - 1;
  const options = q.options.map((opt, i) => {
    let cls = 'option-btn';
    if(q.type === 'spell') cls += ' is-letter';
    if(q.type === 'collocation') cls += ' is-phrase';
    if(opt.label.length > 10) cls += ' is-long';
    if(q.type === 'translate') cls += ' is-sentence';
    let mark = '';
    if(given){
      if(String(opt.value) === String(q.answer)){ cls += ' is-correct'; mark = '✓'; }
      else if(String(opt.value) === String(given.chosen)){ cls += ' is-wrong'; mark = '×'; }
      else cls += ' is-dim';
    }
    return '<button class="' + cls + '" type="button" data-action="quiz-option" data-value="' + esc(opt.value) + '"' + (given ? ' disabled' : '') + '><kbd>' + (i + 1) + '</kbd><span>' + esc(opt.label) + '</span>' + (mark ? '<span class="opt-mark" aria-hidden="true">' + mark + '</span>' : '') + '</button>';
  }).join('');
  return '<div class="quiz-head"><span class="quiz-tag ' + meta.cls + '">' + meta.label + '</span><h2 class="quiz-question">' + meta.instruction + '</h2>' + promptMarkup(q, w) + '</div>' +
    '<div class="options' + (q.type === 'translate' ? ' is-sentences' : '') + '" role="group" aria-label="答案选项">' + options + '</div>' + (given ? feedbackMarkup(q, given, w, isLast) : '');
}
function resultPrimaryAction(newZones){
  const labels = { garden:'去花园种第一朵花', grassland:'去草地区看看', forest:'去森林区看看', ocean:'去海洋区看看', reserve:'进入保留区' };
  const zone = ['garden','grassland','forest','ocean','reserve'].find(z => newZones.indexOf(z) >= 0);
  if(zone) return '<button class="btn btn-primary" type="button" data-action="result-zone" data-zone="' + zone + '">' + labels[zone] + ' ' + icon('arrowRight',16) + '</button>';
  return '<button class="btn btn-primary" type="button" data-action="result-map">回到地图 ' + icon('arrowRight',16) + '</button>';
}
function trialResultView(s){
  const t = (s.summary && s.summary.trial) || { passed:false, correct:0, total:s.answers.length || TRIAL_TOTAL, pct:0 };
  const pct = Math.round(t.pct * 100);
  const passed = !!t.passed;
  const unlocked = !!(s.summary && s.summary.unlockedReserve);
  const rz = state.zones.reserve;
  const missed = s.answers.map((a, i) => a.correct ? null : getWord((s.questions[i] && s.questions[i].bookId) || s.bookId, a.wordId)).filter(Boolean);
  return '<div class="result-card is-trial' + (passed ? '' : ' is-fail') + '"><div class="result-mascot" aria-hidden="true">' + mascotSVG(passed ? 'cheer' : 'calm') + '</div>' +
    '<span class="result-eyebrow">ACADEMIC TRIAL</span>' +
    '<h1>' + (passed ? '学业试炼通过！' : '再准备一下就稳了') + '</h1>' +
    '<p class="result-sub">' + (passed ? '你把学过的单词都串起来了。保留区的木桥已经为你打开。' : '正确率需要达到 80%（12 题答对 10 题）。错词已经放进复习，准备好可以再挑战。') + '</p>' +
    '<div class="result-stats"><div class="stat-box"><strong>' + t.correct + ' / ' + t.total + '</strong><span>答对题目</span></div><div class="stat-box"><strong>' + pct + '%</strong><span>正确率</span></div><div class="stat-box"><strong>80%</strong><span>通过线</span></div><div class="stat-box"><strong>' + rz.trial.attempts + ' 次</strong><span>已尝试</span></div></div>' +
    (passed ? '<div class="result-note">' + (unlocked ? '🦕 保留区已开放 · ' : '') + '🏅 每次试炼都是复习，不产出星叶积分</div>' : '<div class="result-note">最佳成绩：' + rz.trial.bestCorrect + ' / ' + TRIAL_TOTAL + ' · 不限重试次数</div>') +
    (missed.length ? '<div class="result-drops"><span class="chip coral">再认识一下</span>' + missed.map(w => '<span class="chip">' + w.word + '</span>').join('') + '</div>' : '') +
    '<div class="result-actions">' +
      (passed ? '<button class="btn btn-primary" type="button" data-action="result-zone" data-zone="reserve">进入保留区 ' + icon('arrowRight',16) + '</button>' : '<button class="btn btn-primary" type="button" data-action="start-trial">再挑战一次 ' + icon('arrowRight',16) + '</button>') +
      '<button class="btn btn-secondary" type="button" data-action="result-reserve">回保留区</button>' +
      '<button class="btn btn-secondary" type="button" data-action="result-shop">🛠️ 去工坊</button>' +
    '</div></div>';
}
function resultView(s){
  if(s.mode === 'trial') return trialResultView(s);
  const sum = s.summary || { correct:0, total:s.answers.length, earnedPoints:0, newBadge:false, chapterReward:null, unlockedGarden:false, newZones:[], drops:[], lessonBonus:0, chapterBonus:0 };
  const newZones = Array.isArray(sum.newZones) ? sum.newZones : (sum.unlockedGarden ? ['garden','home'] : []);
  const pct = sum.total ? Math.round(sum.correct / sum.total * 100) : 0;
  const title = pct === 100 ? '满分开花！' : pct >= 60 ? '闯关成功！' : '坚持完成啦！';
  const sub = pct === 100 ? '每个单词都答对了，魔法学校今天特别热闹。' : pct >= 60 ? '大部分单词都记住啦，错过的词已经放进错词复习。' : '每一次尝试都算数。错过的词已经放进错词复习，下次一定更稳。';
  const missed = s.answers.map((a, i) => a.correct ? null : getWord((s.questions[i] && s.questions[i].bookId) || s.bookId, a.wordId)).filter(Boolean);
  const daily = state.daily.words.length, goal = state.daily.goal || DAILY_GOAL;
  const pctGoal = Math.min(100, Math.round(daily / goal * 100));
  const drops = (sum.drops || []).map(d => ITEMS[d.id] ? '<span class="chip green">' + ITEMS[d.id].emoji + ' ' + ITEMS[d.id].short + ' ×' + d.qty + '</span>' : '').join('');
  const notes = [];
  if(sum.newBadge) notes.push('🎖️ 获得 1 枚学识徽章');
  if(newZones.indexOf('garden') >= 0) notes.push('🏡 玩家之家与花园区已开放');
  const zoneNews = newZones.filter(z => z === 'grassland' || z === 'forest' || z === 'ocean').map(z => '🎉 ' + ZONE_LABEL[z] + '已开放');
  zoneNews.forEach(n => notes.push(n));
  if(sum.chapterReward) notes.push('📦 章节首通：' + esc(sum.chapterReward.title) + ' +' + sum.chapterBonus + ' 星叶');
  if(s.capped) notes.push('今日积分已达 ' + DAILY_CAP + ' 上限，学习仍照常记录');
  return '<div class="result-card"><div class="result-mascot" aria-hidden="true">' + mascotSVG('cheer') + '</div>' +
    '<span class="result-eyebrow">' + (s.mode === 'review' ? 'REVIEW COMPLETE' : 'STAGE COMPLETE') + '</span>' +
    '<h1>' + title + '</h1><p class="result-sub">' + sub + '</p>' +
    '<div class="result-stats"><div class="stat-box"><strong>' + sum.correct + ' / ' + sum.total + '</strong><span>答对题目</span></div><div class="stat-box"><strong>+' + sum.earnedPoints + '</strong><span>获得星叶</span></div><div class="stat-box"><strong>' + (sum.newBadge ? '1 枚' : '—') + '</strong><span>新徽章</span></div><div class="stat-box"><strong>' + daily + ' / ' + goal + '</strong><span>今日单词</span></div></div>' +
    (drops ? '<div class="result-drops"><span class="chip yellow">章节首通掉落</span>' + drops + '</div>' : '') +
    (notes.length ? '<div class="result-note">' + notes.join(' · ') + '</div>' : '') +
    (missed.length ? '<div class="result-drops"><span class="chip coral">再认识一下</span>' + missed.map(w => '<span class="chip">' + w.word + '</span>').join('') + '</div>' : '') +
    '<div class="result-goal"><div class="result-goal-top"><span>今日单词 ' + daily + ' / ' + goal + (state.daily.goalAwarded ? ' · 目标达成！' : '') + '</span>' + (state.streak.count > 0 ? '<span class="streak">🔥 连续学习 ' + state.streak.count + ' 天</span>' : '') + '</div><div class="bar"><i style="width:' + pctGoal + '%"></i></div></div>' +
    '<div class="result-actions">' + resultPrimaryAction(newZones) +
      '<button class="btn btn-secondary" type="button" data-action="result-shop">🛠️ 去工坊</button>' + (newZones.length ? '<button class="btn btn-secondary" type="button" data-action="result-map">回到地图</button>' : '') + '</div></div>';
}
function lessonView(){
  const s = state.session;
  if(!s) return '';
  let inner;
  if(s.step === 'intro') inner = introView(s);
  else if(s.step === 'quiz') inner = quizView(s);
  else inner = resultView(s);
  return '<div class="lesson-wrap">' + lessonTop(s) + '<section class="lesson-card">' + inner + '</section></div>';
}

/* ---------- modals ---------- */
function modalView(){
  if(!ui.modal) return '';
  const m = ui.modal;
  const close = '<button class="modal-close" type="button" data-action="close-modal" aria-label="关闭弹窗">' + icon('close',17) + '</button>';
  let body = '';
  if(m.type === 'settings'){
    body = '<h2 id="modalTitle">小岛设置</h2>' +
      '<div class="setting-row"><div><strong>音效与自动发音</strong><span>开启后，听力题会自动朗读，答题有提示音；手动点小喇叭始终可以发音。</span></div><button class="switch" id="soundSwitch" type="button" role="switch" aria-checked="' + (state.settings.sound ? 'true' : 'false') + '" aria-label="音效与自动发音" data-action="toggle-sound"></button></div>' +
      '<div class="setting-row"><div><strong>休息提醒</strong><span>连续学习 20 分钟后，小岛会提醒你休息一下；不打断正在作答的题。</span></div><button class="switch" type="button" role="switch" aria-checked="' + (state.settings.restReminder ? 'true' : 'false') + '" aria-label="休息提醒" data-action="toggle-rest"></button></div>' +
      '<div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="open-parent">给家长的一页</button><button class="btn btn-secondary" type="button" data-action="open-reset">重置全部进度</button><button class="btn btn-primary" type="button" data-action="close-modal">完成</button></div>' +
      '<p class="zone-foot" style="margin-top:12px">' + (storageOk ? '进度实时保存在这台设备的浏览器里，不上传任何数据。' : '当前环境不开放本地存储；把 HTML 文件直接打开即可长期保存。') + '</p>';
  }else if(m.type === 'parent'){
    body = '<h2 id="modalTitle">给家长的一页</h2><p>芽芽岛把学习、积分与养成连接起来，同时守住几条边界：</p><ul class="parent-list"><li><b>积分只来自学习</b>：答对 +2 星叶、完成小关 +12、章节首通 +20、每日 10 词目标 +15；花园不产出可兑换积分。</li><li><b>每日学习积分上限 160</b>：达到上限后仍可学习并记录进度，但不再增加积分。</li><li><b>无付费、无广告、无社交</b>：不能充值、不能交易、没有排行榜和陌生聊天。</li><li><b>低压力养成</b>：植物与动物不会枯萎、不会死亡、不会饥饿逃跑；成长只靠照顾推进。</li><li><b>词库来源透明</b>：藏书馆每本词书都展示来源与许可；体验词书为抽样内容，不代表完整考纲。</li><li><b>休息提醒</b>：连续学习 20 分钟后提醒休息；可在设置中关闭。</li></ul><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="open-settings">返回设置</button><button class="btn btn-primary" type="button" data-action="close-modal">知道了</button></div>';
  }else if(m.type === 'reset'){
    body = '<h2 id="modalTitle">重置全部进度？</h2><p>所有词书的学习记录、星叶积分、徽章、四个生态分区、保留区、仓库、图鉴与随行伙伴都会清空，回到第一次打开小岛的状态。这个操作不能撤销。</p><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="close-modal">先不重置</button><button class="btn btn-primary" type="button" data-action="confirm-reset">确认重置</button></div>';
  }else if(m.type === 'conflict'){
    const s = state.session;
    const cur = s ? (s.mode === 'review' ? '错词复习' : s.title) + (s.step === 'quiz' ? ' · 第 ' + (s.index + 1) + ' 题' : '') : '上一节小关';
    let next = '新的内容';
    if(m.pending){
      if(m.pending.kind === 'lesson' && LESSON_INDEX[m.pending.lessonId]) next = LESSON_INDEX[m.pending.lessonId].lesson.title;
      else if(m.pending.kind === 'review') next = '错词复习';
      else if(m.pending.kind === 'trial') next = '学业试炼';
      else if(m.pending.kind === 'switchBook' && BOOK_MAP[m.pending.bookId]) next = BOOK_MAP[m.pending.bookId].title;
    }
    body = '<h2 id="modalTitle">还有一节小关没学完</h2><p>你正在进行「' + esc(cur) + '」。要先继续它，还是开始「' + esc(next) + '」？开始新的内容会替换当前这次闯关。</p><div class="modal-actions"><button class="btn btn-primary" type="button" data-action="continue-session">继续上次</button><button class="btn btn-secondary" type="button" data-action="replace-session">开始新的</button></div>';
  }else if(m.type === 'seedPick'){
    const slot = m.slot;
    const rows = ['daisy','tulip','sunflower','rose'].filter(id => itemCount(id) > 0).map(id => {
      const it = ITEMS[id];
      return '<button class="pick-row" type="button" data-action="plant-seed" data-seed="' + id + '" data-slot="' + slot + '"><span class="item-emoji">' + it.emoji + '</span><span><b>' + it.name + '</b><small>' + it.desc + '</small></span><span class="pick-count">×' + itemCount(id) + '</span></button>';
    }).join('');
    body = '<h2 id="modalTitle">在花圃 ' + (slot + 1) + ' 种下什么？</h2><p>种下后会消耗 1 颗花种，浇水 3 次就能开花。</p><div class="modal-list">' + (rows || '<div class="empty-note">种子袋空空的。完成章节首通，或者去工坊兑换种子吧。</div>') + '</div><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="go-shop-from-modal">去工坊买种子</button><button class="btn btn-primary" type="button" data-action="close-modal">先不种</button></div>';
  }else if(m.type === 'petPick'){
    const rows = ['bunny','cat'].filter(id => itemCount(id) > 0).map(id => {
      const it = ITEMS[id];
      return '<button class="pick-row" type="button" data-action="adopt-pet" data-species="' + id + '"><span class="item-emoji">' + it.emoji + '</span><span><b>' + it.name + '</b><small>陪它玩 5 次就能长大；不会离开或饿肚子。</small></span><span class="pick-count">×' + itemCount(id) + '</span></button>';
    }).join('');
    body = '<h2 id="modalTitle">领养一位花园小伙伴</h2><p>从仓库里选择一只幼崽。领养后它会住在花园里，可以陪它玩。</p><div class="modal-list">' + (rows || '<div class="empty-note">仓库里还没有幼崽。完成章节首通，或者去工坊兑换一只吧。</div>') + '</div><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="go-shop-from-modal">去工坊看看</button><button class="btn btn-primary" type="button" data-action="close-modal">下次再说</button></div>';
  }else if(m.type === 'habitatSeedPick'){
    const zone = m.zone, slot = m.slot;
    const ids = SHOP_ORDER.filter(id => ITEMS[id].type === 'seed' && validSeedForSlot(zone, slot, id));
    const rows = ids.filter(id => itemCount(id) > 0).map(id => {
      const it = ITEMS[id];
      return '<button class="pick-row" type="button" data-action="plant-habitat-seed" data-zone="' + zone + '" data-slot="' + slot + '" data-seed="' + id + '"><span class="item-emoji">' + it.emoji + '</span><span><b>' + it.name + '</b><small>' + it.desc + '</small></span><span class="pick-count">×' + itemCount(id) + '</span></button>';
    }).join('');
    const verb = zone === 'ocean' && bedKindAt(zone, slot) === 'coral' ? '修复' : '种下';
    body = '<h2 id="modalTitle">' + bedSlotLabel(zone, slot) + ' · ' + verb + '什么？</h2><p>' + verb + '后会消耗 1 份种苗，照料 3 次就能成熟。</p><div class="modal-list">' + (rows || '<div class="empty-note">背包里还没有合适的种苗。去工坊兑换，或者完成章节首通拿一份奖励吧。</div>') + '</div><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="go-shop-from-modal">去工坊买种苗</button><button class="btn btn-primary" type="button" data-action="close-modal">先不种</button></div>';
  }else if(m.type === 'habitatPetPick'){
    const zone = m.zone;
    const rows = SHOP_ORDER.filter(id => ITEMS[id].type === 'cub' && ITEMS[id].zone === zone && itemCount(id) > 0).map(id => {
      const it = ITEMS[id];
      return '<button class="pick-row" type="button" data-action="adopt-habitat-animal" data-zone="' + zone + '" data-species="' + id + '"><span class="item-emoji">' + it.emoji + '</span><span><b>' + it.name + '</b><small>' + it.desc + '</small></span><span class="pick-count">×' + itemCount(id) + '</span></button>';
    }).join('');
    body = '<h2 id="modalTitle">领养一位' + ZONE_LABEL[zone] + '伙伴</h2><p>从仓库里选择一只幼崽。领养后它会住进' + ZONE_LABEL[zone] + '，可以陪它玩；不会饿肚子，也不会离开。</p><div class="modal-list">' + (rows || '<div class="empty-note">仓库里还没有合适的幼崽。去工坊兑换一只，或者完成章节首通拿奖励吧。</div>') + '</div><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="go-shop-from-modal">去工坊看看</button><button class="btn btn-primary" type="button" data-action="close-modal">下次再说</button></div>';
  }else if(m.type === 'companionPick'){
    const rows = allPets().map(e => {
      const cur = state.companion === e.pet.id;
      return '<button class="pick-row' + (cur ? ' is-current' : '') + '" type="button" data-action="set-companion" data-pet="' + e.pet.id + '"><span class="item-emoji">' + itemEmoji(e.pet.species) + '</span><span><b>' + itemName(e.pet.species) + '</b><small>' + ZONE_LABEL[e.zone] + ' · ' + ['幼崽','成长期','成年'][petCareStage(e.pet.care || 0)] + (cur ? ' · 正在随行' : '') + '</small></span><span class="pick-count">' + (cur ? '当前' : '选择') + '</span></button>';
    }).join('');
    body = '<h2 id="modalTitle">选择随行伙伴</h2><p>选一只已经领养的小伙伴，它会出现在地图上陪你冒险。一次只带一只。</p><div class="modal-list">' + (rows || '<div class="empty-note">还没有领养动物。先完成章节或在工坊兑换一只幼崽吧。</div>') + '</div><div class="modal-actions">' + (state.companion ? '<button class="btn btn-secondary" type="button" data-action="clear-companion">不带伙伴</button>' : '') + '<button class="btn btn-primary" type="button" data-action="close-modal">完成</button></div>';
  }else if(m.type === 'rest'){
    body = '<h2 id="modalTitle">眼睛也需要看看远方</h2><p>你已经在小岛上玩了 20 分钟。站起来喝口水、看看远处，小岛会在这里等你回来。</p><div class="modal-actions"><button class="btn btn-secondary" type="button" data-action="rest-snooze">再玩 5 分钟</button><button class="btn btn-primary" type="button" data-action="rest-ok">休息一下</button></div>';
  }
  return '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' + close + body + '</div></div>';
}

/* ---------- render ---------- */
function viewHtml(){
  if(ui.view === 'lesson'){
    if(!state.session) ui.view = 'school';
    else return lessonView();
  }
  if(ui.view === 'school') return schoolView();
  if(ui.view === 'library') return libraryView();
  if(ui.view === 'workshop') return shopView();
  if(ui.view === 'warehouse') return warehouseView();
  if(ui.view === 'home') return homeView();
  if(ui.view === 'garden') return gardenView();
  if(ui.view === 'grassland' || ui.view === 'forest' || ui.view === 'ocean') return habitatView(ui.view);
  if(ui.view === 'reserve') return reserveView();
  if(ui.view === 'atlas') return atlasView();
  return mapView();
}
function render(){
  const app = document.getElementById('app');
  if(!app) return;
  if(ui.view === 'lesson' && !state.session) ui.view = 'school';
  const isLesson = ui.view === 'lesson';
  let mainClass = 'main';
  if(ui.view === 'map') mainClass += ' is-map';
  if(isLesson) mainClass += ' is-lesson';
  app.innerHTML = '<div class="app-shell' + (isLesson ? ' is-lesson' : '') + '">' + topbarView() + '<main class="' + mainClass + '" id="main">' + viewHtml() + '</main>' + bottomNavView() + modalView() + '</div>';
  afterRender();
}
function afterRender(){
  const s = state.session;
  if(ui.view === 'lesson' && s){
    if(s.step === 'quiz'){
      const q = s.questions[s.index], given = s.answers[s.index];
      if(q && q.type === 'listen' && !given){
        const key = s.startedAt + '-' + s.index;
        if(ui.lastSpokenKey !== key){
          ui.lastSpokenKey = key;
          ui.autoSpeakPending = key;
          setTimeout(() => {
            if(ui.autoSpeakPending === key && state.settings.sound && state.session && state.session.step === 'quiz' && state.session.index === s.index && !state.session.answers[s.index]){
              const w = getWord(q.bookId || s.bookId, q.wordId);
              if(w) speak(w.word, false);
            }
          }, 420);
        }
      }
    }
    if(s.step === 'result'){
      const key = 'result-' + s.startedAt;
      if(ui.confettiKey !== key){ ui.confettiKey = key; launchConfetti(); playSfx('complete'); }
    }
  }
  if(ui.focusAfter){
    const sel = ui.focusAfter; ui.focusAfter = null;
    requestAnimationFrame(() => { try{ const el = document.querySelector(sel); if(el) el.focus({preventScroll:true}); }catch(e){} });
  }
}

/* ---------- actions ---------- */
function openLibrary(){
  ui.librarySelected = state.activeBookId;
  if(state.session && state.session.step === 'result'){ state.session = null; ui.lastSpokenKey = null; ui.autoSpeakPending = null; }
  if(activeSession()) state.session.paused = true;
  ui.view = 'library'; ui.modal = null;
  saveState(true); render(); window.scrollTo(0,0);
}
function setActiveBook(bookId, force){
  if(!BOOK_MAP[bookId]) return;
  const s = activeSession();
  if(s && s.bookId !== bookId && !s.paused && !force){
    ui.modal = { type:'conflict', pending:{ kind:'switchBook', bookId } };
    render(); return;
  }
  if(s && s.bookId !== bookId) s.paused = true;
  state.activeBookId = bookId;
  ui.librarySelected = bookId;
  ui.modal = null; ui.view = 'school';
  saveState(); render(); window.scrollTo(0,0);
  toast('已切换到「' + BOOK_MAP[bookId].title + '」，之前的词书进度仍然保留。','success');
}
function selectZone(zone){
  if(!ZONE_INFO[zone]) return;
  ui.selectedZone = zone;
  if(zone === 'garden' || zone === 'home'){ updateGardenMissions(true); }
  render();
}
function zoneJump(zone){
  if(!ZONE_INFO[zone]) return;
  ui.selectedZone = zone;
  const info = ZONE_INFO[zone];
  if(zoneUnlocked(zone)){
    updateGardenMissions(true);
    ['grassland','forest','ocean'].forEach(z => updateHabitatMissions(z, true));
    updateReserveMissions(true);
    go(zone);
    return;
  }
  render();
  if(window.matchMedia && window.matchMedia('(max-width:1020px)').matches){
    const side = document.querySelector('.map-side-card');
    if(side) side.scrollIntoView({ behavior:'smooth', block:'center' });
  }
  if(zone === 'reserve'){
    if(reserveBaseReady()){ go('reserve'); return; }
    toast('保留区还没解锁，先在右侧看看它的开放条件吧。', 'info');
  }else toast(info.name + '尚未解锁，先看看右侧的开放条件吧。', 'info');
}
function openHabitatSeedPick(zone, slot){
  if(!zoneUnlocked(zone)) return;
  ui.modal = { type:'habitatSeedPick', zone, slot:Number(slot) };
  ui.focusAfter = '.modal .pick-row'; render();
}
function plantHabitatSeed(zone, slot, seedId){
  if(!zoneUnlocked(zone)) return;
  const z = state.zones[zone];
  if(!z || !z.beds) return;
  slot = Number(slot);
  if(slot < 0 || slot >= z.beds.length || z.beds[slot]) return;
  if(!validSeedForSlot(zone, slot, seedId)) return;
  if(itemCount(seedId) <= 0){ toast('种苗不够了，去工坊看看吧。','info'); return; }
  removeItem(seedId, 1);
  z.beds[slot] = { species:seedId, kind:bedKindAt(zone, slot), care:0, plantedAt:Date.now() };
  ui.modal = null;
  updateHabitatMissions(zone);
  saveState(); render(); playSfx('correct');
  const coral = zone === 'ocean' && bedKindAt(zone, slot) === 'coral';
  toast(ITEMS[seedId].short + (coral ? '开始修复啦，记得照料它。' : '已经种下啦，记得照料它。'), 'success');
}
function careHabitatPlant(zone, slot){
  const z = state.zones[zone];
  if(!z || !z.beds) return;
  const p = z.beds[Number(slot)];
  if(!p || (p.care || 0) >= 3) return;
  let step = 1;
  if(zone === 'grassland' && itemCount('sprinkler') > 0) step = 2;
  if(zone === 'forest' && itemCount('shears') > 0) step = 2;
  const old = p.care || 0;
  p.care = Math.min(3, old + step);
  if(p.care >= 3 && old < 3){
    recordCollection('plants', p.species, zone);
    const doneName = ITEMS[p.species].short;
    const coral = zone === 'ocean' && p.kind === 'coral';
    setTimeout(() => toast(coral ? '🐚 ' + doneName + '修复好了！已加入图鉴。' : '🌿 ' + doneName + '长大了！已加入图鉴。','success'), 90);
  }
  updateHabitatMissions(zone);
  saveState(); render(); playSfx('correct');
}
function openHabitatPetPick(zone){
  if(!zoneUnlocked(zone)) return;
  ui.modal = { type:'habitatPetPick', zone };
  ui.focusAfter = '.modal .pick-row'; render();
}
function adoptHabitatAnimal(zone, species){
  if(!zoneUnlocked(zone)) return;
  const it = ITEMS[species];
  if(!it || it.type !== 'cub' || it.zone !== zone) return;
  const z = state.zones[zone];
  if(!z) return;
  if(z.animals.length >= 3){ toast(ZONE_LABEL[zone] + '里已经有足够多的小伙伴啦。','info'); return; }
  if(itemCount(species) <= 0){ toast('仓库里没有这种幼崽，去工坊看看吧。','info'); return; }
  removeItem(species, 1);
  z.animals.push({ id:species + '-' + Date.now(), species, care:0 });
  recordCollection('animals', species, zone);
  ui.modal = null;
  updateHabitatMissions(zone);
  saveState(); render(); playSfx('correct');
  toast('欢迎 ' + itemName(species) + ' 来到' + ZONE_LABEL[zone] + '！','success');
}
function careHabitatAnimal(zone, petId, mode){
  const z = state.zones[zone];
  if(!z || !z.animals) return;
  const p = z.animals.find(x => x.id === petId);
  if(!p || (p.care || 0) >= 5) return;
  let step = 1;
  if(zone === 'grassland' && mode === 'feed'){
    if(itemCount('feed') <= 0){ toast('牧草用完了，先用陪伴继续照顾它吧。','info'); return; }
    removeItem('feed', 1);
    step = 2;
  }else if(zone === 'forest' && itemCount('telescope') > 0){
    step = 2;
  }
  p.care = Math.min(5, (p.care || 0) + step);
  if(p.care === 5) setTimeout(() => toast('🎉 ' + itemName(p.species) + '长大啦！','success'), 90);
  updateHabitatMissions(zone);
  saveState(); render(); playSfx('correct');
}
function cleanTidal(){
  const z = state.zones.ocean;
  if(!z || !zoneUnlocked('ocean')) return;
  if((z.tidalCleans || 0) >= 3) return;
  const step = itemCount('net') > 0 ? 2 : 1;
  const before = z.tidalCleans || 0;
  z.tidalCleans = Math.min(3, before + step);
  if(z.tidalCleans >= 3) setTimeout(() => toast('🫧 潮池清理干净啦！','success'), 90);
  updateHabitatMissions('ocean');
  saveState(); render(); playSfx('coin');
}
function observeReserve(key){
  if(!zoneUnlocked('reserve')) return;
  const r = state.zones.reserve;
  const item = RESERVE_OBSERVATIONS.find(o => o.key === key);
  if(!item || r.observed[key]) return;
  r.observed[key] = Date.now();
  addReserveLog('observe-' + key, '记录「' + item.name + '」：' + item.desc);
  updateReserveMissions();
  saveState(); render(); playSfx('correct');
  toast('📝 已记下「' + item.name + '」的观察。','success');
}
function restoreReserveSite(key){
  if(!zoneUnlocked('reserve')) return;
  const r = state.zones.reserve;
  const site = RESERVE_SITES.find(x => x.key === key);
  if(!site) return;
  const cur = Number(r.sites[key]) || 0;
  if(cur >= 2) return;
  const next = cur + 1;
  r.sites[key] = next;
  if(next >= 2){
    r.ancientSeeds = (r.ancientSeeds || 0) + 1;
    addReserveLog('site-' + key, '修复「' + site.name + '」：' + site.desc + ' 收藏 1 颗远古蕨种。');
    updateReserveMissions();
    saveState(); render(); playSfx('correct');
    setTimeout(() => toast('🪨 「' + site.name + '」修复完成！获得 1 颗远古蕨种。','success'), 80);
    return;
  }
  updateReserveMissions();
  saveState(); render(); playSfx('correct');
  toast('🪶 ' + site.steps[0] + '完成，再完成「' + site.steps[1] + '」就能修复。','info');
}
function plantReserveFern(slot){
  if(!zoneUnlocked('reserve')) return;
  const r = state.zones.reserve;
  slot = Number(slot);
  if(slot < 0 || slot >= RESERVE_FERN_COUNT || r.ferns[slot]) return;
  if((r.ancientSeeds || 0) <= 0){ toast('还没有远古蕨种，先去修复一处远古遗迹吧。','info'); return; }
  r.ancientSeeds -= 1;
  r.ferns[slot] = { care:0, plantedAt:Date.now() };
  addReserveLog('fern-planted-' + slot, '种下远古蕨：远古蕨种在远古陆地里慢慢醒来。');
  updateReserveMissions();
  saveState(); render(); playSfx('correct');
  toast('🌱 远古蕨已经种下，记得给它浇水。','success');
}
function careReserveFern(slot){
  if(!zoneUnlocked('reserve')) return;
  const r = state.zones.reserve;
  slot = Number(slot);
  const f = r.ferns[slot];
  if(!f || (f.care || 0) >= 2) return;
  f.care = Math.min(2, (f.care || 0) + 1);
  if(f.care >= 2){
    addReserveLog('fern-grown-' + slot, '远古蕨舒展叶片：一片小小的远古蕨林正在恢复。');
    updateReserveMissions();
    saveState(); render(); playSfx('correct');
    setTimeout(() => toast('🌿 远古蕨长大了！','success'), 80);
    return;
  }
  updateReserveMissions();
  saveState(); render(); playSfx('correct');
}
function setCompanion(petId){
  const entry = findPet(petId);
  if(!entry) return;
  state.companion = petId;
  ui.modal = null;
  saveState(); render();
  toast(itemEmoji(entry.pet.species) + ' ' + itemName(entry.pet.species) + '现在会在地图上陪着你。','success');
}
function clearCompanion(){
  state.companion = null;
  ui.modal = null;
  saveState(); render();
  toast('已把随行伙伴留在家里休息。','info');
}

function buyItem(id){
  const it = ITEMS[id];
  if(!it || !it.price) return;
  if(itemCount(id) >= maxFor(id)){ toast('这个已经拥有足够数量啦。'); return; }
  if(state.wallet.starleaf < it.price){ toast('还差 ' + (it.price - state.wallet.starleaf) + ' 星叶，去学校闯关赚取吧。','info'); return; }
  state.wallet.starleaf -= it.price;
  addItem(id, 1);
  updateGardenMissions(true);
  ['grassland','forest','ocean'].forEach(hz => updateHabitatMissions(hz, true));
  saveState(); render(); playSfx('coin');
  toast('兑换成功：' + it.name + '已放入仓库。','success');
}
function plantSeed(slot, seedId){
  if(!gardenUnlocked()) return;
  const z = state.zones.garden;
  if(slot < 0 || slot >= 6 || z.plots[slot] || !plotUnlocked(slot, z.stars)) return;
  if(!ITEMS[seedId] || ITEMS[seedId].type !== 'seed') return;
  if(itemCount(seedId) <= 0){ toast('种子不够了，去工坊看看吧。','info'); return; }
  removeItem(seedId, 1);
  z.plots[slot] = { species:seedId, care:0, plantedAt:Date.now() };
  ui.modal = null;
  updateGardenMissions();
  saveState(); render(); playSfx('correct');
  toast(SPECIES[seedId].name + '已经种下啦，记得浇水。','success');
}
function carePlant(slot){
  const z = state.zones.garden;
  const p = z.plots[slot];
  if(!p || p.care >= 3) return;
  const old = p.care;
  const step = itemCount('sprinkler') > 0 ? 2 : 1;
  p.care = Math.min(3, p.care + step);
  if(p.care >= 3 && old < 3){
    recordCollection('plants', p.species, 'garden');
    setTimeout(() => toast('🌼 ' + SPECIES[p.species].name + '开花了！已加入收藏。','success'), 100);
  }
  updateGardenMissions();
  saveState(); render(); playSfx('correct');
}
function adoptPet(species){
  const it = ITEMS[species];
  if(!it || it.type !== 'cub') return;
  const z = state.zones.garden;
  if(z.pets.length >= 4){ toast('花园里已经有足够多的小伙伴啦。','info'); return; }
  if(itemCount(species) <= 0){ toast('仓库里没有这种幼崽，去工坊看看吧。','info'); return; }
  removeItem(species, 1);
  z.pets.push({ id: species + '-' + Date.now(), species, care:0 });
  recordCollection('animals', species, 'garden');
  ui.modal = null;
  updateGardenMissions();
  saveState(); render(); playSfx('correct');
  toast('欢迎 ' + PET_SPECIES[species].name + ' 来到花园！','success');
}
function carePet(petId){
  const z = state.zones.garden;
  const p = z.pets.find(x => x.id === petId);
  if(!p || (p.care || 0) >= 5) return;
  p.care = (p.care || 0) + 1;
  if(p.care === 5) setTimeout(() => toast('🎉 ' + PET_SPECIES[p.species].name + '长大啦！','success'), 100);
  saveState(); render(); playSfx('correct');
}
function resetAll(){
  try{ window.localStorage.removeItem(STORE_KEY); }catch(e){}
  state = freshState();
  ensureBooks(state);
  updateGardenMissions(true);
  ['grassland','forest','ocean'].forEach(z => updateHabitatMissions(z, true));
  updateReserveMissions(true);
  ui = { view:'map', selectedZone:'school', shopTab:'all', atlasTab:'all', librarySelected:'starter', modal:null, saveStatus:'saved', focusAfter:null, lastSpokenKey:null, autoSpeakPending:null, confettiKey:null };
  saveState(true); render(); window.scrollTo(0,0);
  toast('进度已经重置，可以重新出发啦。','success');
}
function handleAction(action, el){
  switch(action){
    case 'go': {
      const v = el.dataset.view;
      if(['garden','home','grassland','forest','ocean','reserve'].includes(v) && !zoneUnlocked(v)){
        toast(ZONE_INFO[v].name + '尚未解锁，先看看它的开放条件吧。','info'); break;
      }
      go(v); break;
    }
    case 'select-zone': selectZone(el.dataset.zone); break;
    case 'jump-zone': zoneJump(el.dataset.zone); break;
    case 'map-cta': {
      const v = el.dataset.view;
      if(['garden','home','grassland','forest','ocean','reserve'].includes(v) && !zoneUnlocked(v)){
        toast(ZONE_INFO[v].name + '尚未解锁，先看看它的开放条件吧。','info'); break;
      }
      go(v); break;
    }
    case 'open-library': openLibrary(); break;
    case 'select-book': ui.librarySelected = el.dataset.book; render(); break;
    case 'use-book': setActiveBook(el.dataset.book, false); break;
    case 'start-next': startNextLesson(); break;
    case 'start-lesson': startLesson(el.dataset.lesson); break;
    case 'start-review': startReview(); break;
    case 'resume-session': resumeSession(); break;
    case 'lesson-leave': leaveLesson(); break;
    case 'intro-start': introStart(); break;
    case 'quiz-option': chooseOption(el.dataset.value); break;
    case 'quiz-next': nextQuestion(); break;
    case 'result-map': exitResult('map'); break;
    case 'result-garden': exitResult('garden'); break;
    case 'result-shop': exitResult('workshop'); break;
    case 'result-zone': exitResult(el.dataset.zone); break;
    case 'result-reserve': exitResult('reserve'); break;
    case 'start-trial': startTrial(); break;
    case 'observe-reserve': observeReserve(el.dataset.key); break;
    case 'restore-reserve-site': restoreReserveSite(el.dataset.key); break;
    case 'plant-reserve-fern': plantReserveFern(el.dataset.slot); break;
    case 'care-reserve-fern': careReserveFern(el.dataset.slot); break;
    case 'shop-tab': ui.shopTab = el.dataset.tab; render(); break;
    case 'atlas-tab': ui.atlasTab = el.dataset.tab; render(); break;
    case 'open-atlas': go('atlas'); break;
    case 'open-companion-pick': ui.modal = { type:'companionPick' }; ui.focusAfter = '.modal .pick-row'; render(); break;
    case 'set-companion': setCompanion(el.dataset.pet); break;
    case 'clear-companion': clearCompanion(); break;
    case 'buy-item': buyItem(el.dataset.item); break;
    case 'open-settings': ui.modal = { type:'settings' }; ui.focusAfter = '#soundSwitch'; render(); break;
    case 'open-parent': ui.modal = { type:'parent' }; ui.focusAfter = '.modal .btn-primary'; render(); break;
    case 'open-reset': ui.modal = { type:'reset' }; ui.focusAfter = '.modal .btn-secondary'; render(); break;
    case 'confirm-reset': resetAll(); break;
    case 'toggle-sound':
      state.settings.sound = !state.settings.sound; saveState(true); render();
      try{ const sw = document.getElementById('soundSwitch'); if(sw) sw.focus({preventScroll:true}); }catch(e){}
      break;
    case 'toggle-rest':
      state.settings.restReminder = !state.settings.restReminder; saveState(true); render();
      toast(state.settings.restReminder ? '休息提醒已开启。' : '休息提醒已关闭。','info');
      break;
    case 'close-modal': ui.modal = null; render(); break;
    case 'continue-session': ui.modal = null; resumeSession(); break;
    case 'replace-session': { const pending = ui.modal && ui.modal.pending; ui.modal = null; runPending(pending); break; }
    case 'go-shop-from-modal': ui.modal = null; go('workshop'); break;
    case 'open-seed-pick':
      if(!gardenUnlocked()) break;
      ui.modal = { type:'seedPick', slot:Number(el.dataset.slot) };
      ui.focusAfter = '.modal .pick-row'; render(); break;
    case 'plant-seed': plantSeed(Number(el.dataset.slot), el.dataset.seed); break;
    case 'care-plant': carePlant(Number(el.dataset.slot)); break;
    case 'open-pet-pick':
      ui.modal = { type:'petPick' }; ui.focusAfter = '.modal .pick-row'; render(); break;
    case 'adopt-pet': adoptPet(el.dataset.species); break;
    case 'care-pet': carePet(el.dataset.pet); break;
    case 'open-habitat-seed': openHabitatSeedPick(el.dataset.zone, el.dataset.slot); break;
    case 'plant-habitat-seed': plantHabitatSeed(el.dataset.zone, el.dataset.slot, el.dataset.seed); break;
    case 'care-habitat-plant': careHabitatPlant(el.dataset.zone, el.dataset.slot); break;
    case 'open-habitat-pet': openHabitatPetPick(el.dataset.zone); break;
    case 'adopt-habitat-animal': adoptHabitatAnimal(el.dataset.zone, el.dataset.species); break;
    case 'care-habitat-animal': careHabitatAnimal(el.dataset.zone, el.dataset.pet, el.dataset.mode); break;
    case 'clean-tidal': cleanTidal(); break;
    case 'speak': {
      const w = el.dataset.word;
      if(!w) break;
      if(speak(w, true)){
        el.classList.add('is-speaking');
        setTimeout(() => el.classList.remove('is-speaking'), 900);
      }
      break;
    }
    case 'save-now': {
      const ok = saveState(true);
      ui.saveStatus = ok ? 'saving' : 'memory'; updateSaveChip();
      if(ok){ if(chipTimer) clearTimeout(chipTimer); chipTimer = setTimeout(() => { ui.saveStatus = 'saved'; updateSaveChip(); }, 250); }
      toast(ok ? '进度已保存，放心继续玩吧。' : '当前环境不能长期保存；把 HTML 文件直接打开即可自动保存。', ok ? 'success' : 'warn');
      break;
    }
    case 'rest-ok':
      ui.modal = null; nextReminderAt = Date.now() + REST_MS;
      if(ui.view === 'lesson' && state.session && state.session.step !== 'result') leaveLesson();
      else { go('map'); }
      break;
    case 'rest-snooze':
      ui.modal = null; nextReminderAt = Date.now() + 5 * 60 * 1000; render(); break;
  }
}

document.addEventListener('click', function(e){
  if(e.target && e.target.classList && e.target.classList.contains('modal-backdrop')){
    ui.modal = null; render(); return;
  }
  const el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
  if(el){ handleAction(el.dataset.action, el); return; }
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){
    if(ui.modal){ ui.modal = null; render(); return; }
    if(ui.view === 'lesson' && state.session && state.session.step !== 'result'){ leaveLesson(); return; }
  }
  if(ui.modal) return;
  const s = state.session;
  if(ui.view === 'lesson' && s && s.step === 'quiz' && !s.answers[s.index]){
    if(['1','2','3','4'].indexOf(e.key) >= 0){
      const q = s.questions[s.index]; const opt = q && q.options[Number(e.key) - 1];
      if(opt){ e.preventDefault(); chooseOption(opt.value); }
    }
  }
});
setInterval(function(){
  if(!state || !state.settings.restReminder || ui.modal) return;
  if(Date.now() < nextReminderAt) return;
  if(ui.view === 'lesson' && state.session && state.session.step === 'quiz') return;
  ui.modal = { type:'rest' }; render();
}, 30000);

/* ---------- boot ---------- */
state = loadState();
normalizeDay(state);
ensureBooks(state);
state.badges.total = state.badges.lessonFirstClears.length;
if(state.badges.total >= 1) state.zones.garden.unlocked = true;
updateGardenMissions(true);
['grassland','forest','ocean'].forEach(z => updateHabitatMissions(z, true));
updateReserveMissions(true);
if(state.companion && !findPet(state.companion)) state.companion = null;
ui = { view:'map', selectedZone:'school', shopTab:'all', atlasTab:'all', librarySelected:state.activeBookId, modal:null, saveStatus: storageOk ? 'saved' : 'memory', focusAfter:null, lastSpokenKey:null, autoSpeakPending:null, confettiKey:null };
if(state.session && !state.session.paused && (state.session.step === 'intro' || state.session.step === 'quiz')){
  ui.view = 'lesson'; restoredThisLoad = true;
}
saveState(true);
render();
if(restoredThisLoad) setTimeout(() => toast('已回到上次的闯关进度，继续加油！','success'), 420);
else if(hadSaved && !state.meta.migratedFromV1) setTimeout(() => toast('欢迎回来！小岛的学习进度已经恢复。','success'), 420);
else if(!storageOk) setTimeout(() => toast('当前环境不开放本地存储；把 HTML 文件直接打开即可长期保存。','warn'), 500);
})();
