(() => {
  const counter = document.querySelector("[data-page-views-endpoint]");
  if (!counter) return;

  const output = counter.querySelector("[data-page-views-count]");
  const endpoint = counter.dataset.pageViewsEndpoint;
  const path = window.location.pathname;
  if (!output || !endpoint || !path) return;

  // Use GoatCounter's documented range/style parameters. Unlike an arbitrary
  // query string, these produce a fresh cache key instead of a four-hour-old
  // zero for a page's first visit.
  const requestURL = `${endpoint}/${encodeURIComponent(path)}.json?start=1970-01-01&style=${Date.now()}`;

  const loadCount = () =>
    fetch(requestURL, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
    .then((response) => {
      if (!response.ok) throw new Error(`Page-view request failed: ${response.status}`);
      return response.json();
    })
    .then(({ count }) => {
      if (typeof count !== "string" || !/^\d[\d,.\s]*$/.test(count.trim())) return;

      const formattedCount = count.trim();
      const label = formattedCount === "1" ? "view" : "views";
      output.textContent = `${formattedCount} ${label}`;
      counter.hidden = false;
    })
    .catch(() => {
      // Keep the counter hidden when GoatCounter is unavailable.
    });

  // Let the page-view beacon run first so a brand-new article can show its
  // initial count on the first visit.
  if (document.readyState === "complete") setTimeout(loadCount, 300);
  else window.addEventListener("load", () => setTimeout(loadCount, 300), { once: true });
})();
