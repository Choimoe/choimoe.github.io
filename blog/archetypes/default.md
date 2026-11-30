+++
date = '{{ .Date }}'
draft = true
title = '{{ replace .File.ContentBaseName "-" " " | title }}'
toc = true
readTime = true
tags = []
summary = ''
showTags = true
+++

## 正文

在这里开始写文章。

## 图片

把图片放在当前文章的 `images/` 目录，然后在正文中使用相对路径：

```md
![图片说明](images/example.webp "图注")
```

构建时会自动生成响应式 WebP 和 AVIF 版本。

如果要把某张图作为分享预览，把图片命名为 `images/cover.webp` 放进当前文章目录即可。

```text
content/posts/my-post/
├── index.md
└── images/
    └── cover.webp
```
