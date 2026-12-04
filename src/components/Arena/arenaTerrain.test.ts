import { describe, expect, it } from "vitest";
import { PLAYER_POSITION } from "~/constants";
import {
    BUNKER_FLOOR_Y,
    BUNKER_OPENING_RADIUS,
    BUNKER_RIM_BEVEL,
    BUNKER_RIM_HEIGHT,
    BUNKER_RIM_OUTER_RADIUS,
    getTerrainHeight,
    TERRAIN_MAX_ELEVATION,
} from "./arenaTerrain";

describe("arena terrain layout", () => {
    it("places the player deep in the bunker while preserving eye height", () => {
        expect(BUNKER_FLOOR_Y).toBe(-2.4);
        expect(PLAYER_POSITION[1]).toBe(0.8);
        expect(PLAYER_POSITION[1] - BUNKER_FLOOR_Y).toBeCloseTo(3.2);
    });

    it("keeps the bunker rim level", () => {
        for (let index = 0; index < 16; index += 1) {
            const angle = (index / 16) * Math.PI * 2;
            expect(
                getTerrainHeight(
                    Math.cos(angle) * BUNKER_RIM_OUTER_RADIUS,
                    Math.sin(angle) * BUNKER_RIM_OUTER_RADIUS,
                ),
            ).toBe(0);
        }
    });

    it("keeps the raised rim below eye level with a valid beveled top", () => {
        const rimThickness = BUNKER_RIM_OUTER_RADIUS - BUNKER_OPENING_RADIUS;

        expect(BUNKER_RIM_HEIGHT).toBeLessThan(PLAYER_POSITION[1]);
        expect(BUNKER_RIM_BEVEL).toBeLessThan(BUNKER_RIM_HEIGHT);
        expect(BUNKER_RIM_BEVEL * 2).toBeLessThan(rimThickness);
    });

    it("creates deterministic elevation within the configured limit", () => {
        for (let x = -210; x <= 210; x += 15) {
            for (let z = -210; z <= 210; z += 15) {
                const height = getTerrainHeight(x, z);
                expect(getTerrainHeight(x, z)).toBe(height);
                expect(Math.abs(height)).toBeLessThanOrEqual(
                    TERRAIN_MAX_ELEVATION,
                );
            }
        }
    });
});
