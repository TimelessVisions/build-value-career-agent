const CACHE = "build-value-command-v15";
const CORE = ["agent.html", "agent-styles.css?v=20260731-15", "command-loader.js?v=20260731-15", "job-agent.js?v=20260731-15", "job-core.js?v=20260731-14", "portfolio.html", "favicon.svg", "manifest.webmanifest"];

self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && !event.request.url.includes("/api/")) caches.open(CACHE).then(cache => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === "navigate" ? caches.match("agent.html") : Response.error()))));
});

self.addEventListener("push", event => {
  let message = { title: "Build Value needs your attention", body: "Open the command center for the next action.", url: "agent.html", tag: "build-value-attention" };
  try { message = { ...message, ...event.data.json() }; } catch { /* Use the safe default. */ }
  const text = (value, fallback, limit) => typeof value === "string" ? value.slice(0, limit) : fallback;
  let url = "agent.html";
  try {
    const candidate = new URL(message.url, self.registration.scope);
    if (candidate.origin === location.origin && candidate.href.startsWith(self.registration.scope)) url = candidate.href;
  } catch { /* Keep the scoped command-center URL. */ }
  event.waitUntil(self.registration.showNotification(text(message.title, "Build Value needs your attention", 80), { body: text(message.body, "Open the command center for the next action.", 180), tag: text(message.tag, "build-value-attention", 120), data: { url }, icon: "favicon.svg", badge: "favicon.svg" }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
    const existing = clients.find(client => client.url.includes("agent.html"));
    return existing ? existing.focus() : self.clients.openWindow(event.notification.data?.url || "agent.html");
  }));
});
