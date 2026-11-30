import { describe, expect, it } from "vitest";
import { projectToRadar } from "./radarMath";

describe("projectToRadar", () => {
    it("keeps the player position in the center", () => {
        expect(projectToRadar(0, 0, 140)).toEqual({
            left: 50,
            top: 50,
            isOutOfRange: false,
            directionRadians: 0,
        });
    });

    it("projects world positions into the radar circle", () => {
        expect(projectToRadar(70, -70, 140)).toEqual({
            left: 71.5,
            top: 28.5,
            isOutOfRange: false,
            directionRadians: -Math.PI / 4,
        });
    });

    it("clamps distant drones to the radar edge and marks them as out of range", () => {
        const point = projectToRadar(280, 0, 140);

        expect(point).toEqual({
            left: 93,
            top: 50,
            isOutOfRange: true,
            directionRadians: 0,
        });
    });

    it.each([
        { x: 280, z: 0, angle: 0 },
        { x: -280, z: 0, angle: Math.PI },
        { x: 0, z: -280, angle: -Math.PI / 2 },
        { x: 0, z: 280, angle: Math.PI / 2 },
    ])("points an edge arrow toward $x, $z", ({ x, z, angle }) => {
        const point = projectToRadar(x, z, 140);

        expect(point.isOutOfRange).toBe(true);
        expect(point.directionRadians).toBeCloseTo(angle);
    });

    it("rotates contacts around the player heading", () => {
        const aheadAfterTurningLeft = projectToRadar(-70, 0, 140, Math.PI / 2);
        const rightAfterTurningLeft = projectToRadar(0, -70, 140, Math.PI / 2);

        expect(aheadAfterTurningLeft.left).toBeCloseTo(50);
        expect(aheadAfterTurningLeft.top).toBeCloseTo(28.5);
        expect(aheadAfterTurningLeft.directionRadians).toBeCloseTo(-Math.PI / 2);
        expect(rightAfterTurningLeft.left).toBeCloseTo(71.5);
        expect(rightAfterTurningLeft.top).toBeCloseTo(50);
        expect(rightAfterTurningLeft.directionRadians).toBeCloseTo(0);
    });
});
