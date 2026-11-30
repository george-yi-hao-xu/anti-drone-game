import { describe, expect, it } from "vitest";
import {
    BUNKER_FLOOR_Y,
    BUNKER_RIM_OUTER_RADIUS,
    createGroundGridSegments,
} from "./arenaTerrain";

describe("arena terrain layout", () => {
    it("places the bunker floor below the surrounding terrain", () => {
        expect(BUNKER_FLOOR_Y).toBeLessThan(0);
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
