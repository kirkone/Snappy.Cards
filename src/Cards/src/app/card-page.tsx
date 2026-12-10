import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card } from "../model/card";
import { Icon } from "./icon";
import { avatarOf } from "./images";
import { appRoot } from "./root";
import { text } from "./text";
import { entryLink, isEmptyCard, visibleEntries } from "./view-model";

type CardPageProps = Readonly<{
    card: Card;
    expanded: boolean;
    onToggle: () => void;
}>;

const optional = <A,>(value: O.Option<A>, view: (a: A) => preact.ComponentChild) =>
    pipe(value, O.match({ onNone: () => null, onSome: view }));

const Intro = () => (
    <div class="details">
        <h1 class="name">Snappy Cards</h1>
        <p>{text.card.intro}</p>
        <p>
            <a href={`${appRoot}editor/`}>{text.card.makeOwn}</a>
        </p>
    </div>
);

export const CardPage = ({ card, expanded, onToggle }: CardPageProps) => {
    const { visible, hidden } = visibleEntries(card.entries, card.maxDetails, expanded);
    const collapsible = visibleEntries(card.entries, card.maxDetails, false).hidden > 0;
    if (isEmptyCard(card)) {
        return (
            <div class="glass card">
                <Intro />
            </div>
        );
    }

    return (
        <article class="glass card">
            <div class="card-body">
                {optional(O.flatMap(avatarOf)(card.avatar), (src) => (
                    <div
                        class={`avatar avatar-${O.getOrElse(() => "round")(card.shape)}`}
                        style={{ "--avatar": `url("${src}")` }}
                    >
                        {/* The name is right beside it, so the picture needs no text */}
                        <img src={src} alt="" />
                    </div>
                ))}
                <address class="details">
                    {optional(card.name, (n) => (
                        <h1 class="name ellipsis">{n}</h1>
                    ))}
                    {optional(card.job, (j) => (
                        <p class="job ellipsis">{j}</p>
                    ))}
                    <ul class="entries" id="entries">
                        {visible.map((entry, index) => {
                            const link = entryLink(entry);

                            return (
                                <li
                                    key={index}
                                    class={`entry ${expanded ? "appear" : ""}`}
                                    style={{ "--index": index }}
                                >
                                    {O.isSome(link.href) ? (
                                        <a
                                            href={link.href.value}
                                            aria-label={`${link.label}: ${link.caption}`}
                                            {...(link.external
                                                ? { target: "_blank", rel: "noopener noreferrer" }
                                                : {})}
                                        >
                                            <Icon id={link.icon} />
                                            <span class="ellipsis">{link.caption}</span>
                                        </a>
                                    ) : (
                                        <span class="text">
                                            <Icon id={link.icon} />
                                            <span class="ellipsis">{link.caption}</span>
                                        </span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                    {collapsible ? (
                        <button
                            type="button"
                            class="expand"
                            aria-expanded={expanded}
                            aria-controls="entries"
                            onClick={onToggle}
                        >
                            <Icon id={expanded ? "arrow-up-s-line" : "arrow-down-s-line"} />
                            {expanded ? text.card.collapse : text.card.more(hidden)}
                        </button>
                    ) : null}
                </address>
            </div>
            {optional(card.sub, (s) => (
                <div class="footer sub">
                    <span class="ellipsis">{s}</span>
                </div>
            ))}
        </article>
    );
};
