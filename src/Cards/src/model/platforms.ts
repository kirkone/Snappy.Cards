/**
 * The single source of truth for every kind of contact entry a card can show.
 *
 * Decoding and encoding the URL, the card, the editor and the vCard are all derived
 * from this list. Adding a platform means adding one entry here.
 */

export type PlatformKind =
    /** A phone number, `TEL` in the vCard */
    | "phone"
    /** An email address, `EMAIL` in the vCard */
    | "mail"
    /** A web address, `URL` in the vCard */
    | "web"
    /** A handle on a platform, `X-SOCIALPROFILE` in the vCard */
    | "profile";

export type PlatformDefinition = Readonly<{
    /** URL parameter, the stable public name. Never change it: printed QR codes contain it. */
    param: string;
    /** Older parameter names that are still read, but never written */
    deprecatedParams?: ReadonlyArray<string>;
    label: string;
    /** Icon id in the RemixIcon sprite */
    icon: string;
    kind: PlatformKind;
    /** Turns the value from the URL into a link */
    href: (value: string) => string;
}>;

const profile =
    (prefix: string) =>
    (handle: string): string =>
        `${prefix}${encodeURIComponent(handle)}`;

/**
 * A dial link. The number loses what only makes it readable (spaces, brackets,
 * dots, dashes, slashes); what dials stays: digits, `+`, `*`, `#` and the pauses
 * `,` `p` `w`. What follows a `;`, e.g. `;ext=42`, stays a parameter of the link.
 */
const phoneHref = (value: string): string => {
    const [number = "", ...parameters] = value.split(";");
    const dial = number.replaceAll(/[^\d+*#,pw]/gi, "");
    const rest = parameters.map((parameter) => parameter.replaceAll(/\s/g, ""));

    return `tel:${[dial, ...rest].join(";").replaceAll("#", "%23")}`;
};

/**
 * A mail link to the address alone. Anything after it (`?bcc=`, `?body=`, a second
 * address) would fill in the message unseen, as the card may show a display text.
 */
const mailHref = (value: string): string => {
    const [address = ""] = value.trim().split(/[?,;\s]/);

    return `mailto:${encodeURIComponent(address).replaceAll("%40", "@")}`;
};

const webHref = (value: string): string =>
    /^https?:\/\//i.test(value) ? value : `https://${value}`;

export const platforms = {
    phone: {
        param: "phone",
        label: "Phone",
        icon: "smartphone-line",
        kind: "phone",
        href: phoneHref,
    },
    mail: {
        param: "mail",
        label: "Email",
        icon: "mail-line",
        kind: "mail",
        href: mailHref,
    },
    web: {
        param: "web",
        label: "Website",
        icon: "global-line",
        kind: "web",
        href: webHref,
    },
    linkedIn: {
        param: "li",
        label: "LinkedIn",
        icon: "linkedin-box-line",
        kind: "profile",
        href: profile("https://www.linkedin.com/in/"),
    },
    xing: {
        param: "xi",
        label: "Xing",
        icon: "xing-line",
        kind: "profile",
        href: profile("https://www.xing.com/profile/"),
    },
    twitter: {
        param: "x",
        deprecatedParams: ["twt"],
        label: "X",
        icon: "twitter-x-line",
        kind: "profile",
        href: profile("https://x.com/"),
    },
    facebook: {
        param: "fb",
        label: "Facebook",
        icon: "facebook-box-line",
        kind: "profile",
        href: profile("https://www.facebook.com/"),
    },
    youtube: {
        param: "yt",
        label: "YouTube",
        icon: "youtube-line",
        kind: "profile",
        href: profile("https://www.youtube.com/"),
    },
    instagram: {
        param: "in",
        label: "Instagram",
        icon: "instagram-line",
        kind: "profile",
        href: profile("https://www.instagram.com/"),
    },
    pinterest: {
        param: "pi",
        label: "Pinterest",
        icon: "pinterest-line",
        kind: "profile",
        href: profile("https://www.pinterest.com/"),
    },
    snapchat: {
        param: "sn",
        label: "Snapchat",
        icon: "snapchat-line",
        kind: "profile",
        href: profile("https://www.snapchat.com/add/"),
    },
    signal: {
        param: "sgn",
        label: "Signal",
        icon: "chat-3-line",
        kind: "profile",
        href: profile("https://signal.me/#"),
    },
    telegram: {
        param: "tel",
        label: "Telegram",
        icon: "telegram-2-line",
        kind: "profile",
        href: profile("https://t.me/"),
    },
    github: {
        param: "gh",
        label: "GitHub",
        icon: "github-line",
        kind: "profile",
        href: profile("https://github.com/"),
    },
    npm: {
        param: "npm",
        label: "npm",
        icon: "npmjs-line",
        kind: "profile",
        href: profile("https://www.npmjs.com/~"),
    },
    cpan: {
        param: "mc",
        label: "MetaCPAN",
        icon: "apps-2-fill",
        kind: "profile",
        href: profile("https://metacpan.org/author/"),
    },
    paypal: {
        param: "pp",
        label: "PayPal",
        icon: "paypal-line",
        kind: "profile",
        href: profile("https://www.paypal.com/paypalme/"),
    },
    patreon: {
        param: "pa",
        label: "Patreon",
        icon: "patreon-line",
        kind: "profile",
        href: profile("https://www.patreon.com/"),
    },
    twitch: {
        param: "twc",
        label: "Twitch",
        icon: "twitch-fill",
        kind: "profile",
        href: profile("https://www.twitch.tv/"),
    },
    steam: {
        param: "st",
        label: "Steam",
        icon: "steam-line",
        kind: "profile",
        href: profile("https://steamcommunity.com/id/"),
    },
    soundcloud: {
        param: "sc",
        label: "SoundCloud",
        icon: "soundcloud-line",
        kind: "profile",
        href: profile("https://soundcloud.com/"),
    },
} as const satisfies Readonly<Record<string, PlatformDefinition>>;

export type PlatformKey = keyof typeof platforms;

/** All platforms in the order of the list above, which is also the order offered by the editor. */
export const platformKeys = Object.keys(platforms) as ReadonlyArray<PlatformKey>;

const definitionOf = (key: PlatformKey): PlatformDefinition => platforms[key];

/** Maps every current URL parameter to its platform. */
export const platformByParam: ReadonlyMap<string, PlatformKey> = new Map(
    platformKeys.map((key) => [definitionOf(key).param, key]),
);

/** Maps every deprecated URL parameter to its platform. */
export const platformByDeprecatedParam: ReadonlyMap<string, PlatformKey> = new Map(
    platformKeys.flatMap((key) =>
        (definitionOf(key).deprecatedParams ?? []).map((param) => [param, key] as const),
    ),
);

export const platformHref = (key: PlatformKey, value: string): string =>
    definitionOf(key).href(value);
