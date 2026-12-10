import { render } from "preact";
import { App } from "./app/app";
import { openRememberedCard, registerServiceWorker } from "./app/effects";
import { appRoot } from "./app/root";
import { lang } from "./i18n/lang";
import "./styles.css";

// Before the first render, so the installed app shows the card edited last
openRememberedCard();

// Screen readers and hyphenation follow the language of the interface
document.documentElement.lang = lang;

const root = document.getElementById("app");

if (root) {
    render(<App />, root);
}

// Only the built site works offline; in development it would cache stale modules
if (import.meta.env.PROD) {
    registerServiceWorker(appRoot);
}
