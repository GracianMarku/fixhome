const prefix = "fixhome-shell-";
const version = "v1";
const cacheName = prefix + version;
const directory = `/pwa/${version}/`;
const fallback = directory + "offline.html";
const assets = new Set([
  fallback,
  directory + "icon-192.png",
  directory + "icon-512.png",
  directory + "maskable-512.png",
  directory + "apple-touch-icon.png",
]);

// Only anonymous, versioned files can enter Cache Storage, and only at install time.
async function installShell() {
  const entries = await Promise.all([...assets].map(async path => {
    const response = await fetch(path, { credentials: "omit", redirect: "error", cache: "reload" });
    const policy = response.headers.get("Cache-Control") ?? "";
    const type = path === fallback ? "text/html" : "image/png";
    if (response.status !== 200 || !response.headers.get("Content-Type")?.startsWith(type)
        || !policy.includes("immutable") || /private|no-store|no-cache/i.test(policy)) {
      throw new Error("Invalid public shell asset");
    }
    return { path, response };
  }));
  const cache = await caches.open(cacheName);
  await Promise.all(entries.map(({ path, response }) => cache.put(path, response)));
}

// Let existing tabs finish with their worker before replacing its shell.
self.addEventListener("install", event => event.waitUntil(installShell()));

async function activateShell() {
  const names = await caches.keys();
  const obsolete = names.filter(name => name.startsWith(prefix) && name !== cacheName);
  await Promise.all(obsolete.map(name => caches.delete(name)));
  await self.clients.claim();
}

self.addEventListener("activate", event => event.waitUntil(activateShell()));

// A failed document request gets the same public fallback, never a saved page.
async function navigate(request) {
  try {
    return await fetch(request, { cache: "no-store" });
  } catch {
    const offline = await caches.match(fallback, { cacheName });
    return offline ?? new Response("Nuk keni lidhje me internetin. Provoni përsëri.", {
      status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}

// All other traffic, including APIs, OAuth, RSC and writes, stays with the browser.
self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("Authorization") || request.headers.has("RSC")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (!url.search && assets.has(url.pathname) && request.cache !== "no-store" && request.cache !== "reload") {
    event.respondWith(caches.match(url.pathname, { cacheName }).then(hit => hit ?? fetch(request)));
    return;
  }

  if (request.mode !== "navigate" || request.destination !== "document") return;
  const page = /^\/(?:login|complete-profile|dashboard|profile|notifications|admin\/teams|(?:admin\/)?requests(?:\/\d+)?|requests\/new)?$/;
  if (page.test(url.pathname)) event.respondWith(navigate(request));
});
