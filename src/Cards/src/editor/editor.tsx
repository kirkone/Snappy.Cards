import type { JSX } from "preact";
import { useEffect, useId, useMemo, useState } from "preact/hooks";
import { CardPage } from "../app/card-page";
import { loadCard, rememberInstalledCard } from "../app/effects";
import { Icon } from "../app/icon";
import { avatarOf, backgroundOf } from "../app/images";
import { appRoot } from "../app/root";
import {
    backgroundImage,
    backgroundStyle,
    cssColor,
    textStyle,
    themeStyle,
    type Unreadable,
} from "../app/view-model";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import { type AvatarShape, avatarShapes, type Theme } from "../model/card";
import { encodeCard, parseBackground, parseImage } from "../model/url-codec";
import { Group, Slider } from "./controls";
import {
    cardLink,
    DEFAULT_THEME,
    type Draft,
    emptyDraft,
    fromCard,
    linkedCard,
    visibleOptions,
} from "./draft";
import { EditorIcon } from "./editor-icon";
import { Entries } from "./entries";
import { type Change, onInput, TextField } from "./fields";
import * as H from "./history";
import { ImagePicker } from "./image-picker";
import { LinkTab } from "./link-tab";
import { type Tab, TabList } from "./tabs";
import { text } from "./text";
import { TextColorPicker } from "./text-color-picker";

/** Where the cards live: the folder above the editor */
const CARD_BASE = appRoot;

/** What a tab is for, in one line above its form */
const Intro = ({ children }: { children: string }) => <p class="intro">{children}</p>;

// ============================================================================
// Content: name, job, footer and the entries
// ============================================================================

const ContentTab = ({ draft, change }: { draft: Draft; change: Change }) => {
    const setText = (key: "name" | "job" | "sub") => (value: string) =>
        change((d) => ({ ...d, [key]: value }));

    return (
        <>
            <Intro>{text.intro.content}</Intro>
            <div class="group">
                <TextField label={text.about.name} value={draft.name} onChange={setText("name")} />
                <TextField label={text.about.job} value={draft.job} onChange={setText("job")} />
                <TextField
                    label={text.about.footer}
                    value={draft.sub}
                    hint={text.about.footerHint}
                    onChange={setText("sub")}
                />
            </div>
            <Entries entries={draft.entries} change={change} />
        </>
    );
};

// ============================================================================
// Images: the photo, its shape and the background
// ============================================================================

/** The forms of the avatar, each as a picture of itself (#87) */
const shapeIcons: Readonly<Record<AvatarShape, JSX.Element>> = {
    round: <EditorIcon id="shape-round" />,
    square: <EditorIcon id="shape-square" />,
    portrait: <EditorIcon id="shape-portrait" />,
    landscape: <EditorIcon id="shape-landscape" />,
    original: <EditorIcon id="shape-original" />,
};

/** The photo in its form, as the card will show it, and the forms to choose from */
const AvatarShapes = ({ draft, change }: { draft: Draft; change: Change }) => {
    const name = useId();
    const photo = pipe(parseImage(draft.avatar.trim()), O.flatMap(avatarOf));

    return (
        <div class="avatar-row">
            <div class="avatar-frame" aria-hidden="true">
                <div class={`avatar-preview shape-${draft.shape}`}>
                    {O.isSome(photo) ? <img src={photo.value} alt="" /> : null}
                </div>
            </div>
            <div class="shapes" role="radiogroup" aria-label={text.images.shape}>
                {avatarShapes.map((shape) => (
                    <label key={shape} class="shape" title={text.images.shapes[shape]}>
                        <input
                            class="hidden-input"
                            type="radio"
                            name={name}
                            value={shape}
                            aria-label={text.images.shapes[shape]}
                            checked={draft.shape === shape}
                            onChange={() => change((d) => ({ ...d, shape }))}
                        />
                        {shapeIcons[shape]}
                    </label>
                ))}
            </div>
        </div>
    );
};

