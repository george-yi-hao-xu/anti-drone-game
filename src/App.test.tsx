// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

vi.mock("./components/GameCanvas/GameCanvas", () => ({
    GameCanvas: () => <div>Game scene</div>,
}));

vi.mock("./components/GameHud/GameHud", () => ({
    GameHud: () => <div>Game HUD</div>,
}));

vi.mock("./components/GameOverlay/GameOverlay", () => ({
    GameOverlay: () => <div>Game overlay</div>,
}));

afterEach(cleanup);

describe("App", () => {
    it("keeps the normal overlay outside debug mode", () => {
        render(<App />);

        expect(screen.getByText("Game overlay")).toBeTruthy();
    });

    it("shows the scene and HUD without an overlay in debug mode", () => {
        render(<App debugUi />);

        expect(screen.getByText("Game scene")).toBeTruthy();
        expect(screen.getByText("Game HUD")).toBeTruthy();
        expect(screen.queryByText("Game overlay")).toBeNull();
    });
});
