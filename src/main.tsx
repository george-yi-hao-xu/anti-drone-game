import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/rajdhani/latin-500.css";
import "@fontsource/rajdhani/latin-600.css";
import "@fontsource/rajdhani/latin-700.css";
import "@fontsource/saira-stencil-one/400.css";
import { App } from "./App";
import { isDebugUiEnabled } from "./debugUi";
import { game } from "./stores/GameStore";
import "./main.scss";

const debugUi = isDebugUiEnabled(window.location.search);

if (debugUi) {
    game.start();
    game.pause();
}

const renderApp = () => {
    createRoot(document.getElementById("root")!).render(
        <StrictMode>
            <App debugUi={debugUi} />
        </StrictMode>,
    );
};

void document.fonts
    .load("400 196px 'Saira Stencil One'", "0123456789")
    .then(renderApp, renderApp);
