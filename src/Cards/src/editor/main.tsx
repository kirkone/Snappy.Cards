import { render } from "preact";
import { registerServiceWorker } from "../app/effects";
import { Editor } from "./editor";
import "../styles.css";
import "./editor.css";

const root = document.getElementById("app");

if (root) {
    render(<Editor />, root);
}

if (import.meta.env.PROD) {
    registerServiceWorker(import.meta.env.BASE_URL);
}
