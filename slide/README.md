# Slides

一个独立的 Markdown 幻灯片构建器，不依赖 Hugo。源文件和博客并列放在 `slide/`，单份产物部署到 `/slide/<slug>/`。

`/slide/` 不再生成自动索引。博客的 `/幻灯片` 页面由 `blog/content/slides/_index.md` 手工维护，只有手动添加的条目会展示。

## 目录结构

```text
slide/
├── content/
│   └── inversion-magic/
│       ├── index.md
│       └── images/
├── assets/
│   ├── deck.css
│   ├── deck.js
│   └── fonts/
├── scripts/
│   ├── build.mjs
│   └── watch.mjs
└── package.json
```

每个幻灯片使用一个目录，目录名就是 URL：

```text
slide/content/hello-world/index.md
→ https://choimoe.github.io/slide/hello-world/
```

`slide/content/` 下每个含 `index.md` 的目录都会被自动发现，不需要在脚本里登记。

`/slide/` 不生成自动索引。博客的 `/幻灯片` 页面由 `blog/content/slides/_index.md` 手工维护，例如：

```toml
+++
title = '幻灯片'

[[slides]]
title = '一份新的分享'
date = 2026-12-01
href = '/slide/new-talk/'
summary = '可选的一句话介绍。'
+++
```

只有写进这个清单的条目会显示在 `/幻灯片`，直接存在于 `slide/content/` 不会自动公开到博客列表。

## 构建缓存与 MD5

构建完成后会写入 [`build-manifest.json`](./build-manifest.json)，记录共享资源、每份幻灯片源文件和输出目录的 MD5：

```json
{
  "globalMd5": "...",
  "decks": {
    "inversion-magic": {
      "sourceMd5": "...",
      "outputMd5": "...",
      "slides": 67
    }
  },
  "indexMd5": "..."
}
```

源文件 MD5 未变化且已有输出目录时，构建器会直接复用结果；修改 Markdown、图片、主题 CSS/JS 或构建脚本都会触发对应重建。GitHub Actions 还会缓存 `slide/public`，避免每次重新生成未变化的幻灯片。需要强制重建时使用：

```bash
npm run build --prefix slide -- --force
```

## 编写

```md
---
title: 标题
subtitle: optional subtitle
author: Choimoe
event: Optional event
theme: league
---

# 第一页

正文支持 Markdown、代码块、图片和 LaTeX。

---

## 横向下一页

- 每个列表项会自动逐项出现
- 和 UOJ slide 的行为一致

----

## 纵向下一页

`----` 会生成 Reveal 式的纵向页。
```

分页规则：

- `---`：横向下一页。
- `----`：当前横向页的纵向下一页。
- `$...$`、`$$...$$`、`\(...\)`、`\[...\]`：数学公式。
- `\begin{equation}`、`\begin{eqnarray}` 等环境：构建时由 MathJax 渲染成 SVG。
- 每个 `li` 自动带 `fragment`，按右方向键逐条出现。
- `<div class="hide">...</div>` 可以用来放不显示的 TeX 宏定义。

图片放在当前幻灯片目录，例如 `images/example.png`，Markdown 中使用：

```md
![说明](./images/example.png)
```

## 本地预览

```bash
cd slide
npm install
npm run build
python3 -m http.server 4173 --directory public
```

打开 <http://localhost:4173/inversion-magic/>。也可以运行 `npm run watch`，修改 Markdown 或 CSS 后自动重新构建。

## 键盘操作

| 按键 | 功能 |
| --- | --- |
| `←` `→` | 切换到上一列 / 下一列的第一页 |
| `↑` `↓` | 当前列内切换到上一页 / 下一页 |
| `Space` | 逐项显示，显示完后进入当前列的下一页 |
| `Home` `End` | 第一页 / 最后一页 |
| `F` | 全屏 |
| `O` | 总览 |
| `?` | 快捷键帮助 |

总览沿用 Reveal 的二维布局：当前页始终位于屏幕中央，横向是一列一列，纵向是每列内的页面。在某一列上滚动滚轮会把整列上下平移，并把该列当前页更新为中央那一页。使用总览右上角的 `−` / `+`、`Ctrl` + 滚轮或触控板缩放，可以一次看到更多页面。

## 博客嵌入

在 Hugo 文章里使用 shortcode：

```go-html-template
{{< slide "inversion-magic" >}}
```

它会输出一个 16:9 iframe 和全屏链接。幻灯片仍然部署在独立的 `/slide/` 路径下。

可选第二个参数用于自定义链接标题：

```go-html-template
{{< slide "inversion-magic" "炫酷反演魔术" >}}
```
