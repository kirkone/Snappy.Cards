/**
 * Icons for free fields (#52): `x-<name>=<text>` in the URL.
 *
 * A curated set keeps the icon sprite small. Names are short and stable; the
 * values are RemixIcon ids in `src/assets/remixicon.symbol.svg`.
 */
export const freeIcons = {
    award: "award-line",
    bike: "bike-line",
    bluesky: "bluesky-line",
    book: "book-open-line",
    briefcase: "briefcase-line",
    building: "building-line",
    cake: "cake-2-line",
    calendar: "calendar-line",
    camera: "camera-line",
    car: "car-line",
    chat: "chat-3-line",
    code: "code-s-slash-line",
    cup: "cup-line",
    discord: "discord-line",
    flag: "flag-line",
    gamepad: "gamepad-line",
    gift: "gift-line",
    graduation: "graduation-cap-line",
    heart: "heart-line",
    home: "home-4-line",
    image: "image-line",
    info: "information-line",
    leaf: "leaf-line",
    link: "link",
    "map-pin": "map-pin-line",
    mastodon: "mastodon-line",
    mic: "mic-line",
    music: "music-2-line",
    paint: "palette-line",
    pen: "quill-pen-line",
    phone: "phone-line",
    plane: "plane-line",
    reddit: "reddit-line",
    restaurant: "restaurant-line",
    shopping: "shopping-bag-line",
    spotify: "spotify-line",
    star: "star-line",
    terminal: "terminal-box-line",
    threads: "threads-line",
    tiktok: "tiktok-line",
    time: "time-line",
    translate: "translate-2",
    video: "video-line",
    whatsapp: "whatsapp-line",
} as const satisfies Record<string, string>;

export type FreeIconName = keyof typeof freeIcons;

/** Shown for names outside the curated set, so the line still lines up. */
export const NEUTRAL_ICON = "checkbox-blank-circle-line";

export const freeIconId = (name: string): string =>
    Object.hasOwn(freeIcons, name) ? freeIcons[name as FreeIconName] : NEUTRAL_ICON;
