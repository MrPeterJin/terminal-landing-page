// Loaded by the generated service worker. When a new version takes over, the
// tabs still showing the old one (pages the previous worker controlled) are
// reloaded, so nobody is left on a cached copy of an earlier site. A first
// visit has no controlled tab, so it is never reloaded.
self.addEventListener("activate", event => {
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then(stale =>
      self.clients.claim().then(() => {
        // Not awaited: the reloads are fetched through this worker, which
        // only answers once activation, this promise, has finished.
        stale.forEach(client => client.navigate(client.url).catch(() => null));
      })
    )
  );
});
