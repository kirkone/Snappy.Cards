import { pipe } from "../fp/function";
import * as O from "../fp/option";
import type { Card } from "../model/card";
import { Icon } from "./icon";
import { avatarOf } from "./images";
import { text } from "./text";
import { entryLink, visibleEntries } from "./view-model";

type CardPageProps = Readonly<{
    card: Card;
    expanded: boolean;
    onToggle: () => void;
    /** The name heads the page; in the editor it sits below the editor's own heading */
    heading?: "h1" | "h2";
}>;

const optional = <A,>(value: O.Option<A>, view: (a: A) => preact.ComponentChild) =>
    pipe(value, O.match({ onNone: () => null, onSome: view }));

export const CardPage = ({ card, expanded, onToggle, heading: Heading = "h1" }: CardPageProps) => {
    const { visible, hidden } = visibleEntries(card.entries, card.maxDetails, expanded);
    const collapsible = visibleEntries(card.entries, card.maxDetails, false).hidden > 0;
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
                        <Heading class="name ellipsis">{n}</Heading>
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
