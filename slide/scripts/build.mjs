import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import anchor from "markdown-it-anchor";
import hljs from "highlight.js";
import { mathjax } from "mathjax-full/js/mathjax.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import { SVG } from "mathjax-full/js/output/svg.js";
import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { AllPackages } from "mathjax-full/js/input/tex/AllPackages.js";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const slideRoot = path.resolve(scriptDir, "..");
const contentRoot = path.join(slideRoot, "content");
const defaultOut = path.join(slideRoot, "public");
const assetsRoot = path.join(slideRoot, "assets");
const manifestPath = path.join(slideRoot, "build-manifest.json");

const args = process.argv.slice(2);
const outArgIndex = args.indexOf("--out");
const outRoot =
  outArgIndex === -1 ? defaultOut : path.resolve(process.cwd(), args[outArgIndex + 1]);
const forceBuild = args.includes("--force");

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function stripHtml(value) {
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function md5(value) {
  return crypto.createHash("md5").update(value).digest("hex");
}

async function listFiles(root) {
  const entries = await fs.readdir(root, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === ".DS_Store") continue;
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(target)));
    } else if (entry.isFile()) {
      files.push(target);
    }
  }
  return files;
}

async function hashFiles(files, base) {
  const hash = crypto.createHash("md5");
  for (const file of files) {
    const relative = path.relative(base, file).split(path.sep).join("/");
    hash.update(relative);
    hash.update("\0");
    hash.update(await fs.readFile(file));
    hash.update("\0");
  }
  return hash.digest("hex");
}

async function hashTree(root) {
  return hashFiles(await listFiles(root), root);
}

async function hashGlobalInputs() {
  const files = await listFiles(assetsRoot);
  for (const file of ["scripts/build.mjs", "package.json", "package-lock.json"]) {
    const target = path.join(slideRoot, file);
    if (await pathExists(target)) files.push(target);
  }
  files.sort((a, b) => a.localeCompare(b));
  return hashFiles(files, slideRoot);
}

async function readManifest() {
  try {
    return JSON.parse(await fs.readFile(manifestPath, "utf8"));
  } catch {
    return { version: 1, decks: {} };
  }
}

