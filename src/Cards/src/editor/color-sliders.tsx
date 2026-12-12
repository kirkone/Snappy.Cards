import type { Color } from "../model/card";
import { text } from "./text";

const sliders: ReadonlyArray<readonly [keyof Color, string, number]> = [
    ["hue", text.look.sliders.hue, 360],
    ["chroma", text.look.sliders.chroma, 100],
    ["lightness", text.look.sliders.lightness, 100],
];

/** Hue, colorfulness and lightness of a color, with tracks in its own colors */
export const ColorSliders = ({
    color,
    onChange,
}: Readonly<{ color: Color; onChange: (color: Color) => void }>) => (
    <div
        class="color-sliders"
        style={{ "--h": color.hue, "--c": color.chroma, "--l": color.lightness }}
    >
        {sliders.map(([key, label, max]) => (
            <label key={key} class="slider">
                <span>{label}</span>
                <input
                    class={`range range-${key}`}
                    type="range"
                    min={0}
                    max={max}
                    value={color[key]}
                    onInput={(event) =>
                        onChange({ ...color, [key]: Number(event.currentTarget.value) })
                    }
                />
                {/* The slider tells screen readers its value itself */}
                <output aria-hidden="true">{color[key]}</output>
            </label>
        ))}
    </div>
);
