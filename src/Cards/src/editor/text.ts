import { type Lang, lang } from "../i18n/lang";
import type { AvatarShape, Theme } from "../model/card";
import type { ImageSource } from "./draft";
import type { Tab } from "./tabs";
import { de } from "./text.de";

/** The texts around one image of the card: the photo or the background */
export type ImageTexts = Readonly<{
    heading: string;
    /** Names the choice of where the image comes from */
    source: string;
    url: string;
    dialog: string;
    /** What the card shows without the image */
    none: string;
}>;

/** The texts of the editor, in English */
const en = {
    title: "Snappy Cards Editor",
    heading: "Make yourself a Snappy Card",
    preview: "Preview",
    tabs: {
        label: "Parts of the card",
        content: "Content",
        images: "Images",
        look: "Look",
        link: "Link",
    },
    toolbar: {
        undo: "Undo",
        redo: "Redo",
        previewOnly: "Show only the card",
    },
    /** When the editor's link holds no card it can read; the link stays until something changes */
    unreadable: {
        newer: "This link was made by a newer version of Snappy Cards, so the editor starts empty. Try reloading the page. The link stays in the address bar until you change something.",
        unreadable:
            "This link holds no card that can be read, so the editor starts empty. The link stays in the address bar until you change something.",
    },
    link: {
        heading: "Your link",
        copy: "Copy link",
        copied: "Link copied",
        copyFailed: "Copying failed. Select the link and copy it by hand.",
        downloadFailed: "The download failed. Try again, or try the other format.",
        qrHeading: "QR code",
        qr: "QR code of your card",
        qrHint: "As a file for print, cards or slides. The card itself shows it too.",
        qrTooLong:
            "The card holds more than a QR code can carry. Fewer or shorter entries help; the link works all the same.",
        qrFailed: "The QR code could not be made. The link works all the same.",
        svg: "Download the QR code as SVG",
        png: "Download the QR code as PNG",
    },
    about: {
        name: "Name",
        job: "Job",
        footer: "Footer",
        footerHint: "A short line at the bottom of the card.",
    },
    /** One line on top of each tab: what it is for */
    intro: {
        content: "Name, job and your contact entries.",
        images: "Your photo and the background.",
        look: "Color, glass and text.",
        link: "Send your card or let others scan it.",
    } satisfies Record<Tab, string>,
    images: {
        avatar: {
            heading: "Photo",
            source: "Source of the photo",
            url: "URL of the photo",
            dialog: "Choose a photo",
            none: "The card shows no photo.",
        } satisfies ImageTexts,
        background: {
            heading: "Background",
            source: "Source of the background",
            url: "URL of the background",
            dialog: "Choose a background",
            none: "The card sits on a light in the color of its glass.",
        } satisfies ImageTexts,
        shape: "Shape of the photo",
        shapes: {
            round: "Round",
            square: "Square",
            portrait: "Portrait, 3:4",
            landscape: "Landscape, 4:3",
            original: "As the image is",
        } satisfies Record<AvatarShape, string>,
        sources: {
            library: "Library",
            url: "Own URL",
            color: "Color",
            none: "None",
        } satisfies Record<ImageSource, string>,
        urlHint: "An image from another website shows its owner who looks at your card.",
        choose: "Choose image",
        close: "Close",
        done: "Done",
        image: (id: string) => `Image ${id}`,
    },
    entries: {
        heading: "Entries",
        contact: "Contact and profiles",
        free: "Free fields",
        kind: "Kind of entry",
        value: "Value",
        textOrLink: "Text or link",
        username: "Username",
        display: "Display text",
        displayOptional: "Display text, optional",
        move: (name: string) => `Move ${name}`,
        moveHint: "Drag, or use the arrow keys up and down.",
        moved: (name: string, place: number, count: number) =>
            `${name}: place ${place} of ${count}`,
        removed: (name: string) => `${name} removed`,
        remove: (name: string) => `Remove ${name}`,
        add: "Add an entry",
    },
    look: {
        color: "Color",
        glass: "Glass",
        sliders: {
            hue: "Hue",
            chroma: "Colorfulness",
            lightness: "Lightness",
            alpha: "Opacity",
            blur: "Blur",
        } satisfies Record<keyof Theme, string>,
        reset: "Reset color and glass",
        text: "Text",
        own: "Own color",
        textAutoHint: "Off: white or black, whichever the glass needs.",
        textOwnHint: "Check in the preview that it reads well.",
        visible: "Visible entries",
        all: "All entries",
        first: (n: number) => `The first ${n}`,
        folded: "None, all folded away",
        visibleHint: "The other entries are folded away behind a button on the card.",
    },
    done: "View card",
};

export type EditorText = typeof en;

export const editorTexts: Readonly<Record<Lang, EditorText>> = { en, de };

/** The texts in the language of the interface */
export const text: EditorText = editorTexts[lang];
