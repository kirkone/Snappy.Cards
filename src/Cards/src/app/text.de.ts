import type { CardText } from "./text";

/** The texts of the card, its QR code and the start page, in German */
export const de: CardText = {
    defaultTitle: "Snappy Cards",
    pages: {
        card: "Karte",
        qr: "QR-Code und Teilen",
        info: "Über Snappy Cards",
    },
    pagesLabel: "Seiten",
    next: (page) => `Weiter: ${page}`,
    title: {
        nameAndJob: (name, job) => `Eine Karte von ${name} (${job})`,
        name: (name) => `Eine Karte von ${name}`,
        job: (job) => `Eine Karte: ${job}`,
        none: "Eine Karte über mich",
    },
    errors: {
        newer: "Dieser Link stammt aus einer neueren Version von Snappy Cards. Lade die Seite bitte neu.",
        unreadable:
            "In diesem Link steckt keine Karte, die sich lesen lässt. Bitte die Person, die ihn dir geschickt hat, um einen neuen.",
    },
    platforms: { phone: "Telefon", mail: "E-Mail", web: "Website" },
    card: {
        collapse: "weniger",
        more: (n) => `${n} weitere`,
    },
    qr: {
        label: "QR-Code mit dem Link zu dieser Karte",
        copyLink: "Link kopieren",
        share: "Teilen",
        copied: "Link kopiert",
        shareFailed: "Teilen hat nicht geklappt",
        vCardFailed: "Die vCard konnte nicht erstellt werden",
        tooLong:
            "Diese Karte enthält mehr, als ein QR-Code tragen kann. Ihr Link funktioniert trotzdem.",
        failed: "Der QR-Code konnte nicht erstellt werden. Der Link funktioniert trotzdem.",
    },
    info: {
        text: "Mit Snappy Cards teilst du deine Kontaktdaten mit anderen. Alle Daten dieser Karte stecken in ihrem Link und nirgends sonst. Damit das Teilen leichter geht, gibt es dazu einen QR-Code.",
        openSource: "Snappy Cards ist Open Source, den Code gibt es auf",
        makeOwn: "Eigene Karte erstellen",
        edit: "Diese Karte bearbeiten",
    },
    welcome: {
        lead: "Deine Kontaktkarte als Link. Teile sie als QR-Code oder Link, und jeder kann sie im Browser öffnen.",
        features: [
            {
                title: "Du behältst die Kontrolle",
                text: "Deine Daten liegen bei uns in keiner Datenbank, also gibt es dort nichts, was ein Datenleck preisgeben könnte. Die Karte steckt in ihrem Link, und du entscheidest, wer ihn bekommt.",
            },
            {
                title: "Im Nu geteilt",
                text: "Zeig den QR-Code, schick den Link oder teile ihn direkt vom Handy.",
            },
            {
                title: "Ab ins Adressbuch",
                text: "Wer deine Karte öffnet, speichert dich mit einem Tipp als Kontakt.",
            },
            {
                title: "Immer zur Hand",
                text: "Leg deine Karte als Lesezeichen ab oder auf den Startbildschirm.",
            },
            {
                title: "Läuft überall",
                text: "Jeder aktuelle Browser öffnet sie, auf jeder Plattform. Keine App, kein Konto.",
            },
            {
                title: "Ganz dein Stil",
                text: "Wähle Hintergrund, Farben und Glas, und verlinke all deine Profile.",
            },
        ],
        openSource: "Kostenlos und Open Source auf",
        make: "Eigene Karte erstellen",
        example: "Beispiel ansehen",
    },
};
