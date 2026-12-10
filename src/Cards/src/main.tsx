import { render } from "preact";
import { App } from "./app/app";
import { openRememberedCard, registerServiceWorker } from "./app/effects";
import "./styles.css";

// Before the first render, so the installed app shows the card edited last
openRememberedCard();

const root = document.getElementById("app");

if (root) {
    render(<App />, root);
}

// Only the built site works offline; in development it would cache stale modules
if (import.meta.env.PROD) {
    registerServiceWorker(import.meta.env.BASE_URL);
}
