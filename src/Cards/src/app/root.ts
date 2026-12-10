/**
 * Where the app lives, as an absolute URL ending in `/`, e.g.
 * `https://example.com/cards/`.
 *
 * The build uses relative paths (`base: "./"`), so one package works at the root
 * of a domain and in any folder. The built code lies in `<root>/assets/`, so the
 * root is the folder above this module. In development the server's base is used.
 */
export const appRoot: string = import.meta.env.DEV
    ? new URL(import.meta.env.BASE_URL, globalThis.location?.origin ?? "http://localhost/").href
    : new URL(/* @vite-ignore */ "../", import.meta.url).href;
