import { render } from "preact";
import { registerServiceWorker } from "../app/effects";
import { appRoot } from "../app/root";
import { lang } from "../i18n/lang";
import { Editor } from "./editor";
import { text } from "./text";
import "../styles.css";
import "./editor.css";

// Screen readers and hyphenation follow the language of the interface
document.documentElement.lang = lang;
document.title = text.title;

const root = document.getElementById("app");

if (root) {
    render(<Editor />, root);
}

if (import.meta.env.PROD) {
    registerServiceWorker(appRoot);
}
