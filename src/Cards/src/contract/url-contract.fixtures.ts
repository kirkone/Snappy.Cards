/**
 * URL contract of Snappy Cards (see issue #99).
 *
 * Describes how a URL is turned into a card and a vCard, independent of the
 * implementation. The cases were first recorded against the old app (#100).
 * Where the rewrite intentionally behaves differently, `changedIn` names the issue
 * and `before` describes the old behavior.
 *
 * This file must stay free of imports so it can be reused as is.
 */

// Percent-encoded slashes (%2F) glue letters onto words
// cspell:ignore Fexample Fbackground Aevil

export type ImageRef = Readonly<{ snappy: string }> | Readonly<{ url: string }>;

/** An image, or a color as `[hue, chroma, lightness]` */
export type Background = ImageRef | Readonly<{ color: readonly [number, number, number] }>;

export type Detail =
    | "phone"
    | "mail"
    | "web"
    | "twitter"
    | "facebook"
    | "youtube"
    | "instagram"
    | "twitch"
    | "github"
    | "linkedIn"
    | "xing"
    | "paypal"
    | "patreon"
    | "pinterest"
    | "npm"
    | "soundcloud"
    | "snapchat"
    | "steam"
    | "cpan"
    | "signal"
    | "telegram";

/** A free field (#52): `x-` and the icon name */
export type FreeField = `x-${string}`;

/** `[type, value]`, or `[type, value, display text]` (#96) */
export type ExpectedEntry =
    | readonly [Detail | FreeField, string]
    | readonly [Detail | FreeField, string, string];

export type ExpectedCard = Readonly<{
    name?: string;
    job?: string;
    sub?: string;
    avatar?: ImageRef;
    background?: Background;
    /** The form of the avatar */
    shape?: string;
    maxDetails?: number;
    /** `[hue, chroma, lightness, alpha, blur]` */
    theme?: readonly [number, number, number, number, number];
    /** `[hue, chroma, lightness]` */
    textColor?: readonly [number, number, number];
    /** Contact entries in the order they are shown */
    entries: ReadonlyArray<ExpectedEntry>;
}>;

type Change = Readonly<{
    /** Issue that intentionally changed this behavior in the rewrite */
    changedIn: string;
    /** What the old app did */
    before: string;
}>;

export type UrlContractCase = Readonly<{
    description: string;
    /** Query string including the leading `?`, or empty */
    search: string;
    /** Fragment including the leading `#`, or empty */
    hash: string;
    card: ExpectedCard;
    change?: Change;
}>;

