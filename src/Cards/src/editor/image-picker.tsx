import { useRef } from "preact/hooks";
import { Icon } from "../app/icon";
import { avatarOf, snappyImages, thumbnailOf } from "../app/images";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { BackgroundColor } from "../model/card";
import { backgroundToParam, parseBackgroundColor, parseImage } from "../model/url-codec";
import { text } from "./text";

type ImagePickerProps = Readonly<{
    label: string;
    /** `snappy:<id>`, a URL, `color:h.c.l` or empty, as in the link */
    value: string;
    onChange: (value: string) => void;
    /** Offers a color instead of an image, as the background does */
    colors?: boolean;
}>;

/** A color to start from: the light a card without background shows */
const START_COLOR: BackgroundColor = { kind: "color", hue: 265, chroma: 10, lightness: 60 };

const colorSliders: ReadonlyArray<readonly ["hue" | "chroma" | "lightness", string, number]> = [
    ["hue", text.look.sliders.hue, 360],
    ["chroma", text.look.sliders.chroma, 100],
    ["lightness", text.look.sliders.lightness, 100],
];

/** A thumbnail of the chosen image, if the value is one */
const preview = (value: string): O.Option<string> =>
    pipe(parseImage(value.trim()), O.flatMap(avatarOf));

const cssColor = ({ hue, chroma, lightness }: BackgroundColor): string =>
    `oklch(${lightness / 100} ${chroma / 250} ${hue})`;

/** Hue, colorfulness and lightness of a color, with tracks in its own colors */
const ColorSliders = ({
    color,
    onChange,
}: Readonly<{ color: BackgroundColor; onChange: (value: string) => void }>) => (
    <div
        class="color-sliders"
        style={{ "--h": color.hue, "--c": color.chroma, "--l": color.lightness }}
    >
        {colorSliders.map(([key, label, max]) => (
            <label key={key} class="slider">
                <span>{label}</span>
                <input
                    class={`range range-${key}`}
                    type="range"
                    min={0}
                    max={max}
                    value={color[key]}
                    onInput={(event) =>
                        onChange(
                            backgroundToParam({
                                ...color,
                                [key]: Number(event.currentTarget.value),
                            }),
                        )
                    }
                />
                {/* The slider tells screen readers its value itself */}
                <output aria-hidden="true">{color[key]}</output>
            </label>
        ))}
    </div>
);

/**
 * Picks one of the built-in images or takes the URL of an own image.
 * The images are shown in a dialog and only load when it opens.
 */
export const ImagePicker = ({ label, value, onChange, colors = false }: ImagePickerProps) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const thumbnail = preview(value);
    const color = colors ? parseBackgroundColor(value.trim()) : O.none;
    const choose = (next: string) => {
        onChange(next);
        dialog.current?.close();
    };

    return (
        <div class="image-picker">
            <span class="image-label">{label}</span>
            <div class="image-row">
                <button
                    type="button"
                    class="image-current"
                    aria-label={text.images.choose(label)}
                    onClick={() => dialog.current?.showModal()}
                >
                    {O.isSome(color) ? (
                        <span class="image-swatch" style={{ background: cssColor(color.value) }} />
                    ) : O.isSome(thumbnail) ? (
                        <img src={thumbnail.value} alt="" />
                    ) : (
                        <Icon id="image-line" />
                    )}
                </button>
                <input
                    aria-label={(colors ? text.images.inputWithColor : text.images.input)(label)}
                    value={value}
                    placeholder={text.images.placeholder}
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
            </div>
            {O.isSome(color) ? <ColorSliders color={color.value} onChange={onChange} /> : null}
            <dialog ref={dialog} class="image-dialog" aria-label={text.images.choose(label)}>
                <header>
                    <h2>{text.images.choose(label)}</h2>
                    <button
                        type="button"
                        class="image-close"
                        aria-label={text.images.close}
                        onClick={() => dialog.current?.close()}
                    >
                        <Icon id="close-line" />
                    </button>
                </header>
                <div class="image-grid">
                    <button
                        type="button"
                        class="image-option image-none"
                        onClick={() => choose("")}
                    >
                        {text.images.none}
                    </button>
                    {colors ? (
                        <button
                            type="button"
                            class="image-option image-color"
                            aria-pressed={O.isSome(color)}
                            onClick={() =>
                                choose(O.isSome(color) ? value : backgroundToParam(START_COLOR))
                            }
                        >
                            {text.images.color}
                        </button>
                    ) : null}
                    {snappyImages.map((image) => {
                        const ref = `snappy:${image.id}`;

                        return (
                            <button
                                key={image.id}
                                type="button"
                                class="image-option"
                                aria-label={text.images.image(image.id)}
                                aria-pressed={value.trim() === ref}
                                onClick={() => choose(ref)}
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
            </dialog>
        </div>
    );
};
