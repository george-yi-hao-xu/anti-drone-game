// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { hud } from "~/stores/HudStore";
import { createDrones, runtime } from "~/stores/RuntimeStore";
import { GameRadar } from "./GameRadar";

afterEach(() => {
    cleanup();
    hud.reset();
    runtime.reset();
});

describe("GameRadar", () => {
    it("uses a dot in range and a directional arrow beyond radar range", () => {
        const [nearDrone, farDrone] = createDrones();
        nearDrone.spawnAt = 0;
        nearDrone.position.set(70, 0, 0);
        farDrone.spawnAt = 0;
        farDrone.position.set(280, 0, 0);
        runtime.drones = [nearDrone, farDrone];
        runtime.setAim(0, runtime.pitch);
        hud.setElapsed(1);

        const { container } = render(<GameRadar />);
        const dot = container.querySelector(".game-radar__drone");
        const arrow = container.querySelector<HTMLElement>(".game-radar__drone-arrow");

        expect(dot).not.toBeNull();
        expect(arrow).not.toBeNull();
        expect(arrow?.style.left).toBe("93%");
        expect(arrow?.style.top).toBe("50%");
        expect(arrow?.style.transform).toContain("rotate(0rad)");
        expect(arrow?.style.transform).toContain("translateX(20px)");
    });
});
