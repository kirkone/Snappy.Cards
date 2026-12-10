// Snappy Cards service worker (#20): the app keeps working without a network.
//
// - Pages: from the network first, so a new version arrives at once; the
//   cached copy when offline. The card itself is in the link, never stored.
// - Files with a hash in their name and the built-in images never change:
//   from the cache first.
// - Only files of this site are cached; images on other hosts are left alone.
// - Nothing is fetched just for the cache: only what a page asks for anyway is
//   kept. The first visit is not offline yet; every visit after it, and every
//   start of the installed app, is.

const CACHE = "snappy-cards-v1";
/** Old hashed files go once the cache holds more than this */
const MAX_ENTRIES = 120;

self.addEventListener("install", (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
            )
            .then(() => self.clients.claim()),
    );
});

const trim = async (cache) => {
    const keys = await cache.keys();
    // Keys come in the order they were added: the oldest go first
    await Promise.all(
        keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((key) => cache.delete(key)),
    );
};

const put = async (request, response) => {
    if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE);
        await cache.put(request, response);
        await trim(cache);
    }
};

const networkFirst = async (request) => {
    try {
        const response = await fetch(request);
        await put(request, response.clone());
        return response;
    } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) {
            return cached;
        }
        throw error;
    }
};

const cacheFirst = async (request) => {
    const cached = await caches.match(request);
    if (cached) {
        return cached;
    }
    const response = await fetch(request);
    await put(request, response.clone());
    return response;
};

self.addEventListener("fetch", (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin) {
        return;
    }
    const immutable = url.pathname.includes("/assets/") || url.pathname.includes("/images/snappy/");
    event.respondWith(immutable ? cacheFirst(request) : networkFirst(request));
});
