import * as O from "../fp/option";
import { Icon } from "./icon";
import { text } from "./text";

/** The icons of what Snappy Cards offers (#80), in the order of the texts */
const featureIcons: ReadonlyArray<string> = [
    "link",
    "qr-code-line",
    "id-card-line",
    "smartphone-line",
    "global-line",
    "palette-line",
];

const features = text.welcome.features.map((feature, index) => ({
    ...feature,
    icon: featureIcons[index] ?? "information-line",
}));

type WelcomePageProps = Readonly<{
    /** The editor, empty */
    newLink: string;
    /** A finished card to look at */
    exampleLink: string;
    /** Why the link shows no card, when it had one to show */
    notice: O.Option<string>;
}>;

/** Shown when the link carries no card (#4): what this is, and the way to the editor. */
export const WelcomePage = ({ newLink, exampleLink, notice }: WelcomePageProps) => (
    <div class="glass welcome">
        {O.isSome(notice) ? (
            <p class="notice" role="alert">
                <Icon id="information-line" />
                {notice.value}
            </p>
        ) : null}
        <h1>Snappy Cards</h1>
        <p class="lead">{text.welcome.lead}</p>
        <ul class="features">
            {features.map((feature) => (
                <li key={feature.title}>
                    <span class="feature-icon">
                        <Icon id={feature.icon} />
                    </span>
                    <strong>{feature.title}</strong>
                    <span>{feature.text}</span>
                </li>
            ))}
        </ul>
        <p class="note">
            {text.welcome.openSource}{" "}
            <a
                href="https://github.com/kirkone/Snappy.Cards"
                target="_blank"
                rel="noopener noreferrer"
            >
                GitHub
            </a>
            .
        </p>
        <div class="footer actions">
            <a href={newLink}>
                <Icon id="quill-pen-line" />
                {text.welcome.make}
            </a>
            <a href={exampleLink}>
                <Icon id="id-card-line" />
                {text.welcome.example}
            </a>
        </div>
    </div>
);
