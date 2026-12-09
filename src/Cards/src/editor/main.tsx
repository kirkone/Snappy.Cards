import { render } from "preact";
import { Editor } from "./editor";
import "../styles.css";
import "./editor.css";

const root = document.getElementById("app");

if (root) {
    render(<Editor />, root);
}
