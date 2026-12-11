import sprite from "../assets/icons-editor.svg?no-inline";

/**
 * An icon only the editor uses, from its own sprite: a card never loads it.
 * Decorative, so screen readers skip it.
 */
export const EditorIcon = ({ id }: { id: string }) => (
    <svg class="icon" aria-hidden="true">
        <use href={`${sprite}#${id}`} />
    </svg>
);
