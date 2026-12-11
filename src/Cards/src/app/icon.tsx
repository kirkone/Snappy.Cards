import sprite from "../assets/icons.svg?url";
import freeSprite from "../assets/icons-free.svg?url";
import { isFreeOnlyIcon } from "../model/free-icons";

/**
 * An icon from the RemixIcon sprites; decorative, so screen readers skip it.
 *
 * Icons only free fields use sit in their own sprite, so a card without free
 * fields never loads them.
 */
export const Icon = ({ id }: { id: string }) => (
    <svg class="icon" aria-hidden="true">
        <use href={`${isFreeOnlyIcon(id) ? freeSprite : sprite}#${id}`} />
    </svg>
);
