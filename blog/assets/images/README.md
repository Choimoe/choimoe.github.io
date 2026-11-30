# Shared images

Put images used by more than one post in `assets/images/shared/`, and reference
them from Markdown with:

```md
![Logo](images/shared/logo.webp "Site logo")
```

Put the site-wide social preview image at `assets/images/og-image.webp`.
For an article-specific preview image, put `images/cover.webp` in that
article's page bundle; the site's image hook will pick it up automatically.

Article-specific images should live in the article's page bundle:

```text
content/posts/my-post/
├── index.md
└── images/
    └── screenshot.webp
```

The image render hook generates responsive WebP and AVIF versions at build time.