function readBalanced(source, start, open, close) {
  let depth = 0;
  for (let i = start; i < source.length; i += 1) {
    if (source[i] === "\\") {
      i += 1;
      continue;
    }
    if (source[i] === open) depth += 1;
    if (source[i] === close) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function collectMacros(source) {
  const macros = Object.create(null);
  const re = /\\(?:re)?newcommand\s*\{?\\([A-Za-z@]+)\}?\s*\{/g;
  let match;
  while ((match = re.exec(source))) {
    const bodyStart = match.index + match[0].length - 1;
    const bodyEnd = readBalanced(source, bodyStart, "{", "}");
    if (bodyEnd === -1) continue;
    macros[match[1]] = source.slice(bodyStart + 1, bodyEnd);
    re.lastIndex = bodyEnd + 1;
  }
  return macros;
}

function createMathRenderer(macros) {
  const tex = new TeX({ packages: AllPackages, macros });
  const svg = new SVG({ fontCache: "local" });
  const document = mathjax.document("", { InputJax: tex, OutputJax: svg });

  return (source, display) => {
    try {
      return adaptor.innerHTML(document.convert(source, { display }));
    } catch (error) {
      console.warn(`[math] ${error.message}\n${source.slice(0, 240)}`);
      return `<code class="math-error">${escapeHtml(source)}</code>`;
    }
  };
}

function mathPlugin(md, renderMath) {
  const beginEnv = /^\\begin\{([A-Za-z*]+)\}/;

  md.inline.ruler.before("escape", "slide_math", (state, silent) => {
    const start = state.pos;
    const src = state.src;
    let content = "";
    let end = -1;
    let display = false;

    if (src.startsWith("$$", start)) {
      end = src.indexOf("$$", start + 2);
      if (end === -1) return false;
      content = src.slice(start + 2, end);
      end += 2;
      display = true;
    } else if (src.startsWith("\\[", start)) {
      end = src.indexOf("\\]", start + 2);
      if (end === -1) return false;
      content = src.slice(start + 2, end);
      end += 2;
      display = true;
    } else if (src.startsWith("\\(", start)) {
      end = src.indexOf("\\)", start + 2);
      if (end === -1) return false;
      content = src.slice(start + 2, end);
      end += 2;
    } else if (src.startsWith("\\begin{", start)) {
      const match = src.slice(start).match(beginEnv);
      if (!match) return false;
      const closing = `\\end{${match[1]}}`;
      end = src.indexOf(closing, start + match[0].length);
      if (end === -1) return false;
      content = src.slice(start, end + closing.length);
      end += closing.length;
      display = true;
    } else if (src[start] === "$" && src[start + 1] !== "$") {
      let i = start + 1;
      while (i < src.length) {
        if (src[i] === "\\") {
          i += 2;
          continue;
        }
        if (src[i] === "$") {
          end = i + 1;
          content = src.slice(start + 1, i);
          break;
        }
        if (src[i] === "\n" && src[i + 1] === "\n") break;
        i += 1;
      }
      if (end === -1 || !content.trim()) return false;
    } else {
      return false;
    }

    if (!silent) {
      const token = state.push(display ? "slide_math_display" : "slide_math_inline", "", 0);
      token.content = content;
    }
    state.pos = end;
    return true;
  });

  md.renderer.rules.slide_math_inline = (tokens, idx) =>
    `<span class="math-inline">${renderMath(tokens[idx].content, false)}</span>`;
  md.renderer.rules.slide_math_display = (tokens, idx) =>
    `<span class="math-display">${renderMath(tokens[idx].content, true)}</span>`;
}

function createMarkdown(renderMath) {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false,
  });

  md.use(anchor, {
    level: [1, 2, 3, 4],
    permalink: false,
    slugify: (value) =>
      value
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "") || "slide",
  });
  md.use(mathPlugin, renderMath);

  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const lang = token.info.trim().split(/\s+/)[0];
    const highlighted =
      lang && hljs.getLanguage(lang)
        ? hljs.highlight(token.content, { language: lang, ignoreIllegals: true }).value
        : escapeHtml(token.content);
    const languageClass = lang ? ` language-${escapeHtml(lang)}` : "";
    return `<pre class="code-block"><code class="hljs${languageClass}">${highlighted}</code></pre>\n`;
  };

  const defaultListItemOpen = md.renderer.rules.list_item_open;
  md.renderer.rules.list_item_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrJoin("class", "fragment");
    return defaultListItemOpen
      ? defaultListItemOpen(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options);
  };

  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const src = token.attrGet("src") || "";
    const title = token.attrGet("title");
    const alt = self.renderInlineAsText(token.children || [], options, env);
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"${
      title ? ` title="${escapeHtml(title)}"` : ""
    }>`;
  };

  return md;
}

function splitDeck(body) {
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  const groups = [];
  let currentGroup = [];
  let currentSlide = [];
  let inFence = false;
  let fenceMarker = "";

  const pushSlide = () => {
    const content = currentSlide.join("\n").trim();
    if (content) currentGroup.push(content);
    currentSlide = [];
  };

  const pushGroup = () => {
    pushSlide();
    if (currentGroup.length) groups.push(currentGroup);
    currentGroup = [];
  };

  for (const line of lines) {
    const fence = line.match(/^\s*(`{3,}|~{3,})/);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMarker = fence[1][0];
      } else if (fence[1][0] === fenceMarker) {
        inFence = false;
      }
      currentSlide.push(line);
      continue;
    }

    if (!inFence && line.trim() === "---") {
      if (!currentGroup.length && !currentSlide.join("\n").trim()) continue;
      pushGroup();
      continue;
    }
    if (!inFence && line.trim() === "----") {
      if (!currentSlide.join("\n").trim()) continue;
      pushSlide();
      continue;
    }
    currentSlide.push(line);
  }

  pushGroup();
  return groups;
}

function slideTitle(html, fallback) {
  const match = html.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
  return match ? stripHtml(match[1]) || fallback : fallback;
}

function renderSlide(html, title, h, v) {
  return `<section class="slide" data-h="${h}" data-v="${v}" data-title="${escapeHtml(
    title,
  )}" aria-label="${escapeHtml(title)}">
  <div class="slide-inner">
${html}
  </div>
</section>`;
}

function renderDeckBody(groups, md) {
  const slides = [];
  const markup = groups
    .map((group, h) => {
      const rendered = group.map((source, v) => {
        const html = md.render(source);
        const title = slideTitle(html, `第 ${h + 1} 页`);
        slides.push({ h, v, title });
        return renderSlide(html, title, h, v);
      });

      if (rendered.length === 1) return rendered[0];
      return `<section class="stack" data-h="${h}">
${rendered.join("\n")}
</section>`;
    })
    .join("\n");

  return { markup, slides };
}

