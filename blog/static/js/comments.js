(() => {
  const panel = document.getElementById("comments-panel");
  const settings = document.getElementById("giscus-client").dataset;
  const widget = panel.querySelector("#paragraph-widget");
  const summary = panel.querySelector("#paragraph-summary");
  const list = panel.querySelector("#paragraph-list");
  const context = panel.querySelector("#paragraph-context");
  const page = location.pathname.slice(1).replace(/\.\w+$/, "") || "index";
  const api = `https://api.github.com/repos/${settings.repo}/discussions`;
  const paragraphs = new Map();
  const prefix = `段落 ${page} · `;
  let frame;
  let lastRefresh = 0;

  // Keep identifiers stable when unrelated paragraphs move.
  function paragraphKey(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    }
    const base = (hash >>> 0).toString(36);
    let key = base;
    for (let i = 2; paragraphs.has(key); i++) key = base + "-" + i;
    return key;
  }

  document.querySelectorAll(".single-content p, .main > .intro p").forEach(p => {
    if (p.closest("pre, table, .footnotes, .katex, .mermaid")) return;
    const text = p.textContent.trim().replace(/\s+/g, " ");
    if (!text) return;
    const key = paragraphKey(text);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "paragraph-comment";
    button.title = "评论此段";
    button.setAttribute("aria-label", "评论此段");
    button.setAttribute("aria-haspopup", "dialog");
    button.append(document.querySelector(".comments-toggle svg").cloneNode(true));
    button.addEventListener("click", () => openComments(key));
    p.classList.add("commentable");
    p.append(button);
    paragraphs.set(key, { p, text, button, order: paragraphs.size });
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
    const source = paragraphs.get(key);
    const group = document.createElement("div");
    group.className = "thread-group";
    const quote = document.createElement("blockquote");
    quote.textContent = source?.text || "原段落已修改或移除";
    group.append(quote);
    if (source) {
      source.p.classList.add("has-comments");
      source.button.dataset.count = discussion.comments;
      source.button.title = discussion.comments + " 条评论";
      source.button.setAttribute("aria-label", source.button.title);
      group.append(link("定位原文", () => {
        panel.close();
        for (let el = source.p.parentElement; el; el = el.parentElement) {
          if (el.tagName === "DETAILS") el.open = true;
        }
        source.p.scrollIntoView({ block: "center" });
        source.button.focus({ preventScroll: true });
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
    if (!list.children.length) list.textContent = "正在加载段落评论…";
    const threads = new Map();
    try {
      for (let n = 1; ; n++) {
        const discussions = await getPage(api + "?per_page=100&page=" + n);
        for (const d of discussions) {
          if (d.category.node_id !== settings.categoryId || !d.title.startsWith(prefix) || !d.comments) continue;
          const key = d.title.slice(prefix.length);
          if (/^[a-z0-9]+(-\d+)?$/.test(key)) threads.set(key, d);
        }
        if (discussions.length < 100) break;
      }
      previews.disconnect();
      list.replaceChildren();
      for (const { p, button } of paragraphs.values()) {
        p.classList.remove("has-comments");
        delete button.dataset.count;
        button.setAttribute("aria-label", "评论此段");
        button.title = "评论此段";
      }
      const order = key => paragraphs.get(key)?.order ?? Infinity;
      [...threads].sort(([a], [b]) => order(a) - order(b)).forEach(renderThread);
      if (!threads.size) list.textContent = "暂无段落评论，点击段落旁的气泡即可评论。";
    } catch {
      lastRefresh = 0;
      if (!list.children.length) list.textContent = "暂时无法汇总评论，仍可点击段落旁的气泡查看。";
    }
  }

  function openComments(key = "") {
    const source = paragraphs.get(key);
    if (!panel.open) panel.showModal();
    panel.querySelector(".comments-body").scrollTop = 0;
    summary.hidden = !!key;
    context.hidden = !key;
    context.querySelector("blockquote").textContent = source?.text || "原段落已修改或移除";
    if (!key) {
      refreshSummary();
      return;
    }

    // Share the client configuration and login, keeping the page widget intact.
    const pageFrame = document.querySelector("#giscus-comments iframe");
    if (!pageFrame) {
      widget.textContent = "评论加载失败，请刷新页面后重试。";
      return;
    }
    const url = new URL(pageFrame.src);
    url.searchParams.set("term", prefix + key);
    url.searchParams.set("origin", location.origin + location.pathname + "#paragraph-" + key);
    url.searchParams.set("emitMetadata", "1");
    if (frame?.src === url.href) return;
    frame = document.createElement("iframe");
    frame.className = "giscus-frame";
    frame.title = "段落评论";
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

  panel.addEventListener("close", refreshSummary);
  refreshSummary();

  document.querySelectorAll('[aria-controls="comments-panel"], #paragraph-context button').forEach(button => {
    button.addEventListener("click", () => openComments());
  });
  panel.addEventListener("click", event => {
    if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) panel.close();
  });
  const target = location.hash.match(/^#paragraph-([a-z0-9]+(?:-\d+)?)$/);
  // Read the return fragment before Giscus cleans up the OAuth URL.
  if (target) document.addEventListener("DOMContentLoaded", () => openComments(target[1]));
})();
