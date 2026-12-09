import { render } from "preact";

// Placeholder until the card UI is rebuilt in phase 2 of #99.
const App = () => (
    <main>
        <h1>Snappy Cards</h1>
        <p>This version is being rebuilt. See issue #99.</p>
    </main>
);

const root = document.getElementById("app");

if (root !== null) {
    render(<App />, root);
}
