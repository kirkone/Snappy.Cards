import { useRef, useState } from "preact/hooks";
import * as O from "../fp/option";
import type { BackgroundColor } from "../model/card";
import { backgroundToParam, parseBackgroundColor } from "../model/url-codec";
import { type BackgroundKind, backgroundKind } from "./draft";
import { ImagePicker } from "./image-picker";
import { text } from "./text";

type BackgroundPickerProps = Readonly<{
    /** `snappy:<id>`, a URL, `color:h.c.l` or empty, as in the link */
    value: string;
    onChange: (value: string) => void;
}>;

/** A color to start from: the light a card without background shows */
const START_COLOR: BackgroundColor = { kind: "color", hue: 265, chroma: 10, lightness: 60 };

const kinds: ReadonlyArray<BackgroundKind> = ["none", "image", "color"];

const colorSliders: ReadonlyArray<readonly ["hue" | "chroma" | "lightness", string, number]> = [
    ["hue", text.look.sliders.hue, 360],
    ["chroma", text.look.sliders.chroma, 100],
    ["lightness", text.look.sliders.lightness, 100],
];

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
 * The background: none, an image or a color, chosen first, then only what that
 * kind needs. Switching back and forth keeps the last image and the last color.
 */
export const BackgroundPicker = ({ value, onChange }: BackgroundPickerProps) => {
    // "Image" with no image chosen yet looks like "none" in the link
    const [imageWanted, setImageWanted] = useState(false);
    const last = useRef({ image: "", color: backgroundToParam(START_COLOR) });
    const kind = backgroundKind(value, imageWanted);
    const color = parseBackgroundColor(value.trim());

    if (kind === "image" && value !== "") {
        last.current.image = value;
    }
    if (O.isSome(color)) {
        last.current.color = value;
    }

    const choose = (next: BackgroundKind) => {
        setImageWanted(next === "image");
        onChange(next === "none" ? "" : last.current[next]);
    };

    return (
        <div class="background-picker">
            <span class="image-label" id="background-label">
                {text.images.background}
            </span>
            <div class="segmented" role="radiogroup" aria-labelledby="background-label">
                {kinds.map((k) => (
                    <label key={k}>
                        <input
                            type="radio"
                            name="background-kind"
                            value={k}
                            checked={kind === k}
                            onChange={() => choose(k)}
                        />
                        <span>{text.images.kinds[k]}</span>
                    </label>
                ))}
            </div>
            {kind === "image" ? (
                <>
                    <ImagePicker
                        label={text.images.background}
                        value={value}
                        onChange={onChange}
                        labelled
                        none={false}
                    />
                    <small>{text.images.backgroundHint}</small>
                </>
            ) : null}
            {O.isSome(color) ? <ColorSliders color={color.value} onChange={onChange} /> : null}
        </div>
    );
};
