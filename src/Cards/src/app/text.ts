import { type Lang, lang } from "../i18n/lang";
import type { PageId } from "./menu";
import { de } from "./text.de";

/** The texts of the card, its QR code and the start page, in English */
const en = {
    defaultTitle: "Snappy Cards",
    pages: {
        card: "Card",
        qr: "QR code and sharing",
        info: "About Snappy Cards",
    } satisfies Record<PageId, string>,
    pagesLabel: "Pages",
    next: (page: string) => `Next: ${page}`,
    title: {
        nameAndJob: (name: string, job: string) => `A card about ${name} (${job})`,
        name: (name: string) => `A card about ${name}`,
        job: (job: string) => `A card for ${job}`,
        none: "A card about myself",
    },
    errors: {
        unknownVersion:
            "This link was made by a newer version of Snappy Cards. Try reloading the page.",
        damaged: "This link is damaged. Ask for a new one.",
    },
    /** The few platforms with a name in the language, the others are brands */
    platforms: { phone: "Phone", mail: "Email", web: "Website" } as Readonly<
        Record<string, string>
    >,
    card: {
        intro: "A business card that lives entirely in its link.",
        makeOwn: "Make your own card",
        collapse: "collapse",
        more: (n: number) => `${n} more`,
    },
    qr: {
        label: "QR code with the link to this card",
        copyLink: "Copy link",
        share: "Share",
        copied: "Link copied",
        shareFailed: "Sharing did not work",
        vCardFailed: "The vCard could not be created",
    },
    info: {
        text: "Snappy Cards is for sharing your contact information with others. All the data of this card is stored in its link, nowhere else. To make sharing easier, a QR code is generated as well.",
        openSource: "It is open source, the code can be found on",
        makeOwn: "Make your own card",
        edit: "Edit this card",
    },
    welcome: {
        lead: "Your contact card as a link. Share it as a QR code or a link, and anyone can open it in the browser.",
        features: [
            {
                title: "Private by design",
                text: "Everything on the card lives in its link, and Snappy Cards never sees it. Shown as a QR code, it goes straight from your phone to the other one.",
            },
            {
                title: "Shared in a snap",
                text: "Show the QR code, send the link, or share it straight from your phone.",
            },
            {
                title: "Into the address book",
                text: "Whoever opens your card saves you as a contact with one tap.",
            },
            {
                title: "Always at hand",
                text: "Keep your card as a bookmark or add it to your home screen.",
            },
            {
                title: "Works everywhere",
                text: "Any up to date browser opens it, on every platform. No app, no account.",
            },
            {
                title: "Yours to style",
                text: "Pick a background, colors and glass, and link all your profiles.",
            },
        ],
        openSource: "Free and open source on",
        make: "Make your card",
        example: "See an example",
    },
};

export type CardText = typeof en;

const texts: Readonly<Record<Lang, CardText>> = { en, de };

export const cardTexts = texts;

/** The texts in the language of the interface */
export const text: CardText = texts[lang];
