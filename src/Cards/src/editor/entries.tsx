import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "../app/icon";
import { platformName } from "../app/view-model";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { EntryType } from "../model/card";
import { freeIconId, freeIcons } from "../model/free-icons";
import { platformKeys, platforms } from "../model/platforms";
import {
    addEntry,
    type Draft,
    type DraftEntry,
    moveEntry,
    moveEntryTo,
    removeEntry,
    typeFromValue,
    typeValue,
    updateEntry,
} from "./draft";
import { EditorIcon } from "./editor-icon";
import { type Change, type InputMode, onInput } from "./fields";
import { text } from "./text";

/*
 * The entries of the card: a list in type, each entry with its kind, value and
 * display text. A handle moves an entry, by dragging or with the arrow keys.
 */

/**
 * The kinds of entries. Each option carries its icon: browsers with a customizable
 * select show it in the list, the others show the text only.
 */
const TypeOptions = ({ current }: { current?: EntryType }) => (
    <>
        <optgroup label={text.entries.contact}>
            {platformKeys.map((key) => (
                <option key={key} value={platforms[key].param}>
                    <Icon id={platforms[key].icon} />
                    {platformName(key)}
                </option>
            ))}
        </optgroup>
        <optgroup label={text.entries.free}>
            {Object.keys(freeIcons).map((name) => (
                <option key={name} value={`x-${name}`}>
                    <Icon id={freeIconId(name)} />
                    {name}
                </option>
            ))}
            {/* An icon the editor does not offer, from an older or hand-made link */}
            {current?.kind === "free" && !Object.hasOwn(freeIcons, current.icon) ? (
                <option value={`x-${current.icon}`}>
                    <Icon id={freeIconId(current.icon)} />
                    {current.icon}
                </option>
            ) : null}
        </optgroup>
    </>
);

const valueInput = (type: EntryType): Readonly<{ inputMode: InputMode; placeholder: string }> => {
    if (type.kind === "free") {
        return { inputMode: "text", placeholder: text.entries.textOrLink };
    }
    switch (platforms[type.platform].kind) {
        case "phone":
            return { inputMode: "tel", placeholder: "+49 123 4567890" };
        case "mail":
            return { inputMode: "email", placeholder: "me@example.com" };
        case "web":
            return { inputMode: "url", placeholder: "example.com" };
        case "profile":
            return { inputMode: "text", placeholder: text.entries.username };
    }
};

/** The icon an entry gets on the card */
const typeIcon = (type: EntryType): string =>
    type.kind === "platform" ? platforms[type.platform].icon : freeIconId(type.icon);

/** How an entry is called in the labels of its buttons */
const typeLabel = (type: EntryType): string =>
    type.kind === "platform" ? platformName(type.platform) : type.icon;

const MOVE_HINT_ID = "entry-move-hint";

/**
 * Where a dragged entry belongs: after every other entry whose middle lies above
 * the pointer.
 */
const dropIndex = (list: Element, dragged: Element, y: number): number =>
    [...list.children].filter((item) => {
        if (item === dragged) {
            return false;
        }
        const box = item.getBoundingClientRect();

        return box.top + box.height / 2 < y;
    }).length;

type EntryRowProps = Readonly<{
    entry: DraftEntry;
    index: number;
    change: Change;
}>;

const EntryRow = ({ entry, index, change }: EntryRowProps) => {
    const input = valueInput(entry.type);
    const name = typeLabel(entry.type);
    const row = useRef<HTMLLIElement>(null);
    const handle = useRef<HTMLButtonElement>(null);
    const [dragging, setDragging] = useState(false);
    // Moving the row in the list takes the focus away; the handle gets it back
    const keepFocus = useRef(false);
    const update = (patch: Partial<Omit<DraftEntry, "id">>) =>
        change((d) => updateEntry(d, entry.id, patch));

    useEffect(() => {
        if (keepFocus.current) {
            keepFocus.current = false;
            handle.current?.focus();
        }
    }, [index]);

    const dragTo = (y: number) => {
        const item = row.current;
        const list = item?.parentElement;
        if (item && list) {
            const to = dropIndex(list, item, y);
            change((d) => moveEntryTo(d, entry.id, to));
        }
    };

    return (
        <li ref={row} class={`entry-tile ${dragging ? "dragging" : ""}`}>
            <span class="entry-icon">
                <Icon id={typeIcon(entry.type)} />
            </span>
            <select
                class="entry-kind"
                aria-label={text.entries.kind}
                value={typeValue(entry.type)}
                onChange={onInput((value) =>
                    pipe(
                        typeFromValue(value),
                        O.match({ onNone: () => undefined, onSome: (type) => update({ type }) }),
                    ),
                )}
            >
                <TypeOptions current={entry.type} />
            </select>
            <div class="row-actions">
                <button
                    ref={handle}
                    type="button"
                    class="entry-handle"
                    aria-label={text.entries.move(name)}
                    aria-describedby={MOVE_HINT_ID}
                    onPointerDown={(event) => {
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setDragging(true);
                    }}
                    onPointerMove={(event) => {
                        if (dragging) {
                            dragTo(event.clientY);
                        }
                    }}
                    onPointerUp={() => setDragging(false)}
                    onPointerCancel={() => setDragging(false)}
                    onKeyDown={(event) => {
                        const by = { ArrowUp: -1, ArrowDown: 1 }[event.key] as -1 | 1 | undefined;
                        if (by) {
                            event.preventDefault();
                            keepFocus.current = true;
                            change((d) => moveEntry(d, entry.id, by));
                        }
                    }}
                >
                    <EditorIcon id="draggable-line" />
                </button>
                <button
                    type="button"
                    aria-label={text.entries.remove(name)}
                    onClick={() => change((d) => removeEntry(d, entry.id))}
                >
                    <EditorIcon id="close-line" />
                </button>
            </div>
            <input
                class="entry-value"
                aria-label={text.entries.value}
                inputMode={input.inputMode}
                placeholder={input.placeholder}
                value={entry.value}
                onInput={onInput((value) => update({ value }))}
            />
            <input
                class="entry-label"
                aria-label={text.entries.display}
                placeholder={text.entries.displayOptional}
                value={entry.label}
                onInput={onInput((label) => update({ label }))}
            />
        </li>
    );
};

export const Entries = ({ entries, change }: { entries: Draft["entries"]; change: Change }) => (
    <section class="group" aria-labelledby="entries-heading">
        <h2 id="entries-heading">{text.entries.heading}</h2>
        <p id={MOVE_HINT_ID} hidden>
            {text.entries.moveHint}
        </p>
        <ol class="entry-tiles">
            {entries.map((entry, index) => (
                <EntryRow key={entry.id} entry={entry} index={index} change={change} />
            ))}
        </ol>
        <select
            class="add-entry"
            aria-label={text.entries.add}
            value=""
            onChange={(event) => {
                const select = event.currentTarget;
                pipe(
                    typeFromValue(select.value),
                    O.match({
                        onNone: () => undefined,
                        onSome: (type) => change((d) => addEntry(d, type)),
                    }),
                );
                select.value = "";
            }}
        >
            <option value="" disabled>
                + {text.entries.add}
            </option>
            <TypeOptions />
        </select>
    </section>
);
