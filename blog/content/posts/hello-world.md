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
