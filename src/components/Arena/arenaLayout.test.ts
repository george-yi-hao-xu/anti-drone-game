import { describe, expect, it } from "vitest";
import {
    BEARING_PANEL_BASE_Y,
    BEARING_PANEL_RADIUS,
    BEARING_PANELS,
    formatBearingLabel,
} from "./arenaLayout";
import { BUNKER_FLOOR_Y, BUNKER_OPENING_RADIUS } from "./arenaTerrain";

describe("arena panel layout", () => {
    it("formats twelve clockwise numeric bearings", () => {
        expect(BEARING_PANELS.map((panel) => panel.label)).toEqual([
            "000",
            "030",
            "060",
            "090",
            "120",
            "150",
            "180",
            "210",
            "240",
            "270",
            "300",
            "330",
        ]);
        expect(formatBearingLabel(1)).toBe("030");
    });

    it("mounts every bearing panel inside the bunker wall", () => {
        expect(BEARING_PANELS).toHaveLength(12);
        expect(BEARING_PANEL_RADIUS).toBeLessThan(BUNKER_OPENING_RADIUS);
        expect(BEARING_PANEL_BASE_Y).toBeGreaterThan(BUNKER_FLOOR_Y);

        for (const panel of BEARING_PANELS) {
            const [x, y, z] = panel.position;
            const distance = Math.hypot(x, z);
            const forwardX = Math.sin(panel.rotationY);
            const forwardZ = Math.cos(panel.rotationY);

            expect(y).toBe(BEARING_PANEL_BASE_Y);
            expect(forwardX).toBeCloseTo(-x / distance);
            expect(forwardZ).toBeCloseTo(-z / distance);
            expect(distance).toBeCloseTo(BEARING_PANEL_RADIUS);
        }
    });
});
