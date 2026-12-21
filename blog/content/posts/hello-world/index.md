+++
title = 'Hello World'
date = 2026-10-21
summary = '博客的第一篇文章。'
description = '博客的第一篇文章。'
toc = true
readTime = true
tags = ['随笔']
showTags = true
+++

博客正式开张，托管在 [GitHub Pages](https://pages.github.com/)，由 [Hugo](https://gohugo.io/) 构建，使用 [typo](https://github.com/tomfran/typo) 主题，评论区由 [giscus](https://giscus.app/zh-CN) 驱动。

## 快速开始

新建文章：

```bash
hugo new content posts/my-first-post.md
```

本地预览：

```bash
hugo server --buildDrafts
```

推送到 `main` 分支后，GitHub Actions 会自动构建并发布。

## 数学公式

文章里可以直接写 LaTeX。行内公式用 `$...$`，例如 $E = mc^2$。

独立公式用 `$$...$$`：

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

## 图片

正文图片放在文章目录的 `images/` 中，用相对路径引用。构建时会自动生成响应式 WebP 和 AVIF 版本。

```md
![图片说明](images/example.webp "图注")
```

需要小图或全宽时，在路径后加 `#small` 或 `#full`：

```md
![局部细节](images/detail.webp#small "局部细节")
![整体流程](images/overview.webp#full "整体流程")
```

明暗主题各用一张图时，分别加 `#light` 和 `#dark`。图片路径写错会直接让构建失败，方便及早发现。

## 幻灯片

点一下播放器，按空格顺序翻页，或按 O 打开总览。左右键切换章节，上下键查看同一章节的其他页面。

{{< slide "demo" "幻灯片使用指南" >}}

### 编写幻灯片

每份幻灯片放在一个独立目录里。例如，新建 `slide/content/my-talk/index.md`，写入以下内容。

```md
---
title: 幻灯片标题
theme: league
---

# 封面

---

## 正文

----

## 补充页
```

文件开头的两行 `---` 包住配置。正文里单独一行 `---` 开启新的一列，`----` 在当前页下方加一页。图片放在同目录的 `images/` 下。公式、代码高亮和逐项显示的写法见上方演示。

### 嵌入文章

在文章中单独写一行，就能嵌入上面的播放器。

```md
{{</* slide "demo" "幻灯片使用指南" */>}}
```

第一个参数是目录名，第二个是可选的显示标题。把 `demo` 换成 `my-talk`，再改成自己的标题即可。发布后也可以直接访问 `/slide/my-talk/`。
