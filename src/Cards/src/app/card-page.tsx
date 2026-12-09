import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card } from "../model/card";
import { Icon } from "./icon";
import { avatarOf } from "./images";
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
        <p>A business card that lives entirely in its link.</p>
        <p>
            <a
                href="https://github.com/kirkone/Snappy.Cards"
                target="_blank"
                rel="noopener noreferrer"
            >
                Learn how to make your own on GitHub
            </a>
        </p>
    </div>
);

export const CardPage = ({ card, expanded, onToggle }: CardPageProps) => {
    const { visible, hidden } = visibleEntries(card.entries, card.maxDetails, expanded);
    const collapsible = visibleEntries(card.entries, card.maxDetails, false).hidden > 0;
    const name = pipe(
        card.name,
        O.getOrElse(() => ""),
    );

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
                    <div class="avatar" style={{ "--avatar": `url("${src}")` }}>
                        <img src={src} alt={name} />
                    </div>
                ))}
                <address class="details">
                    {optional(card.name, (n) => (
                        <h1 class="name ellipsis">{n}</h1>
                    ))}
                    {optional(card.job, (j) => (
                        <p class="job ellipsis">{j}</p>
                    ))}
                    <ul class="entries">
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
                            onClick={onToggle}
                        >
                            <Icon id={expanded ? "arrow-up-s-line" : "arrow-down-s-line"} />
                            {expanded ? "collapse" : `${hidden} more`}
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
