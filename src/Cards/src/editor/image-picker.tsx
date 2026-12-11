import { useId, useRef, useState } from "preact/hooks";
import { Icon } from "../app/icon";
import { avatarOf, snappyImages, thumbnailOf } from "../app/images";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import { parseImage } from "../model/url-codec";
import { EditorIcon } from "./editor-icon";
import { text } from "./text";

type ImagePickerProps = Readonly<{
    label: string;
    /** `snappy:<id>`, a URL or empty, as in the link */
    value: string;
    onChange: (value: string) => void;
    /** Inside a group that names it already, the picker shows no label of its own */
    labelled?: boolean;
    /** Whether the dialog offers "no image"; a group that has its own "none" leaves it out */
    none?: boolean;
}>;

/** A thumbnail of the chosen image, if the value is one */
const preview = (value: string): O.Option<string> =>
    pipe(parseImage(value.trim()), O.flatMap(avatarOf));

/**
 * Picks one of the built-in images or takes the URL of an own image.
 * The images are shown in a dialog and only load when it opens.
 */
export const ImagePicker = ({
    label,
    value,
    onChange,
    labelled = false,
    none = true,
}: ImagePickerProps) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const headingId = useId();
    // The grid of images is only built while the dialog is open
    const [open, setOpen] = useState(false);
    const thumbnail = preview(value);
    const show = () => {
        setOpen(true);
        dialog.current?.showModal();
    };
    const choose = (next: string) => {
        onChange(next);
        dialog.current?.close();
    };

    return (
        <div class="image-picker">
            {labelled ? null : <span class="image-label">{label}</span>}
            <div class="image-row">
                <button
                    type="button"
                    class="image-current"
                    aria-label={text.images.choose(label)}
                    onClick={show}
                >
                    {O.isSome(thumbnail) ? (
                        <img src={thumbnail.value} alt="" />
                    ) : (
                        <Icon id="image-line" />
                    )}
                    {/* A small badge says what a click does: add an image, or change it */}
                    <span class="image-badge" aria-hidden="true">
                        {O.isSome(thumbnail) ? (
                            <Icon id="quill-pen-line" />
                        ) : (
                            <span class="image-plus" />
                        )}
                    </span>
                </button>
                <input
                    aria-label={text.images.input(label)}
                    value={value}
                    placeholder={text.images.placeholder}
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
            </div>
            <dialog
                ref={dialog}
                class="image-dialog"
                aria-labelledby={headingId}
                onClose={() => setOpen(false)}
            >
                <header>
                    <h2 id={headingId}>{text.images.choose(label)}</h2>
                    <button
                        type="button"
                        class="image-close"
                        aria-label={text.images.close}
                        onClick={() => dialog.current?.close()}
                    >
                        <EditorIcon id="close-line" />
                    </button>
                </header>
                {open ? (
                    <div class="image-grid">
                        {none ? (
                            <button
                                type="button"
                                class="image-option image-none"
                                onClick={() => choose("")}
                            >
                                {text.images.none}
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
                ) : null}
            </dialog>
        </div>
    );
};
