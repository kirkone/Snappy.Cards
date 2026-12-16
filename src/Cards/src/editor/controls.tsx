import type { ComponentChildren } from "preact";
import { useId } from "preact/hooks";

/*
 * The controls the tabs are built from, in the look of the editor: sliders in a
 * groove, choices as words on a line, and a switch.
 */

type SliderProps = Readonly<{
    label: string;
    value: number;
    max: number;
    /** What the groove shows: a class that sets `--track`, see the stylesheet */
    track: string;
    onChange: (value: number) => void;
}>;

/** A slider with its name and value above it; how far it is set is `--p`, from 0 to 1 */
export const Slider = ({ label, value, max, track, onChange }: SliderProps) => {
    const id = useId();

    return (
        <div class="slider" style={{ "--p": value / max }}>
            <label class="slider-name" for={id}>
                {label}
            </label>
            {/* The slider tells screen readers its value itself */}
            <output for={id} aria-hidden="true">
                {value}
            </output>
            <input
                id={id}
                class={`range ${track}`}
                type="range"
                min={0}
                max={max}
                value={value}
                onInput={(event) => onChange(Number(event.currentTarget.value))}
            />
        </div>
    );
};

type ChoicesProps<A extends string> = Readonly<{
    /** Names the group for screen readers */
    label: string;
    options: ReadonlyArray<readonly [A, string]>;
    value: A;
    onChange: (value: A) => void;
}>;

/** One of a few choices as words on a line, the chosen one lit; real radio buttons underneath */
export const Choices = <A extends string>({ label, options, value, onChange }: ChoicesProps<A>) => {
    const name = useId();

    return (
        <div class="choices" role="radiogroup" aria-label={label}>
            {options.map(([option, text]) => (
                <label key={option} class="choice">
                    <input
                        class="hidden-input"
                        type="radio"
                        name={name}
                        value={option}
                        checked={option === value}
                        onChange={() => onChange(option)}
                    />
                    <span>{text}</span>
                </label>
            ))}
        </div>
    );
};

type SwitchProps = Readonly<{
    label: string;
    on: boolean;
    onChange: (on: boolean) => void;
}>;

/** On or off, as a knob in a groove; a checkbox underneath, announced as a switch */
export const Switch = ({ label, on, onChange }: SwitchProps) => (
    <label class="switch">
        <span>{label}</span>
        <input
            class="switch-input"
            type="checkbox"
            role="switch"
            checked={on}
            /* The same as checked; Biome asks for it with the role */
            aria-checked={on}
            onChange={(event) => onChange(event.currentTarget.checked)}
        />
    </label>
);

/** A small heading over a part of a tab */
export const Group = ({
    heading,
    children,
}: Readonly<{ heading: string; children: ComponentChildren }>) => {
    const id = useId();

    return (
        <section class="group" aria-labelledby={id}>
            <h2 id={id}>{heading}</h2>
            {children}
        </section>
    );
};
