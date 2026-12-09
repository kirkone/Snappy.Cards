import sprite from "../assets/remixicon.symbol.svg?url";

/** An icon from the RemixIcon sprite; decorative, so screen readers skip it. */
export const Icon = ({ id }: { id: string }) => (
    <svg class="icon" aria-hidden="true">
        <use href={`${sprite}#${id}`} />
    </svg>
);
