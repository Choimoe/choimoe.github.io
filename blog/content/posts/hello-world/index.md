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
