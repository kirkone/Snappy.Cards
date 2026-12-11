import { type Lang, lang } from "../i18n/lang";
import type { AvatarShape, Theme } from "../model/card";
import type { BackgroundKind } from "./draft";
import { de } from "./text.de";

/** The texts of the editor, in English */
const en = {
    title: "Snappy Cards Editor",
    heading: "Make your card",
    preview: "Preview",
    link: {
        heading: "Your link",
        copy: "Copy",
        copied: "Copied",
        copyFailed: "Copy failed",
        open: "Open",
        svg: "Download the QR code as SVG",
        png: "Download the QR code as PNG",
    },
    about: {
        heading: "About you",
        name: "Name",
        job: "Job",
        footer: "Footer",
        footerHint: "A short line at the bottom of the card.",
    },
    images: {
        heading: "Avatar and background",
        avatar: "Avatar",
        shape: "Avatar shape",
        shapes: {
            round: "Round",
            square: "Square",
            portrait: "Portrait, 3:4",
            landscape: "Landscape, 4:3",
            original: "As the image is",
        } satisfies Record<AvatarShape, string>,
        background: "Background",
        backgroundHint: "An image from another website shows its owner who looks at your card.",
        choose: (what: string) => `Choose the ${what.toLowerCase()}`,
        input: (what: string) => `${what} as built-in image or URL`,
        placeholder: "snappy:0001 or https://…",
        close: "Close",
        none: "No image",
        kinds: { none: "None", image: "Image", color: "Color" } satisfies Record<
            BackgroundKind,
            string
        >,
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
        up: (name: string) => `Move ${name} up`,
        down: (name: string) => `Move ${name} down`,
        remove: (name: string) => `Remove ${name}`,
        add: "Add an entry",
    },
    look: {
        heading: "Look",
        sliders: {
            hue: "Hue",
            chroma: "Colorfulness",
            lightness: "Lightness",
            alpha: "Opacity",
            blur: "Blur",
        } satisfies Record<keyof Theme, string>,
        reset: "Reset to the default look",
        visible: "Visible entries",
        all: "All entries",
        first: (n: number) => `The first ${n}`,
        folded: "None, all folded away",
        visibleHint: "The other entries are folded away behind a button on the card.",
    },
    done: "Done, show my card",
};

export type EditorText = typeof en;

export const editorTexts: Readonly<Record<Lang, EditorText>> = { en, de };

/** The texts in the language of the interface */
export const text: EditorText = editorTexts[lang];
