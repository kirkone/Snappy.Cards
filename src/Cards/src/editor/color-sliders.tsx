import type { Color } from "../model/card";
import { Slider } from "./controls";
import { text } from "./text";

const sliders: ReadonlyArray<readonly [keyof Color, string, number]> = [
    ["hue", text.look.sliders.hue, 360],
    ["chroma", text.look.sliders.chroma, 100],
    ["lightness", text.look.sliders.lightness, 100],
];

/** Hue, colorfulness and lightness of a color, with grooves in its own colors */
export const ColorSliders = ({
    color,
    onChange,
}: Readonly<{ color: Color; onChange: (color: Color) => void }>) => (
    <div class="sliders" style={{ "--h": color.hue, "--c": color.chroma, "--l": color.lightness }}>
        {sliders.map(([key, label, max]) => (
            <Slider
                key={key}
                label={label}
                value={color[key]}
                max={max}
                track={`range-${key}`}
                onChange={(value) => onChange({ ...color, [key]: value })}
            />
        ))}
    </div>
);
