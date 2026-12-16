import type { ComponentChildren } from "preact";
import { useId, useRef, useState } from "preact/hooks";
import { snappyImages, thumbnailOf } from "../app/images";
import * as O from "../fp/option";
import type { AvatarShape, BackgroundColor } from "../model/card";
import { backgroundToParam, parseBackgroundColor } from "../model/url-codec";
import { ColorSliders } from "./color-sliders";
import { Choices } from "./controls";
import { heldChoice, type ImageSource, imageSource, shownSource } from "./draft";
import { EditorIcon } from "./editor-icon";
import { type ImageTexts, text } from "./text";

/** A color to start from: the light a card without background shows */
const START_COLOR = backgroundToParam({
    kind: "color",
    hue: 265,
    chroma: 10,
    lightness: 60,
} satisfies BackgroundColor);

type ImagePickerProps = Readonly<{
    /** The heading and labels of this image */
    texts: ImageTexts;
    /** `snappy:<id>`, a URL, `color:h.c.l` or empty, as in the link */
    value: string;
    onChange: (value: string) => void;
    /** Where the image may come from, in this order */
    sources: ReadonlyArray<ImageSource>;
    /** The built-in images are shown in this form, as the card will show them */
    shape?: AvatarShape;
    /** What the chosen image looks like, below the choice */
    children?: ComponentChildren;
}>;

/**
 * Where an image comes from, then only what that source needs: the built-in
 * images in a dialog, the field for a URL, or the sliders of a color. Switching
 * back and forth keeps the last value of each source.
 */
export const ImagePicker = ({
    texts,
    value,
    onChange,
    sources,
    shape,
    children,
}: ImagePickerProps) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const dialogHeading = useId();
    // The grid of images is only built while the dialog is open
    const [open, setOpen] = useState(false);
    // An empty field has no source of its own: the one just chosen
    const [chosen, setChosen] = useState<O.Option<ImageSource>>(O.none);
    // The value this picker wrote last; the choice only holds for that one
    const written = useRef<O.Option<string>>(O.none);
    const last = useRef({ library: "", url: "", color: START_COLOR });
    const color = parseBackgroundColor(value.trim());
    const source = shownSource(
        imageSource(value, heldChoice(chosen, value, written.current)),
        sources,
        O.isSome(color),
    );
    const write = (next: string) => {
        written.current = O.some(next);
        onChange(next);
    };

    if (source !== "none" && value.trim() !== "") {
        last.current[source] = value;
    }

    const choose = (next: ImageSource) => {
        const nextValue = next === "none" ? "" : last.current[next];

        setChosen(O.some(next));
        // Nothing changes for the card, so nothing to undo
        if (nextValue === value) {
            written.current = O.some(value);
        } else {
            write(nextValue);
        }
    };
    const show = () => {
        setOpen(true);
        dialog.current?.showModal();
    };

    return (
        <div class="group">
            <h2>{texts.heading}</h2>
            <Choices
                label={texts.source}
                options={sources.map((s) => [s, text.images.sources[s]] as const)}
                value={source}
                onChange={choose}
            />
            {source === "library" ? (
                <button type="button" class="text-button" onClick={show}>
                    <EditorIcon id="gallery" />
                    {text.images.choose}
                </button>
            ) : null}
            {source === "url" ? (
                <label class="field">
                    <span class="sr-only">{texts.url}</span>
                    <input
                        class="input"
                        inputMode="url"
                        value={value}
                        placeholder="https://…"
                        onInput={(event) => {
                            setChosen(O.some("url"));
                            write(event.currentTarget.value);
                        }}
                    />
                    <small>{text.images.urlHint}</small>
                </label>
            ) : null}
            {source === "color" && O.isSome(color) ? (
                <ColorSliders
                    color={color.value}
                    onChange={(next) => write(backgroundToParam({ kind: "color", ...next }))}
                />
            ) : null}
            {source === "none" ? <small>{texts.none}</small> : children}
            <dialog
                ref={dialog}
                class="image-dialog"
                aria-labelledby={dialogHeading}
                onClose={() => setOpen(false)}
            >
                <header>
                    <h2 id={dialogHeading}>{texts.dialog}</h2>
                    <button
                        type="button"
                        class="icon-button"
                        aria-label={text.images.close}
                        onClick={() => dialog.current?.close()}
                    >
                        <EditorIcon id="close" />
                    </button>
                </header>
                {open ? (
                    <div class={`image-grid ${shape ? `shape-${shape}` : "wide"}`}>
                        {snappyImages.map((image) => {
                            const ref = `snappy:${image.id}`;

                            return (
                                <button
                                    key={image.id}
                                    type="button"
                                    class="image-option"
                                    aria-label={text.images.image(image.id)}
                                    aria-pressed={value.trim() === ref}
                                    onClick={() => write(ref)}
                                >
                                    <img
                                        src={thumbnailOf(image)}
                                        alt=""
                                        loading="lazy"
                                        width={180}
                                        height={180}
                                    />
                                </button>
                            );
                        })}
                    </div>
                ) : null}
                <footer>
                    <button
                        type="button"
                        class="primary-button"
                        onClick={() => dialog.current?.close()}
                    >
                        {text.images.done}
                    </button>
                </footer>
            </dialog>
        </div>
    );
};
