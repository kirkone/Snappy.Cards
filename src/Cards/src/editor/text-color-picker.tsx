import { useRef } from "preact/hooks";
import * as O from "../fp/option";
import type { Color } from "../model/card";
import { ColorSliders } from "./color-sliders";
import { text } from "./text";

/** A color to start from: white, what the default glass shows */
const START_COLOR: Color = { hue: 0, chroma: 0, lightness: 100 };

const kinds = ["auto", "own"] as const;

/**
 * The color of the text: white or black as the glass needs, or one of the
 * user's own. No warning: whether it reads well shows in the preview at once.
 */
export const TextColorPicker = ({
    value,
    onChange,
}: Readonly<{ value: O.Option<Color>; onChange: (value: O.Option<Color>) => void }>) => {
    // Back to automatic and again keeps the last own color
    const last = useRef(START_COLOR);
    if (O.isSome(value)) {
        last.current = value.value;
    }

    return (
        <section class="group" aria-labelledby="text-color-heading">
            <h2 id="text-color-heading">{text.look.text}</h2>
            <div class="segmented" role="radiogroup" aria-labelledby="text-color-heading">
                {kinds.map((kind) => (
                    <label key={kind}>
                        <input
                            type="radio"
                            name="text-color-kind"
                            value={kind}
                            checked={O.isSome(value) === (kind === "own")}
                            onChange={() =>
                                onChange(kind === "own" ? O.some(last.current) : O.none)
                            }
                        />
                        <span>{text.look.textKinds[kind]}</span>
                    </label>
                ))}
            </div>
            {O.isSome(value) ? (
                <ColorSliders color={value.value} onChange={(color) => onChange(O.some(color))} />
            ) : null}
            <small>{O.isSome(value) ? text.look.textOwnHint : text.look.textAutoHint}</small>
        </section>
    );
};
