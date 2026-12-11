import { Icon } from "./icon";
import { text } from "./text";

type InfoPageProps = Readonly<{
    /** The editor, empty */
    newLink: string;
    /** The editor, starting from this card */
    editLink: string;
}>;

export const InfoPage = ({ newLink, editLink }: InfoPageProps) => (
    <div class="glass info">
        <h1>{text.pages.info}</h1>
        <p>{text.info.text}</p>
        <p>
            {text.info.openSource}{" "}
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
                <Icon id="id-card-line" />
                {text.info.makeOwn}
            </a>
            <a href={editLink}>
                <Icon id="quill-pen-line" />
                {text.info.edit}
            </a>
        </div>
    </div>
);
