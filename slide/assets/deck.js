(() => {
  const slidesRoot = document.getElementById("slides");
  const stage = document.getElementById("deck-stage");
  const progress = document.getElementById("progress-bar");
  const number = document.getElementById("slide-number");
  const overview = document.getElementById("deck-overview");
  const help = document.getElementById("deck-help");
  const sections = [...document.querySelectorAll(".deck-sections [data-section-h]")];
  if (!slidesRoot || !stage) return;

  const deck = window.SLIDE_DECK || {};
  const topLevel = [...slidesRoot.children].filter(
    (element) => element.classList.contains("stack") || element.classList.contains("slide"),
  );
  const stacks = topLevel.map((element) => {
    if (element.classList.contains("slide")) return [element];
    return [...element.children].filter((child) => child.classList.contains("slide"));
  });
  const totalSlides = stacks.reduce((total, stack) => total + stack.length, 0);

  let h = 0;
  let v = 0;
  let fragment = -1;
  let fragmentExplicit = false;
  let syncingHash = false;

  const currentSlide = () => stacks[h]?.[v];
  const fragmentsOf = (slide) => [...(slide?.querySelectorAll(".fragment") || [])];

  function slideIndex() {
    let index = v;
    for (let i = 0; i < h; i += 1) index += stacks[i].length;
    return index;
  }

  function clampPosition(nextH, nextV, nextFragment = -1) {
    const nextStacks = Math.max(0, Math.min(nextH, stacks.length - 1));
    const nextVertical = Math.max(0, Math.min(nextV, stacks[nextStacks].length - 1));
    const fragments = fragmentsOf(stacks[nextStacks][nextVertical]);
    return {
      h: nextStacks,
      v: nextVertical,
      f: Math.max(-1, Math.min(nextFragment, fragments.length - 1)),
    };
  }

  function updateHash() {
    const hash = `#/${h + 1}/${v + 1}/${fragmentExplicit ? fragment + 1 : 0}`;
    if (window.location.hash === hash) return;
    syncingHash = true;
    history.replaceState(null, "", hash);
    requestAnimationFrame(() => {
      syncingHash = false;
    });
  }

  function applyFragmentState(slide) {
    fragmentsOf(slide).forEach((element, index) => {
      element.classList.toggle("visible", index <= fragment);
      element.classList.toggle("current-fragment", index === fragment);
    });
  }

  function render() {
    const position = clampPosition(h, v, fragment);
    h = position.h;
    v = position.v;
    fragment = position.f;
    fragmentExplicit =
      fragmentExplicit && fragment >= 0 && fragmentsOf(stacks[h][v]).length > 0;

    topLevel.forEach((element, stackIndex) => {
      element.classList.toggle("is-active-stack", stackIndex === h);
      element.classList.toggle("is-past-stack", stackIndex < h);
      element.classList.toggle("is-future-stack", stackIndex > h);
    });

    stacks.forEach((stack, stackIndex) => {
      stack.forEach((slide, verticalIndex) => {
        const active = stackIndex === h && verticalIndex === v;
        slide.classList.toggle("active", active);
        slide.classList.toggle(
          "is-past",
          stackIndex < h || (stackIndex === h && verticalIndex < v),
        );
        slide.classList.toggle(
          "is-future",
          stackIndex > h || (stackIndex === h && verticalIndex > v),
        );
        slide.setAttribute("aria-hidden", active ? "false" : "true");
        if (active) applyFragmentState(slide);
      });
    });
    sections.forEach((element) => {
      const sectionH = Number(element.dataset.sectionH);
      const sectionV = Number(element.dataset.sectionV);
      element.classList.toggle(
        "active",
        sectionH === h && sectionV === v,
      );
    });

    const slide = currentSlide();
    fitSlideContent(slide);
    if (fragmentExplicit) applyFragmentState(slide);

    const index = slideIndex();
    progress.style.width = `${totalSlides <= 1 ? 100 : (index / (totalSlides - 1)) * 100}%`;
    const horizontalNumber = String(h + 1).padStart(2, "0");
    const verticalNumber = String(v + 1).padStart(2, "0");
    const fragmentCount = fragmentsOf(slide).length;
    const fragmentLabel =
      fragmentCount > 0 && fragmentExplicit ? ` · ${Math.max(fragment + 1, 0)}/${fragmentCount}` : "";
    number.textContent =
      stacks[h].length > 1
        ? `${horizontalNumber}.${verticalNumber}${fragmentLabel}`
        : `${horizontalNumber}${fragmentLabel}`;
    number.title = `${index + 1} / ${totalSlides}`;
    if (deck.title) {
      const pageTitle = slide?.dataset.title;
      document.title = pageTitle ? `${pageTitle} | ${deck.title}` : deck.title;
    }
    updateHash();
  }

  function fitSlideContent(slide) {
    const inner = slide?.querySelector(".slide-inner");
    if (!inner) return;
    inner.style.removeProperty("zoom");
    const measuredFragments = fragmentsOf(slide);
    const visibleFragments = measuredFragments.map((element) =>
      element.classList.contains("visible"),
    );
    measuredFragments.forEach((element) => {
      element.style.visibility = "hidden";
      element.style.opacity = "1";
      element.style.transform = "none";
    });
    const availableHeight = slide.offsetHeight - 172;
    const contentHeight = [...inner.children]
      .filter((element) => getComputedStyle(element).display !== "none")
      .reduce((height, element) => height + element.offsetHeight, 0);
    measuredFragments.forEach((element) => {
      element.style.removeProperty("visibility");
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
    });
    visibleFragments.forEach((visible, index) => {
      measuredFragments[index].classList.toggle("visible", visible);
    });
    if (contentHeight <= availableHeight || contentHeight === 0) return;
    const scale = Math.max(0.64, availableHeight / contentHeight);
    const fittedScale = Math.max(0.64, Math.min(1, scale)).toFixed(4);
    inner.style.zoom = fittedScale;
    inner.style.setProperty("--content-scale", fittedScale);
  }

  function next() {
    const activeSlide = currentSlide();
    const fragments = fragmentsOf(activeSlide);
    if (fragment >= fragments.length - 1) fragmentExplicit = false;
    if (fragment < fragments.length - 1) {
      fragment += 1;
      fragmentExplicit = true;
      render();
      applyFragmentState(activeSlide);
      return;
    }
    if (v < stacks[h].length - 1) {
      v += 1;
      fragment = -1;
      fragmentExplicit = false;
      render();
      return;
    }
    if (h < stacks.length - 1) {
      h += 1;
      v = 0;
      fragment = -1;
      fragmentExplicit = false;
      render();
    }
  }

  function prev() {
    if (fragment >= 0) {
      const activeSlide = currentSlide();
      fragment -= 1;
      fragmentExplicit = true;
      render();
      applyFragmentState(activeSlide);
      return;
    }
    if (v > 0) {
      v -= 1;
      fragment = fragmentsOf(currentSlide()).length - 1;
      fragmentExplicit = fragment >= 0;
      render();
      return;
    }
    if (h > 0) {
      h -= 1;
      v = stacks[h].length - 1;
      fragment = fragmentsOf(currentSlide()).length - 1;
      fragmentExplicit = fragment >= 0;
      render();
    }
  }

  function showPage(nextH, nextV) {
    const next = clampPosition(nextH, nextV, -1);
    h = next.h;
    v = next.v;
    fragment = fragmentsOf(stacks[h][v]).length - 1;
    fragmentExplicit = fragment >= 0;
    render();
  }

  function nextPage() {
    if (v < stacks[h].length - 1) {
      showPage(h, v + 1);
    } else if (h < stacks.length - 1) {
      showPage(h + 1, 0);
    }
  }

  function prevPage() {
    if (v > 0) {
      showPage(h, v - 1);
    } else if (h > 0) {
      showPage(h - 1, stacks[h - 1].length - 1);
    }
  }

  function goTo(nextH, nextV, nextFragment = -1, explicitFragment = nextFragment >= 0) {
    const next = clampPosition(nextH, nextV, nextFragment);
    h = next.h;
    v = next.v;
    fragment = next.f;
    fragmentExplicit = explicitFragment;
    render();
  }

  function parseHash() {
    const match = window.location.hash.match(/^#\/(\d+)(?:\/(\d+))?(?:\/(\d+))?/);
    if (!match) return null;
    const rawFragment = match[3] === undefined ? null : Number.parseInt(match[3], 10);
    const fragmentValue =
      rawFragment === null || rawFragment === 0 ? undefined : rawFragment - 1;
    return {
      h: Number.parseInt(match[1], 10) - 1,
      v: Number.parseInt(match[2] || "1", 10) - 1,
      fragment: fragmentValue,
      explicitFragment: rawFragment !== null && rawFragment > 0,
    };
  }

  function fitStage() {
    const scale = Math.min(window.innerWidth / 960, window.innerHeight / 700);
    stage.style.setProperty("--stage-scale", String(scale));
    const activeSlide = currentSlide();
    if (activeSlide) fitSlideContent(activeSlide);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.();
    }
  }

  function showOverview(show) {
    overview.hidden = !show;
    if (show) overview.querySelector("button")?.focus();
  }

  function showHelp(show) {
    help.hidden = !show;
    if (show) help.querySelector("button")?.focus();
  }

  document.querySelector('[data-nav="next"]')?.addEventListener("click", next);
  document.querySelector('[data-nav="prev"]')?.addEventListener("click", prev);
  document.querySelector('[data-nav="down"]')?.addEventListener("click", nextPage);
  document.querySelector('[data-nav="up"]')?.addEventListener("click", prevPage);
  document.querySelector('[data-nav="fullscreen"]')?.addEventListener("click", toggleFullscreen);
  document.querySelector('[data-nav="overview"]')?.addEventListener("click", () => showOverview(true));
  document.querySelector("[data-close-overview]")?.addEventListener("click", () => showOverview(false));
  document.querySelector("[data-close-help]")?.addEventListener("click", () => showHelp(false));

  overview?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-goto-h]");
    if (!button) return;
    const nextH = Number(button.dataset.gotoH);
    const nextV = Number(button.dataset.gotoV);
    const target = stacks[nextH]?.[nextV];
    goTo(nextH, nextV, fragmentsOf(target).length - 1, false);
    showOverview(false);
  });

  sections.forEach((element) => {
    const activate = () => {
      const targetH = Number(element.dataset.sectionH);
      const targetV = Number(element.dataset.sectionV);
      const target = stacks[targetH]?.[targetV];
      goTo(targetH, targetV, fragmentsOf(target).length - 1, false);
    };
    element.addEventListener("click", activate);
    element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.matches("input, textarea, select")) return;
    const key = event.key;
    if (key === "ArrowRight" || key === " ") {
      event.preventDefault();
      next();
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      prev();
    } else if (key === "ArrowDown" || key === "PageDown") {
      event.preventDefault();
      nextPage();
    } else if (key === "ArrowUp" || key === "PageUp") {
      event.preventDefault();
      prevPage();
    } else if (key === "Home") {
      event.preventDefault();
      goTo(0, 0);
    } else if (key === "End") {
      event.preventDefault();
      goTo(stacks.length - 1, stacks.at(-1).length - 1);
    } else if (key === "f" || key === "F") {
      toggleFullscreen();
    } else if (key === "o" || key === "O") {
      showOverview(overview.hidden);
    } else if (key === "?" || (key === "/" && event.shiftKey)) {
      showHelp(help.hidden);
    } else if (key === "Escape") {
      showOverview(false);
      showHelp(false);
    }
  });

  window.addEventListener("hashchange", () => {
    if (syncingHash) return;
    const position = parseHash();
    if (!position) return;
    const nextStack = stacks[Math.max(0, Math.min(position.h, stacks.length - 1))];
    const nextV = Math.max(0, Math.min(position.v, (nextStack?.length || 1) - 1));
    const target = nextStack?.[nextV];
    goTo(
      position.h,
      position.v,
      position.fragment === undefined ? fragmentsOf(target).length - 1 : position.fragment,
      position.explicitFragment,
    );
  });

  window.addEventListener("resize", fitStage);
  fitStage();

  let touchStart = null;
  document.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1) return;
      touchStart = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
      };
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    (event) => {
      if (!touchStart || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touchStart.x;
      const dy = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 45) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) next();
        else prev();
      } else if (dy < 0) {
        nextPage();
      } else {
        prevPage();
      }
    },
    { passive: true },
  );

  const initial = parseHash();
  if (initial) {
    const initialStack = stacks[Math.max(0, Math.min(initial.h, stacks.length - 1))];
    const initialVertical = Math.max(
      0,
      Math.min(initial.v, (initialStack?.length || 1) - 1),
    );
    const position = clampPosition(
      initial.h,
      initial.v,
      initial.fragment === undefined
        ? fragmentsOf(initialStack?.[initialVertical]).length - 1
        : initial.fragment,
    );
    h = position.h;
    v = position.v;
    fragment = position.f;
    fragmentExplicit = initial.explicitFragment;
  }
  render();
})();
