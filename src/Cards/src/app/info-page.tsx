import { Icon } from "./icon";

type InfoPageProps = Readonly<{
    /** The editor, empty */
    newLink: string;
    /** The editor, starting from this card */
    editLink: string;
}>;

export const InfoPage = ({ newLink, editLink }: InfoPageProps) => (
    <div class="glass info">
        <h1>About Snappy Cards</h1>
        <p>
            Snappy Cards is for sharing your contact information with others. All the data of this
            card is stored in its link, nowhere else. To make sharing easier, a QR code is generated
            as well.
        </p>
        <p>
            It is open source, the code can be found on{" "}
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
                Make your own card
            </a>
            <a href={editLink}>
                <Icon id="quill-pen-line" />
                Edit this card
            </a>
        </div>
    </div>
);