/** The background as the card will have it: its image, or its color */
const BackgroundPreview = ({ value }: { value: string }) => {
    const background = parseBackground(value.trim());
    const image = pipe(background, O.flatMap(backgroundImage), O.flatMap(backgroundOf));
    const color = pipe(
        background,
        O.flatMap((b) => (b.kind === "color" ? O.some(cssColor(b)) : O.none)),
    );

    return (
        <div
            class="background-preview"
            aria-hidden="true"
            style={O.isSome(color) ? { "--preview": color.value } : {}}
        >
            {O.isSome(image) ? <img src={image.value.src} alt="" /> : null}
        </div>
    );
};

const ImagesTab = ({ draft, change }: { draft: Draft; change: Change }) => (
    <>
        <Intro>{text.intro.images}</Intro>
        <ImagePicker
            texts={text.images.avatar}
            value={draft.avatar}
            onChange={(avatar) => change((d) => ({ ...d, avatar }))}
            sources={["library", "url", "none"]}
            shape={draft.shape}
        >
            <AvatarShapes draft={draft} change={change} />
        </ImagePicker>
        <ImagePicker
            texts={text.images.background}
            value={draft.background}
            onChange={(background) => change((d) => ({ ...d, background }))}
            sources={["library", "url", "color", "none"]}
        >
            <BackgroundPreview value={draft.background} />
        </ImagePicker>
    </>
);

// ============================================================================
// Look: the color and the glass, the text and how many entries show
// ============================================================================

type ThemeSlider = readonly [keyof Theme, string, number, string];

const colorSliders: ReadonlyArray<ThemeSlider> = [
    ["hue", text.look.sliders.hue, 360, "range-hue"],
    ["chroma", text.look.sliders.chroma, 100, "range-chroma"],
    ["lightness", text.look.sliders.lightness, 100, "range-lightness"],
];

const glassSliders: ReadonlyArray<ThemeSlider> = [
    ["alpha", text.look.sliders.alpha, 100, "range-amount"],
    ["blur", text.look.sliders.blur, 100, "range-amount"],
];

