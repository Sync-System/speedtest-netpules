import { hydrate, render } from "preact";
import "./index.css";
import App from "./App.tsx";

const root = document.getElementById("root")!;

// Built pages arrive with their HTML already in place; the dev server's don't.
if (root.hasChildNodes()) hydrate(<App />, root);
else render(<App />, root);
