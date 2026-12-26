(() => {
  const panel = document.getElementById("comments-panel");
  const template = document.getElementById("annotation-client");
  const settings = (template?.content || document).querySelector("#giscus-client").dataset;
  const widget = panel.querySelector("#paragraph-widget");
  const summary = panel.querySelector("#paragraph-summary");
  const list = panel.querySelector("#paragraph-list");
  const context = panel.querySelector("#paragraph-context");
  const page = location.pathname.slice(1).replace(/\.\w+$/, "") || "index";
  const api = `https://api.github.com/repos/${settings.repo}/discussions`;
  const root = document.querySelector(".single-content, .main > .intro");
  const toolbar = document.getElementById("annotate");
  const blocks = new Map();
  const prefix = `批注 ${page} · `;
  const legacyPrefix = `段落 ${page} · `;
  let frame;
  let lastRefresh = 0;
  let selectionKey;
  let pendingMarks;

  function hashText(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function offset(node, index) {
    const range = document.createRange();
    range.selectNodeContents(root);
    range.setEnd(node, index);
    return range.toString().length;
  }

  // Preserve the old paragraph IDs. New keys store a block-relative start,
  // length and checksum so a changed passage cannot silently move elsewhere.
  function registerBlock(p, tag) {
    const text = p.textContent.trim().replace(/\s+/g, " ");
    if (!text || p.closest("pre, table, .footnotes, .katex, .mermaid")) return;
    const base = tag + hashText(text);
    let key = base;
    for (let i = 2; blocks.has(key); i++) key = base + "-" + i;
    blocks.set(key, { key, p, text });
  }
  root?.querySelectorAll("p").forEach(p => registerBlock(p, ""));
  root?.querySelectorAll("li, h2, h3, h4, h5, h6, figcaption, summary").forEach(p => registerBlock(p, "b-"));

  function resolve(key) {
    const [id, start, length, check] = key.split("_");
    const block = blocks.get(id);
    if (!block) return;
    const order = offset(block.p, 0) + Number(start || 0);
    const text = length ? root.textContent.slice(order, order + Number(length)) : block.p.textContent;
    if (!text || (check && hashText(text) !== check)) return;
    return { order, text, p: block.p };
  }

  function showToolbar() {
    toolbar.hidden = true;
    const selection = window.getSelection();
    if (selection.isCollapsed && pendingMarks) {
      underline(pendingMarks);
      pendingMarks = null;
    }
    if (!root || panel.open || !selection.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    const raw = range.toString();
    const text = raw.trim();
    if (!text) return;
    const start = offset(range.startContainer, range.startOffset) + raw.indexOf(text);
    const block = [...blocks.values()].find(({ p }) =>
      p.contains(range.startContainer) || (range.intersectsNode(p) && p.textContent.trim()));
    if (!block) return;
    const relative = start - offset(block.p, 0);
    if (relative < 0) return;
    selectionKey = [block.key, relative, text.length, hashText(text)].join("_");
    const rects = range.getClientRects();
    const rect = [...rects].find(r => r.bottom > 0 && r.top < innerHeight && r.width);
    if (!rect) return;
    toolbar.hidden = false;
    const x = (rect.left + rect.right - toolbar.offsetWidth) / 2;
    const y = rect.top - toolbar.offsetHeight - 8;
    toolbar.style.left = Math.max(8, Math.min(innerWidth - toolbar.offsetWidth - 8, x)) + "px";
    toolbar.style.top = (y < 8 ? rect.bottom + 8 : y) + "px";
  }

  document.addEventListener("selectionchange", showToolbar);
  window.addEventListener("scroll", () => { if (!toolbar.hidden) showToolbar(); }, { passive: true });
  window.addEventListener("resize", showToolbar);
  toolbar.addEventListener("mousedown", event => event.preventDefault());
  toolbar.addEventListener("click", () => openComments(selectionKey));

  // Work in text nodes so formatting, links and selections across blocks survive.
  function underline(entries) {
    if (!root) return;
    // A slow discussion request must not replace text under a live selection.
    if (!window.getSelection().isCollapsed) {
      pendingMarks = entries;
      return;
    }
    root.querySelectorAll(".annotation-mark").forEach(mark => mark.replaceWith(...mark.childNodes));
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let pos = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.data.trim() && !node.parentElement.closest("pre, button, .katex, .mermaid, script, style, svg")) {
        nodes.push({ node, start: pos, end: pos + node.length });
      }
      pos += node.length;
    }
    // Split at every boundary. Prefer the most specific thread in overlaps.
    entries.sort((a, b) => a[1].text.length - b[1].text.length);
    const focusable = new Set();
    for (const { node, start, end } of nodes) {
      const matches = entries.filter(([, s]) => s.order < end && s.order + s.text.length > start);
      if (!matches.length) continue;
      const cuts = new Set([start, end]);
      for (const [, s] of matches) {
        cuts.add(Math.max(start, s.order));
        cuts.add(Math.min(end, s.order + s.text.length));
      }
      const points = [...cuts].sort((a, b) => a - b);
      const fragment = document.createDocumentFragment();
      for (let i = 1; i < points.length; i++) {
        const left = points[i - 1];
        const value = node.data.slice(left - start, points[i] - start);
        const match = matches.find(([, s]) => s.order <= left && s.order + s.text.length > left);
        if (!match) {
          fragment.append(value);
          continue;
        }
        const mark = document.createElement("span");
        mark.className = "annotation-mark";
        mark.dataset.key = match[0];
        mark.title = "查看批注";
        if (!node.parentElement.closest("a")) {
          mark.setAttribute("role", "button");
          mark.setAttribute("aria-haspopup", "dialog");
          if (!focusable.has(match[0])) mark.tabIndex = 0;
          focusable.add(match[0]);
        }
        mark.textContent = value;
        fragment.append(mark);
      }
      node.replaceWith(fragment);
    }
  }

  root?.addEventListener("keydown", event => {
    if (event.target.matches(".annotation-mark") && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      openComments(event.target.dataset.key);
    }
  });

  root?.addEventListener("click", event => {
    const mark = event.target.closest(".annotation-mark");
    if (!mark || !window.getSelection().isCollapsed || event.ctrlKey || event.metaKey) return;
    // Preserve normal link navigation when another part of this quote is clickable.
    if (mark.closest("a") && root.querySelector(`.annotation-mark[tabindex][data-key="${mark.dataset.key}"]`)) return;
    event.preventDefault();
    openComments(mark.dataset.key);
  });

  function link(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "thread-link";
    button.textContent = label;
    button.onclick = action;
    return button;
  }

  async function getPage(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }

  // Fetch previews only for groups visible in the drawer.
  const previews = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      previews.unobserve(target);
      getPage(api + "/" + target.dataset.number + "/comments?per_page=3")
        .then(comments => {
          target.replaceChildren();
          for (const comment of comments) {
            const row = document.createElement("div");
            row.textContent = (comment.user?.login || "匿名") + " · " + comment.body;
            target.append(row);
          }
        }).catch(() => { target.textContent = "打开讨论查看评论"; });
    }
  }, { root: panel.querySelector(".comments-body") });

  function renderThread([key, discussion]) {
    const source = resolve(key);
    const group = document.createElement("div");
    group.className = "thread-group";
    const quote = document.createElement("blockquote");
    quote.textContent = source?.text || "原文已修改或移除";
    group.append(quote);
    if (source) {
      group.append(link("定位原文", () => {
        panel.close();
        for (let el = source.p.parentElement; el; el = el.parentElement) {
          if (el.tagName === "DETAILS") el.open = true;
        }
        const mark = root.querySelector(`[data-key="${key}"]`);
        (mark || source.p).scrollIntoView({ block: "center" });
        mark?.animate([{ background: "#ebbb5677" }, { background: "transparent" }], 1800);
      }));
    }
    group.append(link(`查看讨论（${discussion.comments}）`, () => openComments(key)));
    const preview = document.createElement("div");
    preview.className = "thread-preview";
    preview.dataset.number = discussion.number;
    preview.textContent = "正在加载…";
    group.append(preview);
    list.append(group);
    previews.observe(preview);
  }

  async function refreshSummary() {
    if (Date.now() - lastRefresh < 30000) return;
    lastRefresh = Date.now();
    if (!list.children.length) list.textContent = "正在加载批注…";
    const threads = new Map();
    try {
      for (let n = 1; ; n++) {
        const discussions = await getPage(api + "?per_page=100&page=" + n);
        for (const d of discussions) {
          if (d.category.node_id !== settings.categoryId || !d.comments) continue;
          const label = [prefix, legacyPrefix].find(label => d.title.startsWith(label));
          if (!label) continue;
          const key = d.title.slice(label.length);
          if (/^(?:b-)?[a-z0-9]+(?:-\d+)?(?:_\d+_\d+_[a-z0-9]+)?$/.test(key)) threads.set(key, d);
        }
        if (discussions.length < 100) break;
      }
      previews.disconnect();
      list.replaceChildren();
      const sources = new Map([...threads.keys()].map(key => [key, resolve(key)]));
      const order = key => sources.get(key)?.order ?? Infinity;
      [...threads].sort(([a], [b]) => order(a) - order(b)).forEach(renderThread);
      underline([...sources].filter(([, source]) => source));
      const hint = document.querySelector(".annotation-hint button");
      if (hint) hint.textContent = threads.size
        ? `查看全部批注（${threads.size}）` : "查看全部批注";
      if (!threads.size) list.textContent = "暂无批注，选中正文中的文字即可添加。";
    } catch {
      lastRefresh = 0;
      if (!list.children.length) list.textContent = "暂时无法加载批注，请稍后重试。";
    }
  }

  function openComments(key = "") {
    const source = resolve(key);
    toolbar.hidden = true;
    window.getSelection().removeAllRanges();
    root?.querySelectorAll(".annotation-mark").forEach(mark => {
      mark.classList.toggle("is-active", mark.dataset.key === key);
    });
    if (!panel.open) panel.showModal();
    panel.querySelector(".comments-body").scrollTop = 0;
    summary.hidden = !!key;
    context.hidden = !key;
    context.querySelector("blockquote").textContent = source?.text || "原文已修改或移除";
    if (!key) {
      refreshSummary();
      return;
    }

    const term = (key.includes("_") ? prefix : legacyPrefix) + key;
    // Home has no page discussion. Bootstrap Giscus directly into the first annotation.
    if (template && !frame) {
      const pending = widget.querySelector("script");
      if (pending) {
        pending.dataset.term = term;
        widget.querySelector(".giscus").id = "paragraph-" + key;
        return;
      }
      const client = document.importNode(template.content, true).querySelector("script");
      client.dataset.mapping = "specific";
      client.dataset.emitMetadata = "1";
      const mount = document.createElement("div");
      mount.className = "giscus";
      mount.textContent = "正在加载批注…";
      widget.replaceChildren(mount);
      client.onload = () => {
        frame = mount.querySelector("iframe");
        if (frame) frame.title = "批注";
      };
      client.onerror = () => { widget.textContent = "批注加载失败，请稍后重试。"; };
      client.dataset.term = term;
      mount.id = "paragraph-" + key;
      widget.append(client);
      return;
    }

    const pageFrame = template ? frame : document.querySelector("#giscus-comments iframe");
    if (!pageFrame) {
      widget.textContent = "评论加载失败，请刷新页面后重试。";
      return;
    }
    const url = new URL(pageFrame.src);
    url.searchParams.set("term", term);
    if (source) url.searchParams.set("description", source.text.slice(0, 240));
    url.searchParams.set("origin", location.origin + location.pathname + "#paragraph-" + key);
    url.searchParams.set("emitMetadata", "1");
    if (template) {
      if (new URL(frame.src).searchParams.get("term") !== term) frame.src = url.href;
      return;
    }
    if (frame?.src === url.href) return;
    frame = document.createElement("iframe");
    frame.className = "giscus-frame";
    frame.title = "批注";
    frame.allow = "clipboard-write";
    frame.src = url.href;
    widget.replaceChildren(frame);
  }

  // Giscus's client listens to all widget resize messages on the page.
  // Route paragraph sizes exclusively to the drawer.
  window.addEventListener("message", event => {
    if (!frame || event.origin !== "https://giscus.app" || event.source !== frame.contentWindow) return;
    const data = event.data?.giscus;
    if (data?.resizeHeight) {
      event.stopImmediatePropagation();
      frame.style.height = data.resizeHeight + "px";
    }
    if (data?.discussion) {
      lastRefresh = 0;
    }
  }, true);

  panel.addEventListener("close", () => {
    root?.querySelectorAll(".annotation-mark.is-active").forEach(mark => mark.classList.remove("is-active"));
    refreshSummary();
  });
  refreshSummary();

  document.querySelectorAll('[aria-controls="comments-panel"], #paragraph-context button').forEach(button => {
    button.addEventListener("click", () => openComments());
  });
  panel.addEventListener("click", event => {
    if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) panel.close();
  });
  const target = location.hash.match(/^#paragraph-([a-z0-9_-]+)$/);
  // Read the return fragment before Giscus cleans up the OAuth URL.
  if (target) document.addEventListener("DOMContentLoaded", () => openComments(target[1]));
})();
