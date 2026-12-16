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
                    <span class="option-name">{platformName(key)}</span>
                </option>
            ))}
        </optgroup>
        <optgroup label={text.entries.free}>
            {Object.keys(freeIcons).map((name) => (
                <option key={name} value={`x-${name}`}>
                    <Icon id={freeIconId(name)} />
                    <span class="option-name">{name}</span>
                </option>
            ))}
            {/* An icon the editor does not offer, from an older or hand-made link */}
            {current?.kind === "free" && !Object.hasOwn(freeIcons, current.icon) ? (
                <option value={`x-${current.icon}`}>
                    <Icon id={freeIconId(current.icon)} />
                    <span class="option-name">{current.icon}</span>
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
    count: number;
    change: Change;
    /** Says something to screen readers, e.g. where a moved entry is now */
    announce: (message: string) => void;
    remove: (index: number) => void;
}>;

const EntryRow = ({ entry, index, count, change, announce, remove }: EntryRowProps) => {
    const input = valueInput(entry.type);
    const name = typeLabel(entry.type);
    const row = useRef<HTMLLIElement>(null);
    const handle = useRef<HTMLButtonElement>(null);
    // A ref for the handlers, so the first move already counts; the state for the look
    const dragging = useRef(false);
    const [dragged, setDragged] = useState(false);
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

    const drag = (on: boolean) => {
        dragging.current = on;
        setDragged(on);
    };

    const dragTo = (y: number) => {
        const item = row.current;
        const list = item?.parentElement;
        if (item && list) {
            const to = dropIndex(list, item, y);
            change((d) => moveEntryTo(d, entry.id, to));
        }
    };

    const moveBy = (by: -1 | 1) => {
        const to = index + by;
        if (to >= 0 && to < count) {
            keepFocus.current = true;
            change((d) => moveEntry(d, entry.id, by));
            announce(text.entries.moved(name, to + 1, count));
        }
    };

    return (
        <li ref={row} class={`entry-row ${dragged ? "dragging" : ""}`}>
            <button
                ref={handle}
                type="button"
                class="entry-handle"
                aria-label={text.entries.move(name)}
                aria-describedby={MOVE_HINT_ID}
                onPointerDown={(event) => {
                    // The main button only: a right click opens the menu, as always
                    if (event.button === 0) {
                        event.currentTarget.setPointerCapture(event.pointerId);
                        drag(true);
                    }
                }}
                onPointerMove={(event) => {
                    if (dragging.current) {
                        dragTo(event.clientY);
                    }
                }}
                onPointerUp={() => drag(false)}
                onPointerCancel={() => drag(false)}
                onKeyDown={(event) => {
                    const by = ({ ArrowUp: -1, ArrowDown: 1 } as const)[
                        event.key as "ArrowUp" | "ArrowDown"
                    ];
                    if (by) {
                        event.preventDefault();
                        moveBy(by);
                    }
                }}
            >
                <EditorIcon id="grip" />
            </button>
            {/* Browsers without a customizable select show the kind as text, the icon beside it */}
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
                {/* The chosen kind as its icon alone, where the browser allows it */}
                <button type="button">
                    <selectedcontent />
                    <EditorIcon id="chevron" />
                </button>
                <TypeOptions current={entry.type} />
            </select>
            <input
                class="bare entry-value"
                aria-label={text.entries.value}
                inputMode={input.inputMode}
                placeholder={input.placeholder}
                value={entry.value}
                onInput={onInput((value) => update({ value }))}
            />
            <button
                type="button"
                class="entry-remove"
                aria-label={text.entries.remove(name)}
                onClick={() => {
                    change((d) => removeEntry(d, entry.id));
                    announce(text.entries.removed(name));
                    remove(index);
                }}
            >
                <EditorIcon id="close" />
            </button>
            {/* Shown while the entry is worked on, or when it holds a text */}
            <input
                class="bare entry-label"
                aria-label={text.entries.display}
                placeholder={text.entries.displayOptional}
                value={entry.label}
                onInput={onInput((label) => update({ label }))}
            />
        </li>
    );
};

export const Entries = ({ entries, change }: { entries: Draft["entries"]; change: Change }) => {
    const list = useRef<HTMLOListElement>(null);
    const add = useRef<HTMLSelectElement>(null);
    const [message, setMessage] = useState("");
    // Where an entry was removed: its button is gone, so the focus moves on
    const removedAt = useRef<number | undefined>(undefined);

    useEffect(() => {
        const at = removedAt.current;
        if (at === undefined) {
            return;
        }
        removedAt.current = undefined;
        const handles = list.current?.querySelectorAll<HTMLButtonElement>(".entry-handle");
        // The entry that took its place, else the one before, else "Add an entry"
        (handles?.[at] ?? handles?.[at - 1] ?? add.current)?.focus();
    }, [entries.length]);

    return (
        <section class="group" aria-labelledby="entries-heading">
            <h2 id="entries-heading">{text.entries.heading}</h2>
            <p id={MOVE_HINT_ID} hidden>
                {text.entries.moveHint}
            </p>
            <p class="sr-only" role="status">
                {message}
            </p>
            <ol ref={list} class="entry-list">
                {entries.map((entry, index) => (
                    <EntryRow
                        key={entry.id}
                        entry={entry}
                        index={index}
                        count={entries.length}
                        change={change}
                        announce={setMessage}
                        remove={(at) => {
                            removedAt.current = at;
                        }}
                    />
                ))}
            </ol>
            <select
                ref={add}
                class="text-button add-entry"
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
                {/* Where the browser allows it, the select looks like a button with a plus */}
                <button type="button">
                    <EditorIcon id="plus" />
                    {text.entries.add}
                </button>
                <option value="" disabled>
                    + {text.entries.add}
                </option>
                <TypeOptions />
            </select>
        </section>
    );
};
