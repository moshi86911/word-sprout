# 第三方内容与许可声明

芽芽岛（WordSprout）阶段 1 词书包含本项目整理、清洗与改写的词汇数据。下列第三方内容通过各自的开源许可使用；界面、地图 SVG、插画、角色与文字均为本项目原创（除另行注明外）。

## 1. KyleBing/english-vocabulary

- 仓库：<https://github.com/KyleBing/english-vocabulary>
- 许可：BSD 3-Clause
- 使用范围：`src/wordbooks.json` 中 `cet4`（CET-4 体验词书，108 词 / 18 关）和 `ielts`（IELTS 学术体验词书，108 词 / 18 关）的词条数据。
- 获取方式：经 jsDelivr 获取仓库内 `full_line_jsonl/sentence/正序/四级.jsonl` 与 `雅思.jsonl`；获取日期 2026-12-25。
- 修改说明：
  - 每本词书从原始词表中分两批抽取 108 词，按主题与难度分为 6 章、每章 3 关、每关 6 词；
  - 重新格式化字段（`word` / `ipa` / `pos` / `cn` / `exampleEn` / `exampleZh` / `phrase` / `phraseZh` / `emoji`）；
  - 对例句与短语做了儿童友好化改写、敏感内容清洗与去重；CET-4 / IELTS 第 4–6 章的新增 108 个词全部重写了儿童友好的例句与常用搭配；
  - 对原始数据缺失的 4 个词（`analyze`、`collaborate`、`consume`、`evident`）使用项目自编（SYNTHETIC）条目补齐；
  - 部分翻译与短语释义经过人工润色，可能与上游原文不完全一致。
- 说明：上游仓库 README 指出其数据可能源于 kajweb/dict，而该上游项目未给出显式开源许可。若用于商业发行，请先复核上游数据权利链，或替换为已确认许可的词书数据。

### BSD 3-Clause License（KyleBing/english-vocabulary）

```text
BSD 3-Clause License

Copyright (c) 2022-2026, KyleBing

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
 list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
 this list of conditions and the following disclaimer in the documentation
 and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
 contributors may be used to endorse or promote products derived from
 this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## 2. skywind3000/ECDICT

- 仓库：<https://github.com/skywind3000/ECDICT>
- 许可：MIT
- 使用范围：在词书准备过程中用作词义、词性、音标与释义的交叉校对参考；阶段 1 词书中的例句与短语释义已另行改写与润色。
- 获取日期：2026-12-25。

### MIT License（ECDICT）

```text
MIT License

Copyright (c) 2025 Linwei

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 3. 项目原创内容

- `starter`（芽芽启蒙，18 词 / 3 关）：词表、音标、中文、例句、短语与 emoji 图示均为本项目原创。
- `campus`（校园生活体验，54 词 / 9 关）：词表、音标、中文、例句、短语与 emoji 图示均为本项目原创，覆盖校园日常、自然与城市、兴趣与未来三个主题章节。
- 地图、角色、界面图标与所有插图：项目内自绘 SVG 与 CSS/系统 emoji；未使用第三方图片、图标库或网络字体。
- 词书准备脚本仅用于本地生成，不随产品分发；原始数据源文件不随产品分发。

## 4. 未使用的第三方内容

- qwerty-learner：GPL-3.0，未导入其代码或数据。
- kajweb/dict：未发现显式授权，未直接导入。
- 《新概念英语》：无清晰授权，阶段 1 未使用其内容。

## 5. 备注

本文件覆盖阶段 1 + 阶段 2（`magic-isle.html`）随附的词书与素材。后续阶段如引入新词库、音频、字体或图像，应在本文件追加相应许可与来源。
