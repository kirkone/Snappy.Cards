import { useRef } from "preact/hooks";
import { Icon } from "../app/icon";
import { avatarOf, snappyImages, thumbnailOf } from "../app/images";
import { pipe } from "../fp/function";
import * as O from "../fp/option";
import { parseImage } from "../model/url-codec";

type ImagePickerProps = Readonly<{
    label: string;
    /** `snappy:<id>`, a URL or empty, as in the link */
    value: string;
    onChange: (value: string) => void;
}>;

/** A thumbnail of the chosen image, if the value is one */
const preview = (value: string): O.Option<string> =>
    pipe(parseImage(value.trim()), O.flatMap(avatarOf));

/**
 * Picks one of the built-in images or takes the URL of an own image.
 * The images are shown in a dialog and only load when it opens.
 */
export const ImagePicker = ({ label, value, onChange }: ImagePickerProps) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const thumbnail = preview(value);
    const choose = (next: string) => {
        onChange(next);
        dialog.current?.close();
    };

    return (
        <div class="image-picker">
            <span class="image-label">{label}</span>
            <div class="image-row">
                <button
                    type="button"
                    class="image-current"
                    aria-label={`Choose the ${label.toLowerCase()}`}
                    onClick={() => dialog.current?.showModal()}
                >
                    {O.isSome(thumbnail) ? (
                        <img src={thumbnail.value} alt="" />
                    ) : (
                        <Icon id="image-line" />
                    )}
                </button>
                <input
                    aria-label={`${label} as built-in image or URL`}
                    value={value}
                    placeholder="snappy:0001 or https://…"
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
            </div>
            <dialog
                ref={dialog}
                class="image-dialog"
                aria-label={`Choose the ${label.toLowerCase()}`}
            >
                <header>
                    <h2>Choose the {label.toLowerCase()}</h2>
                    <button
                        type="button"
                        class="image-close"
                        aria-label="Close"
                        onClick={() => dialog.current?.close()}
                    >
                        <Icon id="close-line" />
                    </button>
                </header>
                <div class="image-grid">
                    <button
                        type="button"
                        class="image-option image-none"
                        onClick={() => choose("")}
                    >
                        No image
                    </button>
                    {snappyImages.map((image) => {
                        const ref = `snappy:${image.id}`;

                        return (
                            <button
                                key={image.id}
                                type="button"
                                class="image-option"
                                aria-label={`Image ${image.id}`}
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
            </dialog>
        </div>
    );
};
