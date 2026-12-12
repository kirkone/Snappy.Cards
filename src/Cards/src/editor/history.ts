/**
 * Undo and redo for the editor: the drafts before and after the current one.
 *
 * Typing a name changes the draft with every key. Changes that follow each other
 * closely become one step, so undo takes back a word or a slider move, not a letter.
 */

export type History<T> = Readonly<{
    past: ReadonlyArray<T>;
    present: T;
    future: ReadonlyArray<T>;
    /** When the draft last changed, in milliseconds; 0 after undo and redo */
    at: number;
}>;

/** Changes without a pause this long between them are one step */
export const STEP_PAUSE = 800;

/** How many steps undo keeps */
export const MAX_STEPS = 100;

export const start = <T>(present: T): History<T> => ({ past: [], present, future: [], at: 0 });

/**
 * The next draft. A change soon after the last one replaces it, a later one
 * becomes a step of its own. Either way, what was undone cannot be redone.
 */
export const record = <T>(history: History<T>, next: T, now: number): History<T> => {
    if (Object.is(next, history.present)) {
        return history;
    }
    const sameStep = history.past.length > 0 && now - history.at < STEP_PAUSE;

    return sameStep
        ? { ...history, present: next, future: [], at: now }
        : {
              past: [...history.past, history.present].slice(-MAX_STEPS),
              present: next,
              future: [],
              at: now,
          };
};

export const undo = <T>(history: History<T>): History<T> => {
    const previous = history.past.at(-1);

    return previous === undefined
        ? history
        : {
              past: history.past.slice(0, -1),
              present: previous,
              future: [history.present, ...history.future],
              at: 0,
          };
};

export const redo = <T>(history: History<T>): History<T> => {
    const [next, ...rest] = history.future;

    return next === undefined
        ? history
        : { past: [...history.past, history.present], present: next, future: rest, at: 0 };
};

export const canUndo = <T>(history: History<T>): boolean => history.past.length > 0;

export const canRedo = <T>(history: History<T>): boolean => history.future.length > 0;