export const urlContractCases: ReadonlyArray<UrlContractCase> = [
    {
        description: "all parameters in the fragment, entries in URL order",
        search: "",
        hash:
            "#name=Grace%20Hopper&job=Rear%20Admiral&sub=Navy%20Reserve" +
            "&phone=%2B49%20123%204567890&mail=grace%40example.com&web=example.com" +
            "&x=raven&fb=mirror&yt=cinema&in=snapshot&twc=broadcast&gh=octopus" +
            "&li=ladder&xi=compass&pp=wallet&pa=patron&pi=collage&npm=parcel" +
            "&sc=thunder&sn=phantom&st=vapor&mc=camel&sgn=beacon&tel=courier" +
            "&avatar=snappy%3A018.jpeg&background=https%3A%2F%2Fexample.com%2Fbackground.jpg" +
            "&cfgMaxDetails=5",
        card: {
            name: "Grace Hopper",
            job: "Rear Admiral",
            sub: "Navy Reserve",
            avatar: { snappy: "018.jpeg" },
            background: { url: "https://example.com/background.jpg" },
            maxDetails: 5,
            entries: [
                ["phone", "+49 123 4567890"],
                ["mail", "grace@example.com"],
                ["web", "example.com"],
                ["twitter", "raven"],
                ["facebook", "mirror"],
                ["youtube", "cinema"],
                ["instagram", "snapshot"],
                ["twitch", "broadcast"],
                ["github", "octopus"],
                ["linkedIn", "ladder"],
                ["xing", "compass"],
                ["paypal", "wallet"],
                ["patreon", "patron"],
                ["pinterest", "collage"],
                ["npm", "parcel"],
                ["soundcloud", "thunder"],
                ["snapchat", "phantom"],
                ["steam", "vapor"],
                ["cpan", "camel"],
                ["signal", "beacon"],
                ["telegram", "courier"],
            ],
        },
    },
    {
        description: "entries keep the order of the URL",
        search: "",
        hash: "#gh=octopus&phone=123&mail=grace%40example.com",
        card: {
            entries: [
                ["github", "octopus"],
                ["phone", "123"],
                ["mail", "grace@example.com"],
            ],
        },
        change: {
            changedIn: "#81",
            before: "entries were shown in a fixed order: phone, mail, web, then the platforms",
        },
    },
    {
        description: "unencoded characters as typed by hand, like in the README example",
        search: "",
        hash: "#name=Max Mustermann&mail=no@mail.de&avatar=snappy:018.jpeg",
        card: {
            name: "Max Mustermann",
            avatar: { snappy: "018.jpeg" },
            entries: [["mail", "no@mail.de"]],
        },
    },
    {
        description: "an unencoded plus sign is read as a space",
        search: "",
        hash: "#phone=+49 123",
        card: { entries: [["phone", " 49 123"]] },
    },
    {
        description: "parameters in the query string are not read: they would reach the server",
        search: "?name=Katherine%20Johnson&mail=katherine%40example.com",
        hash: "",
        card: { entries: [] },
        change: { changedIn: "#99", before: "the query string was read like the fragment" },
    },
    {
        description: "query string and fragment: only the fragment is read",
        search: "?ref=abc123&name=From%20Query",
        hash: "#name=From%20Fragment&job=Only%20In%20Fragment",
        card: { name: "From Fragment", job: "Only In Fragment", entries: [] },
        change: { changedIn: "#99", before: "the query string won, the fragment was ignored" },
    },
    {
        description: "deprecated twt is read as twitter",
        search: "",
        hash: "#twt=sparrow",
        card: { entries: [["twitter", "sparrow"]] },
    },
    {
        description: "x wins over the deprecated twt",
        search: "",
        hash: "#twt=sparrow&x=raven",
        card: { entries: [["twitter", "raven"]] },
    },
    {
        description: "empty values are ignored",
        search: "",
        hash: "#name=&job=Engineer&sub=",
        card: { job: "Engineer", entries: [] },
    },
    {
        description: "unknown parameters are ignored",
        search: "",
        hash: "#color=red&name=Ada",
        card: { name: "Ada", entries: [] },
    },
    {
        description: "image values that are neither snappy: nor http are ignored",
        search: "",
        hash: "#avatar=picture.jpg&background=ftp%3A%2F%2Fexample.com%2Fbackground.jpg",
        card: { entries: [] },
    },
    {
        description: "a background color: hue, chroma and lightness after color:",
        search: "",
        hash: "#background=color:200.40.35",
        card: { background: { color: [200, 40, 35] }, entries: [] },
    },
    {
        description: "a background color with an out of range value is ignored",
        search: "",
        hash: "#background=color:361.40.35",
        card: { entries: [] },
    },
    {
        description: "a background color with a missing value is ignored",
        search: "",
        hash: "#background=color:200.40",
        card: { entries: [] },
    },
    {
        description: "a color is no avatar",
        search: "",
        hash: "#avatar=color:200.40.35",
        card: { entries: [] },
    },
    {
        description: "a repeated parameter adds an entry for each value",
        search: "",
        hash: "#gh=first&gh=second",
        card: {
            entries: [
                ["github", "first"],
                ["github", "second"],
            ],
        },
        change: { changedIn: "#51", before: "only the last value was kept" },
    },
    {
        description: "cfgMaxDetails accepts 1",
        search: "",
        hash: "#cfgMaxDetails=1",
        card: { maxDetails: 1, entries: [] },
    },
    {
        description: "cfgMaxDetails accepts 128",
        search: "",
        hash: "#cfgMaxDetails=128",
        card: { maxDetails: 128, entries: [] },
    },
    {
        description: "cfgMaxDetails accepts 0 to hide all entries",
        search: "",
        hash: "#cfgMaxDetails=0",
        card: { maxDetails: 0, entries: [] },
        change: { changedIn: "#95", before: "0 was ignored, so all entries were shown" },
    },
    {
        description: "cfgMaxDetails ignores values above 128",
        search: "",
        hash: "#cfgMaxDetails=129",
        card: { entries: [] },
    },
    {
        description: "cfgMaxDetails ignores values that are not numbers",
        search: "",
        hash: "#cfgMaxDetails=many",
        card: { entries: [] },
    },
    {
        description: "a pipe adds a display text to an entry",
        search: "",
        hash: "#web=blog.example.com|My%20blog&gh=octopus%7CCode&mail=a@example.com",
        card: {
            entries: [
                ["web", "blog.example.com", "My blog"],
                ["github", "octopus", "Code"],
                ["mail", "a@example.com"],
            ],
        },
        change: { changedIn: "#96", before: "the pipe and the text were part of the value" },
    },
    {
        description: "only the first pipe splits; an empty display text is ignored",
        search: "",
        hash: "#web=example.com|a|b&gh=octopus|",
        card: {
            entries: [
                ["web", "example.com", "a|b"],
                ["github", "octopus"],
            ],
        },
        change: { changedIn: "#96", before: "the pipe and the text were part of the value" },
    },
    {
        description: "an entry with a display text but no value is ignored",
        search: "",
        hash: "#web=|My%20blog",
        card: { entries: [] },
        change: { changedIn: "#96", before: "the value was |My blog" },
    },
    {
        description: "x-<icon> adds free fields in URL order",
        search: "",
        hash:
            "#phone=1&x-cake=12%20March&x-book=https://example.com/book|My%20book" +
            "&x-unknown-icon=Text&x=raven",
        card: {
            entries: [
                ["phone", "1"],
                ["x-cake", "12 March"],
                ["x-book", "https://example.com/book", "My book"],
                ["x-unknown-icon", "Text"],
                ["twitter", "raven"],
            ],
        },
        change: { changedIn: "#52", before: "free fields were ignored" },
    },
    {
        description:
            "free field names other than lower case letters, digits and dashes are ignored",
        search: "",
        hash: "#x-=a&x-Cake=b&x-cake-=c&x-a_b=d&x-ä=e",
        card: { entries: [] },
    },
    {
        description: "theme sets the color and the glass of the card",
        search: "",
        hash: "#theme=265.10.30.20.20",
        card: { theme: [265, 10, 30, 20, 20], entries: [] },
        change: { changedIn: "#15, #60", before: "the look could not be changed" },
    },
    {
        description: "theme accepts the limits 360 and 100",
        search: "",
        hash: "#theme=360.100.100.100.0",
        card: { theme: [360, 100, 100, 100, 0], entries: [] },
        change: { changedIn: "#15, #60", before: "the look could not be changed" },
    },
    {
        description: "text sets the color of the text: hue, chroma and lightness",
        search: "",
        hash: "#text=330.60.70",
        card: { textColor: [330, 60, 70], entries: [] },
    },
    {
        description:
            "a text color with a wrong number of values or a value out of range is ignored",
        search: "",
        hash: "#text=330.60&text=0.101.0",
        card: { entries: [] },
    },
    {
        description: "a theme with a wrong number of values or a value out of range is ignored",
        search: "",
        hash: "#theme=265.10.30.20&theme=361.0.0.0.0",
        card: { entries: [] },
    },
    {
        description: "theme values must be whole numbers",
        search: "",
        hash: "#theme=265.10.30.20.2e1",
        card: { entries: [] },
    },
    {
        description: "shape sets the form of the avatar",
        search: "",
        hash: "#avatar=snappy:1027&shape=portrait",
        card: { avatar: { snappy: "1027" }, shape: "portrait", entries: [] },
        change: { changedIn: "#87", before: "the avatar was always round" },
    },
    {
        description: "shape knows round, square, portrait, landscape and original",
        search: "",
        hash: "#shape=original",
        card: { shape: "original", entries: [] },
        change: { changedIn: "#87", before: "the avatar was always round" },
    },
    {
        description: "an unknown shape is ignored, the avatar stays round",
        search: "",
        hash: "#shape=oval&shape=Square",
        card: { entries: [] },
    },
    {
        description: "no parameters at all",
        search: "",
        hash: "",
        card: { entries: [] },
    },
];

