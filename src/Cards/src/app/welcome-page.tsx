import { Icon } from "./icon";

type Feature = Readonly<{ icon: string; title: string; text: string }>;

/** What Snappy Cards offers, for the start page (#80). */
const features: ReadonlyArray<Feature> = [
    {
        icon: "link",
        title: "Private by design",
        text: "Everything on the card lives in its link. Nothing is sent to a server or stored there, so nobody can track it.",
    },
    {
        icon: "qr-code-line",
        title: "Shared in a snap",
        text: "Show the QR code, send the link, or share it straight from your phone.",
    },
    {
        icon: "id-card-line",
        title: "Into the address book",
        text: "Whoever opens your card saves you as a contact with one tap.",
    },
    {
        icon: "smartphone-line",
        title: "Always at hand",
        text: "Keep your card as a bookmark or add it to your home screen.",
    },
    {
        icon: "global-line",
        title: "Works everywhere",
        text: "Any up to date browser opens it, on every platform. No app, no account.",
    },
    {
        icon: "palette-line",
        title: "Yours to style",
        text: "Pick a background, colors and glass, and link all your profiles.",
    },
];

type WelcomePageProps = Readonly<{
    /** The editor, empty */
    newLink: string;
    /** A finished card to look at */
    exampleLink: string;
}>;

/** Shown when the link carries no card (#4): what this is, and the way to the editor. */
export const WelcomePage = ({ newLink, exampleLink }: WelcomePageProps) => (
    <div class="glass welcome">
        <h1>Snappy Cards</h1>
        <p class="lead">
            Your contact card as a link. Share it as a QR code or a link, and anyone can open it in
            the browser.
        </p>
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
            Free and open source on{" "}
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
                Make your card
            </a>
            <a href={exampleLink}>
                <Icon id="id-card-line" />
                See an example
            </a>
        </div>
    </div>
);
