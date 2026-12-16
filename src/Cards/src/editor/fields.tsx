import type { Draft } from "./draft";

/** Changes the draft; the editor keeps each change for undo */
export type Change = (update: (draft: Draft) => Draft) => void;

/**
 * Only the keyboard changes, the input stays `type="text"`: an url input would reject
 * "example.com", which the card accepts.
 */
export type InputMode = "text" | "tel" | "email" | "url" | "numeric";

export const onInput =
    (set: (value: string) => void) =>
    (event: Event): void =>
        set((event.currentTarget as HTMLInputElement | HTMLSelectElement).value);

type TextFieldProps = Readonly<{
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    hint?: string;
    inputMode?: InputMode;
}>;

export const TextField = ({
    label,
    value,
    onChange,
    placeholder,
    hint,
    inputMode,
}: TextFieldProps) => (
    <label class="field">
        <span>{label}</span>
        <input
            class="input"
            inputMode={inputMode}
            value={value}
            placeholder={placeholder}
            onInput={onInput(onChange)}
        />
        {hint ? <small class="focus-hint">{hint}</small> : null}
    </label>
);