const LookTab = ({ draft, change }: { draft: Draft; change: Change }) => {
    const sliders = (list: ReadonlyArray<ThemeSlider>) =>
        list.map(([key, label, max, track]) => (
            <Slider
                key={key}
                label={label}
                value={draft.theme[key]}
                max={max}
                track={track}
                onChange={(value) => change((d) => ({ ...d, theme: { ...d.theme, [key]: value } }))}
            />
        ));

    return (
        <>
            <Intro>{text.intro.look}</Intro>
            {/* The grooves show the colors as they are now */}
            <div class="theme" style={themeStyle(O.some(draft.theme))}>
                <Group heading={text.look.color}>
                    <div class="sliders">{sliders(colorSliders)}</div>
                </Group>
                <Group heading={text.look.glass}>
                    <div class="sliders">{sliders(glassSliders)}</div>
                    <button
                        type="button"
                        class="text-button"
                        onClick={() => change((d) => ({ ...d, theme: DEFAULT_THEME }))}
                    >
                        <EditorIcon id="reset" />
                        {text.look.reset}
                    </button>
                </Group>
            </div>
            <TextColorPicker
                value={draft.textColor}
                onChange={(textColor) => change((d) => ({ ...d, textColor }))}
            />
            <div class="group">
                <label class="field">
                    <span>{text.look.visible}</span>
                    <select
                        class="input"
                        value={draft.maxDetails.trim()}
                        onChange={onInput((maxDetails) => change((d) => ({ ...d, maxDetails })))}
                    >
                        {/* The chosen choice and the arrow from the sprite, where the browser allows it */}
                        <button type="button">
                            <selectedcontent />
                            <EditorIcon id="chevron" />
                        </button>
                        {visibleOptions(draft.entries.length, draft.maxDetails).map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                    <small>{text.look.visibleHint}</small>
                </label>
            </div>
        </>
    );
};

// ============================================================================
// Editor
// ============================================================================

export const Editor = () => {
    const [steps, setSteps] = useState(() => H.start<Draft>(emptyDraft));
    const [tab, setTab] = useState<Tab>("content");
    const [expanded, setExpanded] = useState(false);
    // The form folded away, so the card is seen as a whole
    const [previewOnly, setPreviewOnly] = useState(false);
    // Whether the card of the editor's link is read yet, and could be
    const [start, setStart] = useState<"loading" | "read" | Unreadable>("loading");
    // Whether anything was changed here: from then on the work is what counts
    const [touched, setTouched] = useState(false);
    const draft = steps.present;
    const card = useMemo(() => linkedCard(draft), [draft]);
    const change: Change = (update) => {
        setTouched(true);
        setSteps((h) => H.record(h, update(h.present), Date.now()));
    };

    // Start from the card in the editor's own link, e.g. "Edit this card"
    useEffect(() => {
        void loadCard(window.location).then((result) => {
            if (result._tag === "Ok") {
                // What was typed while the link was read is not thrown away
                setSteps((h) => (H.canUndo(h) ? h : H.start(fromCard(result.value))));
                setStart("read");
            } else {
                setStart(result.error.type === "UnknownVersion" ? "newer" : "unreadable");
            }
        });
    }, []);

    const link = cardLink(CARD_BASE, card);

    // Keep the editor's link up to date, so a reload or bookmark keeps the work. Not
    // before its card is read, and a link that could not be read stays until a change.
    const keepsLink = start === "read" || (start !== "loading" && touched);
    useEffect(() => {
        if (keepsLink) {
            history.replaceState(null, "", `${window.location.pathname}#${encodeCard(card)}`);
        }
    }, [card, keepsLink]);

    const background = pipe(card.background, O.flatMap(backgroundImage), O.flatMap(backgroundOf));
    // The card's backdrop lies under the whole editor; only the stage takes its text color
    const look = {
        ...themeStyle(card.theme),
        ...backgroundStyle(card.background),
        ...textStyle(card.textColor),
    };
    const panel = {
        content: <ContentTab draft={draft} change={change} />,
        images: <ImagesTab draft={draft} change={change} />,
        look: <LookTab draft={draft} change={change} />,
        link: (
            <>
                <Intro>{text.intro.link}</Intro>
                <LinkTab link={link} name={card.name} />
            </>
        ),
    }[tab];

    return (
        <div class={`editor ${previewOnly ? "preview-only" : ""}`} style={look}>
            {O.isSome(background) ? (
                <img
                    class="backdrop"
                    src={background.value.src}
                    srcset={O.toUndefined(background.value.srcset)}
                    sizes="100vmax"
                    alt=""
                />
            ) : null}
            <header class="top-bar">
                <h1>
                    <EditorIcon id="snappy-line" />
                    <span class="title">{text.heading}</span>
                </h1>
                <div class="toolbar">
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.undo}
                        title={text.toolbar.undo}
                        disabled={!H.canUndo(steps)}
                        onClick={() => setSteps(H.undo)}
                    >
                        <EditorIcon id="undo" />
                    </button>
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.redo}
                        title={text.toolbar.redo}
                        disabled={!H.canRedo(steps)}
                        onClick={() => setSteps(H.redo)}
                    >
                        <EditorIcon id="redo" />
                    </button>
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.previewOnly}
                        title={text.toolbar.previewOnly}
                        aria-pressed={previewOnly}
                        onClick={() => setPreviewOnly((p) => !p)}
                    >
                        <EditorIcon id="sidebar" />
                    </button>
                    {/* Leaves the editor for the finished card, in the same window */}
                    <a
                        class="raised-button view-card"
                        href={link}
                        onClick={() => rememberInstalledCard(link)}
                    >
                        <Icon id="id-card-line" />
                        <span class="label">{text.done}</span>
                    </a>
                </div>
            </header>
            <main class="workspace">
                <section class="inspector" hidden={previewOnly}>
                    <TabList active={tab} select={setTab} />
                    <div
                        class="tab-panel"
                        id="tab-panel"
                        role="tabpanel"
                        aria-labelledby={`tab-${tab}`}
                    >
                        {(start === "newer" || start === "unreadable") && !touched ? (
                            <p class="load-notice" role="alert">
                                {text.unreadable[start]}
                            </p>
                        ) : null}
                        <form class="form" onSubmit={(event) => event.preventDefault()}>
                            {panel}
                        </form>
                    </div>
                </section>
                {/* The card as it will look: its glass and text on its own backdrop */}
                <section class="stage" aria-label={text.preview}>
                    <CardPage
                        card={card}
                        heading="h2"
                        expanded={expanded}
                        onToggle={() => setExpanded((e) => !e)}
                    />
                </section>
            </main>
        </div>
    );
};
