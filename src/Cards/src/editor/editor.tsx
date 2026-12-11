import { useEffect, useMemo, useState } from "preact/hooks";
import { CardPage } from "../app/card-page";
import { loadCard, rememberInstalledCard } from "../app/effects";
import { Icon } from "../app/icon";
import { backgroundOf } from "../app/images";
import { appRoot } from "../app/root";
import {
    backgroundImage,
    backgroundStyle,
    textStyle,
    themeStyle,
    type Unreadable,
} from "../app/view-model";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import { type AvatarShape, avatarShapes, type Theme } from "../model/card";
import { encodeCard, parseShape } from "../model/url-codec";
import { BackgroundPicker } from "./background-picker";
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

// ============================================================================
// Content: name, job, footer and the entries
// ============================================================================

const ContentTab = ({ draft, change }: { draft: Draft; change: Change }) => {
    const setText = (key: "name" | "job" | "sub") => (value: string) =>
        change((d) => ({ ...d, [key]: value }));

    return (
        <>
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
// Images: avatar, its shape and the background
// ============================================================================

/** The forms of the avatar, as the editor names them (#87) */
const shapeOptions: ReadonlyArray<readonly [AvatarShape, string]> = avatarShapes.map(
    (shape) => [shape, text.images.shapes[shape]] as const,
);

const ImagesTab = ({ draft, change }: { draft: Draft; change: Change }) => (
    <div class="group">
        <ImagePicker
            label={text.images.avatar}
            value={draft.avatar}
            onChange={(avatar) => change((d) => ({ ...d, avatar }))}
        />
        <label class="field">
            <span>{text.images.shape}</span>
            <select
                value={draft.shape}
                onChange={onInput((value) =>
                    pipe(
                        parseShape(value),
                        O.match({
                            onNone: () => undefined,
                            onSome: (shape) => change((d) => ({ ...d, shape })),
                        }),
                    ),
                )}
            >
                {shapeOptions.map(([shape, label]) => (
                    <option key={shape} value={shape}>
                        {label}
                    </option>
                ))}
            </select>
        </label>
        <BackgroundPicker
            value={draft.background}
            onChange={(background) => change((d) => ({ ...d, background }))}
        />
    </div>
);

// ============================================================================
// Look: the glass and how many entries show
// ============================================================================

const themeSliders: ReadonlyArray<readonly [keyof Theme, string, number]> = [
    ["hue", text.look.sliders.hue, 360],
    ["chroma", text.look.sliders.chroma, 100],
    ["lightness", text.look.sliders.lightness, 100],
    ["alpha", text.look.sliders.alpha, 100],
    ["blur", text.look.sliders.blur, 100],
];

const LookTab = ({ draft, change }: { draft: Draft; change: Change }) => (
    <>
        {/* The tracks of the sliders show the current colors */}
        <section
            class="group"
            aria-labelledby="glass-heading"
            style={themeStyle(O.some(draft.theme))}
        >
            <h2 id="glass-heading">{text.look.glass}</h2>
            {themeSliders.map(([key, label, max]) => (
                <label key={key} class="slider">
                    <span>{label}</span>
                    <input
                        class={`range range-${key}`}
                        type="range"
                        min={0}
                        max={max}
                        value={draft.theme[key]}
                        onInput={onInput((value) =>
                            change((d) => ({ ...d, theme: { ...d.theme, [key]: Number(value) } })),
                        )}
                    />
                    {/* The slider tells screen readers its value itself */}
                    <output aria-hidden="true">{draft.theme[key]}</output>
                </label>
            ))}
            <button
                type="button"
                class="link-button"
                onClick={() => change((d) => ({ ...d, theme: DEFAULT_THEME }))}
            >
                {text.look.reset}
            </button>
        </section>
        <TextColorPicker
            value={draft.textColor}
            onChange={(textColor) => change((d) => ({ ...d, textColor }))}
        />
        <div class="group">
            <label class="field">
                <span>{text.look.visible}</span>
                <select
                    value={draft.maxDetails.trim()}
                    onChange={onInput((maxDetails) => change((d) => ({ ...d, maxDetails })))}
                >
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
    const look = {
        ...themeStyle(card.theme),
        ...backgroundStyle(card.background),
        ...textStyle(card.textColor),
    };
    const panel = {
        content: <ContentTab draft={draft} change={change} />,
        images: <ImagesTab draft={draft} change={change} />,
        look: <LookTab draft={draft} change={change} />,
        link: <LinkTab link={link} name={card.name} />,
    }[tab];

    return (
        <div class={`editor ${previewOnly ? "preview-only" : ""}`}>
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
                        <EditorIcon id="arrow-go-back-line" />
                    </button>
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.redo}
                        title={text.toolbar.redo}
                        disabled={!H.canRedo(steps)}
                        onClick={() => setSteps(H.redo)}
                    >
                        <EditorIcon id="arrow-go-forward-line" />
                    </button>
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.toolbar.previewOnly}
                        title={text.toolbar.previewOnly}
                        aria-pressed={previewOnly}
                        onClick={() => setPreviewOnly((p) => !p)}
                    >
                        <EditorIcon id="layout-left-line" />
                    </button>
                    {/* Leaves the editor for the finished card, in the same window */}
                    <a class="button" href={link} onClick={() => rememberInstalledCard(link)}>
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
                {/* The card as it will look: its theme on its own background */}
                <section class="stage" style={look} aria-label={text.preview}>
                    {O.isSome(background) ? (
                        <img
                            class="backdrop"
                            src={background.value.src}
                            srcset={O.toUndefined(background.value.srcset)}
                            sizes="100vmax"
                            alt=""
                        />
                    ) : null}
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
