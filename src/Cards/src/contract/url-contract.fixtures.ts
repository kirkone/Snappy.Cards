/**
 * URL contract of Snappy Cards (see issue #99).
 *
 * Describes how a URL is turned into a card and a vCard, independent of the
 * implementation. The current app is tested against these cases, and the
 * rewrite has to pass them as well, except for cases marked as `changesIn`.
 *
 * This file must stay free of imports so it can be reused as is.
 */

// Percent-encoded slashes (%2F) glue letters onto words
// cspell:ignore Fexample Fbackground

export type ImageRef =
    | Readonly<{ snappy: string; }>
    | Readonly<{ url: string; }>;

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

export type ExpectedCard = Readonly<{
    name?: string;
    job?: string;
    sub?: string;
    avatar?: ImageRef;
    background?: ImageRef;
    maxDetails?: number;
    details: Partial<Record<Detail, string>>;
}>;

export type UrlContractCase = Readonly<{
    description: string;
    /** Query string including the leading `?`, or empty */
    search: string;
    /** Fragment including the leading `#`, or empty */
    hash: string;
    card: ExpectedCard;
    /** Issue that intentionally changes this behavior in the rewrite */
    changesIn?: string;
}>;

export const urlContractCases: ReadonlyArray<UrlContractCase> = [
    {
        description: "all parameters in the fragment",
        search: "",
        hash: "#name=Grace%20Hopper&job=Rear%20Admiral&sub=Navy%20Reserve"
            + "&phone=%2B49%20123%204567890&mail=grace%40example.com&web=example.com"
            + "&x=raven&fb=mirror&yt=cinema&in=snapshot&twc=broadcast&gh=octopus"
            + "&li=ladder&xi=compass&pp=wallet&pa=patron&pi=collage&npm=parcel"
            + "&sc=thunder&sn=phantom&st=vapor&mc=camel&sgn=beacon&tel=courier"
            + "&avatar=snappy%3A018.jpeg&background=https%3A%2F%2Fexample.com%2Fbackground.jpg"
            + "&cfgMaxDetails=5",
        card: {
            name: "Grace Hopper",
            job: "Rear Admiral",
            sub: "Navy Reserve",
            avatar: { snappy: "018.jpeg" },
            background: { url: "https://example.com/background.jpg" },
            maxDetails: 5,
            details: {
                phone: "+49 123 4567890",
                mail: "grace@example.com",
                web: "example.com",
                twitter: "raven",
                facebook: "mirror",
                youtube: "cinema",
                instagram: "snapshot",
                twitch: "broadcast",
                github: "octopus",
                linkedIn: "ladder",
                xing: "compass",
                paypal: "wallet",
                patreon: "patron",
                pinterest: "collage",
                npm: "parcel",
                soundcloud: "thunder",
                snapchat: "phantom",
                steam: "vapor",
                cpan: "camel",
                signal: "beacon",
                telegram: "courier",
            },
        },
    },
    {
        description: "unencoded characters as typed by hand, like in the README example",
        search: "",
        hash: "#name=Max Mustermann&mail=no@mail.de&avatar=snappy:018.jpeg",
        card: {
            name: "Max Mustermann",
            avatar: { snappy: "018.jpeg" },
            details: { mail: "no@mail.de" },
        },
    },
    {
        description: "an unencoded plus sign is read as a space",
        search: "",
        hash: "#phone=+49 123",
        card: { details: { phone: " 49 123" } },
    },
    {
        description: "parameters in the query string",
        search: "?name=Katherine%20Johnson&mail=katherine%40example.com",
        hash: "",
        card: {
            name: "Katherine Johnson",
            details: { mail: "katherine@example.com" },
        },
    },
    {
        description: "query string and fragment: the query string wins, the fragment is ignored completely",
        search: "?name=From%20Query",
        hash: "#name=From%20Fragment&job=Only%20In%20Fragment",
        card: { name: "From Query", details: {} },
    },
    {
        description: "deprecated twt is read as twitter",
        search: "",
        hash: "#twt=sparrow",
        card: { details: { twitter: "sparrow" } },
    },
    {
        description: "x wins over the deprecated twt",
        search: "",
        hash: "#twt=sparrow&x=raven",
        card: { details: { twitter: "raven" } },
    },
    {
        description: "empty values are ignored",
        search: "",
        hash: "#name=&job=Engineer&sub=",
        card: { job: "Engineer", details: {} },
    },
    {
        description: "unknown parameters are ignored",
        search: "",
        hash: "#color=red&name=Ada",
        card: { name: "Ada", details: {} },
    },
    {
        description: "image values that are neither snappy: nor http are ignored",
        search: "",
        hash: "#avatar=picture.jpg&background=ftp%3A%2F%2Fexample.com%2Fbackground.jpg",
        card: { details: {} },
    },
    {
        description: "a repeated parameter: the last one wins",
        search: "",
        hash: "#gh=first&gh=second",
        card: { details: { github: "second" } },
        changesIn: "#51",
    },
    {
        description: "cfgMaxDetails accepts 1",
        search: "",
        hash: "#cfgMaxDetails=1",
        card: { maxDetails: 1, details: {} },
    },
    {
        description: "cfgMaxDetails accepts 128",
        search: "",
        hash: "#cfgMaxDetails=128",
        card: { maxDetails: 128, details: {} },
    },
    {
        description: "cfgMaxDetails ignores 0",
        search: "",
        hash: "#cfgMaxDetails=0",
        card: { details: {} },
        changesIn: "#95",
    },
    {
        description: "cfgMaxDetails ignores values above 128",
        search: "",
        hash: "#cfgMaxDetails=129",
        card: { details: {} },
    },
    {
        description: "cfgMaxDetails ignores values that are not numbers",
        search: "",
        hash: "#cfgMaxDetails=many",
        card: { details: {} },
    },
    {
        description: "no parameters at all",
        search: "",
        hash: "",
        card: { details: {} },
    },
];

export type VCardContractCase = Readonly<{
    description: string;
    hash: string;
    /** vCard text, lines separated by `\n` */
    vCard: string;
    changesIn?: string;
}>;

export const vCardContractCases: ReadonlyArray<VCardContractCase> = [
    {
        description: "contact fields without an avatar",
        hash: "#name=Grace%20Hopper&job=Rear%20Admiral&phone=%2B49%20123%204567890"
            + "&mail=grace%40example.com&web=example.com",
        vCard: [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "TITLE:Rear Admiral",
            "EMAIL;TYPE=PREF,INTERNET:grace@example.com",
            "N:Grace Hopper",
            "TEL;TYPE=PREF:+49 123 4567890",
            "URL:example.com",
            "END:VCARD",
        ].join("\n"),
        changesIn: "#36",
    },
    {
        description: "no contact fields",
        hash: "",
        vCard: [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "END:VCARD",
        ].join("\n"),
    },
];
