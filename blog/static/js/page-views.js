(() => {
  const counter = document.querySelector("[data-page-views-endpoint]");
  if (!counter) return;

  const output = counter.querySelector("[data-page-views-count]");
  const endpoint = counter.dataset.pageViewsEndpoint;
  const path = window.location.pathname;
  if (!output || !endpoint || !path) return;

  const requestURL = `${endpoint}/${encodeURIComponent(path)}.json`;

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
})();