export type VCardContractCase = Readonly<{
    description: string;
    hash: string;
    /** vCard lines; the vCard separates them with CRLF */
    vCardLines: ReadonlyArray<string>;
    change?: Change;
}>;

export const vCardContractCases: ReadonlyArray<VCardContractCase> = [
    {
        description: "contact fields without an avatar",
        hash:
            "#name=Grace%20Hopper&job=Rear%20Admiral&phone=%2B49%20123%204567890" +
            "&mail=grace%40example.com&web=example.com",
        vCardLines: [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "N:Hopper;Grace;;;",
            "FN:Grace Hopper",
            "TITLE:Rear Admiral",
            "TEL;TYPE=CELL:+49 123 4567890",
            "EMAIL;TYPE=INTERNET:grace@example.com",
            "URL:https://example.com",
            "END:VCARD",
        ],
        change: {
            changedIn: "#36",
            before:
                "the full name was written to N (iOS showed it as last name), there was no FN, " +
                "fields were sorted alphabetically and lines ended with LF",
        },
    },
    {
        description: "platform handles become social profiles",
        hash: "#name=Ada&gh=octopus&x=raven",
        vCardLines: [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "N:;Ada;;;",
            "FN:Ada",
            "X-SOCIALPROFILE;TYPE=github:https://github.com/octopus",
            "X-SOCIALPROFILE;TYPE=twitter:https://x.com/raven",
            "END:VCARD",
        ],
        change: { changedIn: "#37", before: "platform handles were left out of the vCard" },
    },
    {
        description: "special characters are escaped and line breaks cannot add properties",
        hash: "#name=Grace%20Hopper&job=Admiral%3B%20Navy%2C%20Retired%0D%0AX-INJECTED%3Aevil",
        vCardLines: [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "N:Hopper;Grace;;;",
            "FN:Grace Hopper",
            "TITLE:Admiral\\; Navy\\, Retired\\nX-INJECTED:evil",
            "END:VCARD",
        ],
        change: {
            changedIn: "#98",
            before: "values were written unescaped, so a line break started a new property",
        },
    },
    {
        description: "display texts are left out, free links become URLs and free text the note",
        hash: "#name=Ada&web=example.com|Blog&x-book=https://example.com/book|Book&x-cake=12%20March&x-map-pin=Berlin",
        vCardLines: [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "N:;Ada;;;",
            "FN:Ada",
            "URL:https://example.com",
            "URL:https://example.com/book",
            "NOTE:12 March\\nBerlin",
            "END:VCARD",
        ],
        change: { changedIn: "#52, #96", before: "display texts and free fields did not exist" },
    },
    {
        description: "no contact fields",
        hash: "",
        vCardLines: ["BEGIN:VCARD", "VERSION:3.0", "N:;;;;", "FN:", "END:VCARD"],
    },
];
