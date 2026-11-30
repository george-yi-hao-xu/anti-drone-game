import { describe, expect, it } from "vitest";
import { PLAYER_POSITION } from "~/constants";
import {
    BUNKER_FLOOR_Y,
    BUNKER_RIM_OUTER_RADIUS,
    createGroundGridSegments,
} from "./arenaTerrain";

describe("arena terrain layout", () => {
    it("places the player deep in the bunker while preserving eye height", () => {
        expect(BUNKER_FLOOR_Y).toBe(-2.4);
        expect(PLAYER_POSITION[1]).toBe(0.8);
        expect(PLAYER_POSITION[1] - BUNKER_FLOOR_Y).toBeCloseTo(3.2);
    });

    it("clips every grid segment outside the bunker rim", () => {
        const segments = createGroundGridSegments();

        for (const segment of segments) {
            const endpointDistances = [segment.start, segment.end].map(([x, z]) =>
                Math.hypot(x, z),
            );

            expect(Math.min(...endpointDistances)).toBeGreaterThanOrEqual(
                BUNKER_RIM_OUTER_RADIUS,
            );
        }
    });
});
