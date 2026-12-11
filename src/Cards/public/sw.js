// Snappy Cards service worker (#20): the app keeps working without a network.
//
// - Pages: from the network first, so a new version arrives at once; the
//   cached copy when offline. A page is kept without its query string; the
//   card itself is after the "#", which never reaches a worker, so it is never
//   stored.
// - Files with a hash in their name and the built-in images never change:
//   from the cache first.
// - Only files of this site are cached; images on other hosts are left alone.
// - The app and the built-in images have caches of their own: browsing the
//   images never pushes the app out. Both are named after this worker's
//   folder, so another app on the same site, or a second Snappy Cards in
//   another folder, keeps its caches.
// - Nothing is downloaded just for the cache. The first visit loads its files
//   before this worker runs; the page then names them once, and they are kept
//   from the browser's own cache. So a card is offline from its first visit.

const PREFIX = "snappy-cards-";
const SCOPE = self.registration.scope;
const APP = `${PREFIX}v3-app ${SCOPE}`;
const IMAGES = `${PREFIX}v3-images ${SCOPE}`;
/** How many files each cache keeps; the oldest go first */
const LIMITS = { [APP]: 120, [IMAGES]: 200 };

/** A cache of this app in this folder that is not current, or one from before caches had a folder */
const isOutdated = (key) =>
    key.startsWith(PREFIX) &&
    key !== APP &&
    key !== IMAGES &&
    (key.endsWith(` ${SCOPE}`) || !key.includes(" "));

self.addEventListener("install", (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter(isOutdated).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    );
});

const trim = async (cache, limit) => {
    const keys = await cache.keys();
    // Keys come in the order they were added: the oldest go first
    await Promise.all(
        keys.slice(0, Math.max(0, keys.length - limit)).map((key) => cache.delete(key)),
    );
};

/** The built-in images, in every size */
const isImage = (url) => new URL(url, self.location.href).pathname.includes("/images/snappy/");

/**
 * Keeps a response. Best effort: storage may be full or off, and that must never
 * cost a response the network has already given.
 */
const put = async (request, response) => {
    if (response.ok && response.type === "basic") {
        try {
            const name = isImage(typeof request === "string" ? request : request.url)
                ? IMAGES
                : APP;
            const cache = await caches.open(name);
            await cache.put(request, response);
            await trim(cache, LIMITS[name]);
        } catch {
            // Not kept this time; the network answered all the same
        }
    }
};

/** A kept copy, or none: a cache that cannot be read is a cache without the file */
const cached = (request, options) => caches.match(request, options).catch(() => undefined);

/** Files with a hash in their name and the built-in images never change */
const isImmutable = (url) => url.pathname.includes("/assets/") || isImage(url.href);

// A cached copy fits whatever headers the request has, as the files never vary
const MATCH = { ignoreVary: true };

/**
 * A page of this app: the card itself is after the "#", the query string never
 * tells one page from another. For other files it may, so they keep it.
 */
const isPage = (url) => url.pathname.endsWith("/") || url.pathname.endsWith(".html");

/** Where a file is kept: its address without fragment, and a page without query string */
const keyOf = (link) => {
    const url = new URL(link, self.location.href);
    return `${url.origin}${url.pathname}${isPage(url) ? "" : url.search}`;
};

const networkFirst = async (request, later) => {
    try {
        const response = await fetch(request);
        later(put(keyOf(request.url), response.clone()));
        return response;
    } catch (error) {
        const copy = await cached(keyOf(request.url), MATCH);
        if (copy) {
            return copy;
        }
        throw error;
    }
};

const cacheFirst = async (request, later) => {
    const copy = await cached(keyOf(request.url), MATCH);
    if (copy) {
        return copy;
    }
    const response = await fetch(request);
    // Kept once per file: `icons.svg#a` and `icons.svg#b` are the same file
    later(put(keyOf(request.url), response.clone()));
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
        if (url.origin !== self.location.origin || (await cached(url.href, MATCH))) {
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
    // The answer goes out at once; keeping a copy may finish after it
    const later = (work) => event.waitUntil(work);
    event.respondWith(isImmutable(url) ? cacheFirst(request, later) : networkFirst(request, later));
});