function deckDocument({ deck, slug, body, slides, assetPrefix }) {
  const title = deck.title || slug;
  const subtitle = deck.subtitle || "";
  const description = deck.description || subtitle || `${title} 幻灯片`;
  const author = deck.author || "";
  const event = deck.event || "";
  const theme = deck.theme || "league";
  const transition = deck.transition || "slide";
  const sectionProgress = slides
    .map(
      (slide) =>
        `<span data-section-h="${slide.h}" data-section-v="${slide.v}" data-section-title="${escapeHtml(
          slide.title,
        )}" role="button" tabindex="0" aria-label="跳转到：${escapeHtml(slide.title)}"></span>`,
    )
    .join("");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="author" content="${escapeHtml(author)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="/slide/${escapeHtml(slug)}/">
  <title>${escapeHtml(title)}</title>
  <link rel="canonical" href="/slide/${escapeHtml(slug)}/">
  <link rel="stylesheet" href="${assetPrefix}deck.css">
</head>
<body class="deck-page theme-${escapeHtml(theme)}" data-transition="${escapeHtml(transition)}">
  <main class="deck-viewport" id="deck-viewport">
    <div class="deck-stage" id="deck-stage">
      <div class="slides" id="slides">
${body}
      </div>
    </div>
  </main>

  <div class="deck-controls" aria-label="幻灯片控制">
    <button type="button" data-nav="prev" aria-label="上一页" title="上一页">‹</button>
    <button type="button" data-nav="next" aria-label="下一页" title="下一页">›</button>
    <button type="button" data-nav="overview" aria-label="幻灯片总览" title="总览 (O)">▦</button>
    <button type="button" data-nav="fullscreen" aria-label="全屏" title="全屏 (F)">⛶</button>
  </div>
  <div class="deck-progress" aria-hidden="true"><span id="progress-bar"></span></div>
  <div class="deck-number" id="slide-number" aria-live="polite"></div>
  <nav class="deck-sections" aria-label="章节">
${sectionProgress}
  </nav>
  <div class="deck-help" id="deck-help" hidden>
    <div class="deck-help-card">
      <h2>快捷键</h2>
      <p><kbd>←</kbd> <kbd>→</kbd> 翻页　<kbd>↑</kbd> <kbd>↓</kbd> 上下页</p>
      <p><kbd>F</kbd> 全屏　<kbd>O</kbd> 总览　<kbd>?</kbd> 帮助</p>
      <button type="button" data-close-help>关闭</button>
    </div>
  </div>
  <div class="deck-overview" id="deck-overview" hidden>
    <div class="deck-overview-head">
      <strong>${escapeHtml(title)}</strong>
      <button type="button" data-close-overview aria-label="关闭总览">×</button>
    </div>
    <div class="deck-overview-grid">
${slides
  .map(
    (slide) =>
      `<button type="button" data-goto-h="${slide.h}" data-goto-v="${slide.v}"><span>${String(
        slide.h + 1,
      ).padStart(2, "0")}.${String(slide.v + 1).padStart(2, "0")}</span>${escapeHtml(
        slide.title,
      )}</button>`,
  )
  .join("\n")}
    </div>
  </div>

  <script>window.SLIDE_DECK = ${JSON.stringify({
    slug,
    title,
    author,
    event,
    slides,
  })};</script>
  <script src="${assetPrefix}deck.js"></script>
</body>
</html>
`;
}

function indexDocument(decks) {
  const cards = decks
    .map(
      (deck) => `<a class="deck-card" href="./${deck.slug}/">
  <span class="deck-card-kicker">${escapeHtml(deck.event || "Slides")}</span>
  <strong>${escapeHtml(deck.title)}</strong>
  <span>${escapeHtml(deck.subtitle || deck.description || "")}</span>
  <small>${escapeHtml(deck.author || "")}</small>
</a>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>幻灯片 | Choimoe</title>
  <link rel="stylesheet" href="./assets/deck.css">
</head>
<body class="deck-index-page">
  <main class="deck-index">
    <header>
      <p>Slides</p>
      <h1>幻灯片</h1>
      <span>Markdown 写成的技术分享。</span>
      <a href="/blog/">返回博客 →</a>
    </header>
    <div class="deck-index-grid">
${cards || '<p class="deck-empty">还没有幻灯片。</p>'}
    </div>
    <footer><a href="/blog/">← 返回博客</a></footer>
  </main>
</body>
</html>
`;
}

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function findDecks() {
  const entries = await fs.readdir(contentRoot, { withFileTypes: true });
  const decks = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const sourceFile = path.join(contentRoot, entry.name, "index.md");
    if (!(await pathExists(sourceFile))) continue;
    const raw = await fs.readFile(sourceFile, "utf8");
    const parsed = matter(raw);
    const slug = String(parsed.data.slug || entry.name);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
      throw new Error(`Invalid slide slug "${slug}" in ${sourceFile}`);
    }
    decks.push({
      dir: path.join(contentRoot, entry.name),
      sourceFile,
      raw,
      data: parsed.data,
      content: parsed.content,
      slug,
    });
  }

  decks.sort((a, b) => String(a.data.title || a.slug).localeCompare(String(b.data.title || b.slug), "zh-CN"));
  return decks;
}

async function copyDeckFiles(deck, target) {
  const entries = await fs.readdir(deck.dir, { withFileTypes: true });
  await fs.mkdir(target, { recursive: true });
  for (const entry of entries) {
    if (entry.name === "index.md" || entry.name === ".DS_Store") continue;
    await fs.cp(path.join(deck.dir, entry.name), path.join(target, entry.name), {
      recursive: true,
    });
  }
}

async function build() {
  if (!(await pathExists(contentRoot))) {
    throw new Error(`Missing slide content directory: ${contentRoot}`);
  }

  await fs.mkdir(outRoot, { recursive: true });
  const outputAssets = path.join(outRoot, "assets");
  await fs.rm(outputAssets, { recursive: true, force: true });
  await fs.cp(assetsRoot, outputAssets, { recursive: true });

  const decks = await findDecks();
  const currentSlugs = new Set(decks.map((deck) => deck.slug));
  const existingEntries = await fs.readdir(outRoot, { withFileTypes: true });
  for (const entry of existingEntries) {
    if (
      entry.isDirectory() &&
      entry.name !== "assets" &&
      !entry.name.startsWith(".") &&
      !currentSlugs.has(entry.name)
    ) {
      await fs.rm(path.join(outRoot, entry.name), { recursive: true, force: true });
    }
  }

  const previousManifest = await readManifest();
  const globalMd5 = await hashGlobalInputs();
  const nextManifest = {
    version: 2,
    globalMd5,
    decks: {},
  };
  const indexEntries = [];

  for (const deck of decks) {
    const targetDir = path.join(outRoot, deck.slug);
    const deckFiles = await listFiles(deck.dir);
    const deckMd5 = await hashFiles(deckFiles, deck.dir);
    const sourceMd5 = md5(`${globalMd5}\n${deck.slug}\n${deckMd5}`);
    const previous = previousManifest.decks?.[deck.slug];
    const targetExists = await pathExists(targetDir);
    const previousOutputMd5 =
      previous && targetExists ? await hashTree(targetDir) : null;
    const canReuse =
      !forceBuild &&
      previous?.sourceMd5 === sourceMd5 &&
      previous?.outputMd5 &&
      previousOutputMd5 === previous.outputMd5;

    let slideCount = previous?.slides || 0;
    let outputMd5 = previous?.outputMd5 || null;
    if (canReuse) {
      console.log(
        `[slide] reuse ${deck.slug} (source md5 ${sourceMd5}, output md5 ${outputMd5})`,
      );
    } else {
      const macros = collectMacros(deck.raw);
      const renderMath = createMathRenderer(macros);
      const md = createMarkdown(renderMath);
      const groups = splitDeck(deck.content);
      if (!groups.length) throw new Error(`No slides found in ${deck.sourceFile}`);
      const { markup, slides } = renderDeckBody(groups, md);
      slideCount = slides.length;
      await fs.rm(targetDir, { recursive: true, force: true });
      await copyDeckFiles(deck, targetDir);
      await fs.writeFile(
        path.join(targetDir, "index.html"),
        deckDocument({
          deck: deck.data,
          slug: deck.slug,
          body: markup,
          slides,
          assetPrefix: "../assets/",
        }),
      );
      outputMd5 = await hashTree(targetDir);
      console.log(
        `[slide] build ${deck.slug} (source md5 ${sourceMd5}, output md5 ${outputMd5})`,
      );
    }

    nextManifest.decks[deck.slug] = {
      sourceMd5,
      outputMd5,
      slides: slideCount,
    };

    indexEntries.push({
      slug: deck.slug,
      title: String(deck.data.title || deck.slug),
      subtitle: String(deck.data.subtitle || ""),
      description: String(deck.data.description || ""),
      author: String(deck.data.author || ""),
      event: String(deck.data.event || ""),
    });
  }

  const indexHtml = indexDocument(indexEntries);
  await fs.writeFile(path.join(outRoot, "index.html"), indexHtml);
  nextManifest.indexMd5 = md5(indexHtml);
  await fs.writeFile(manifestPath, `${JSON.stringify(nextManifest, null, 2)}\n`);
  console.log(`[slide] built ${decks.length} deck(s) into ${path.relative(process.cwd(), outRoot)}`);
}

build().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
