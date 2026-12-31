import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const css = read('src/stage1.css');
const core = read('src/core.js');
const app = read('src/app.js');
const books = JSON.parse(read('src/wordbooks.json'));
const mapSvg = read('src/map.svg');

const safeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const safeScript = (value) => value.replace(/<\/script/gi, '<\\/script');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#EEF8EF">
<title>芽芽岛 · 魔法生态岛</title>
<meta name="description" content="芽芽岛是一款面向 8–12 岁儿童的英语单词游戏：在魔法学校闯关赚取星叶积分，到工坊兑换种子与小伙伴，再把整座小岛慢慢养好。">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%23EEF8EF'/%3E%3Cpath d='M50 84V50' stroke='%232E7C56' stroke-width='8' stroke-linecap='round'/%3E%3Cpath d='M50 52c0-19 12-33 34-35 2 21-11 35-34 35Z' fill='%237DCB9A'/%3E%3Cpath d='M50 62c0-16-10-28-28-30-2 18 9 30 28 30Z' fill='%23A5DDB5'/%3E%3C/svg%3E">
<style>
${css}
</style>
</head>
<body>
<div id="app"></div>
<noscript><p style="padding:24px;font-family:sans-serif">芽芽岛需要开启 JavaScript 才能运行。请在浏览器设置中启用后重新打开。</p></noscript>
<script>
const BOOK_DATA = ${safeJson(books)};
const MAP_SVG = ${safeJson(mapSvg)};
</script>
<script>
${safeScript(core)}
</script>
<script>
${safeScript(app)}
</script>
</body>
</html>
`;

const outPath = path.join(root, 'magic-isle.html');
fs.writeFileSync(outPath, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built ${path.relative(root, outPath)} (${kb} KB)`);
