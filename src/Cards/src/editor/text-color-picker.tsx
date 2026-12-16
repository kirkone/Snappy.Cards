import { useRef } from "preact/hooks";
import * as O from "../fp/option";
import type { Color } from "../model/card";
import { ColorSliders } from "./color-sliders";
import { Group, Switch } from "./controls";
import { text } from "./text";

/** A color to start from: white, what the default glass shows */
const START_COLOR: Color = { hue: 0, chroma: 0, lightness: 100 };

/**
 * The color of the text: white or black as the glass needs, or one of the
 * user's own. No warning: whether it reads well shows in the preview at once.
 */
export const TextColorPicker = ({
    value,
    onChange,
}: Readonly<{ value: O.Option<Color>; onChange: (value: O.Option<Color>) => void }>) => {
    // Off and on again keeps the last own color
    const last = useRef(START_COLOR);
    if (O.isSome(value)) {
        last.current = value.value;
    }

    return (
        <Group heading={text.look.text}>
            <Switch
                label={text.look.own}
                on={O.isSome(value)}
                onChange={(own) => onChange(own ? O.some(last.current) : O.none)}
            />
            {O.isSome(value) ? (
                <ColorSliders color={value.value} onChange={(color) => onChange(O.some(color))} />
            ) : null}
            <small>{O.isSome(value) ? text.look.textOwnHint : text.look.textAutoHint}</small>
        </Group>
    );
};
