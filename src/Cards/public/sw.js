// Snappy Cards service worker (#20): the app keeps working without a network.
//
// - Pages: from the network first, so a new version arrives at once; the
//   cached copy when offline. A page is kept without its query string; the
//   card itself is after the "#", which never reaches a worker, so it is never
//   stored.
// - Files with a hash in their name and the built-in images never change:
//   from the cache first.
// - Only files of this site are cached; images on other hosts are left alone.
// - Nothing is downloaded just for the cache. The first visit loads its files
//   before this worker runs; the page then names them once, and they are kept
//   from the browser's own cache. So a card is offline from its first visit.

const CACHE = "snappy-cards-v2";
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

/** Files with a hash in their name and the built-in images never change */
const isImmutable = (url) =>
    url.pathname.includes("/assets/") || url.pathname.includes("/images/snappy/");

// A cached copy fits whatever headers the request has, as the files never vary
const MATCH = { ignoreVary: true };

/** Where a file is kept: its address without query string and fragment */
const keyOf = (link) => {
    const url = new URL(link, self.location.href);
    return `${url.origin}${url.pathname}`;
};

const networkFirst = async (request) => {
    try {
        const response = await fetch(request);
        await put(keyOf(request.url), response.clone());
        return response;
    } catch (error) {
        const cached = await caches.match(request, { ...MATCH, ignoreSearch: true });
        if (cached) {
            return cached;
        }
        throw error;
    }
};

const cacheFirst = async (request) => {
    const cached = await caches.match(request, MATCH);
    if (cached) {
        return cached;
    }
    const response = await fetch(request);
    await put(request, response.clone());
    return response;
};

// The files of the first visit, named by the page once this worker runs. Files
// that never change come from the browser's cache, nothing is downloaded a
// second time; the page itself is checked with the server, so it is current.
self.addEventListener("message", (event) => {
    const urls = event.data?.type === "keep" ? event.data.urls : undefined;
    if (!Array.isArray(urls)) {
        return;
    }
    const keep = async (link) => {
        const url = new URL(keyOf(link));
        if (url.origin !== self.location.origin || (await caches.match(url.href, MATCH))) {
            return;
        }
        try {
            const cache = isImmutable(url) ? "force-cache" : "no-cache";
            await put(url.href, await fetch(url.href, { cache }));
        } catch {
            // Offline or gone: the next visit keeps it
        }
    };
    event.waitUntil(Promise.all(urls.filter((link) => typeof link === "string").map(keep)));
});

self.addEventListener("fetch", (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin) {
        return;
    }
    event.respondWith(isImmutable(url) ? cacheFirst(request) : networkFirst(request));
});
