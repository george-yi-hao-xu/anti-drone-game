export const ARENA_GROUND_RADIUS = 210;
export const ARENA_GRID_RADIUS = 120;
export const ARENA_GRID_DIVISIONS = 24;

export const BUNKER_OPENING_RADIUS = 6.5;
export const BUNKER_RIM_OUTER_RADIUS = 7.1;
export const BUNKER_FLOOR_Y = -2.4;

export interface GroundGridSegment {
    start: readonly [number, number];
    end: readonly [number, number];
    major: boolean;
}

export function createGroundGridSegments(
    radius = ARENA_GRID_RADIUS,
    divisions = ARENA_GRID_DIVISIONS,
    clipRadius = BUNKER_RIM_OUTER_RADIUS,
): GroundGridSegment[] {
    const segments: GroundGridSegment[] = [];
    const step = (radius * 2) / divisions;

    const addClippedLine = (offset: number, alongX: boolean) => {
        const major = Math.abs(offset) < 0.0001;

        if (Math.abs(offset) >= clipRadius) {
            segments.push({
                start: alongX ? [-radius, offset] : [offset, -radius],
                end: alongX ? [radius, offset] : [offset, radius],
                major,
            });
            return;
        }

        // trim
        const cut = Math.sqrt(clipRadius ** 2 - offset ** 2);
        segments.push(
            {
                start: alongX ? [-radius, offset] : [offset, -radius],
                end: alongX ? [-cut, offset] : [offset, -cut],
                major,
            },
            {
                start: alongX ? [cut, offset] : [offset, cut],
                end: alongX ? [radius, offset] : [offset, radius],
                major,
            },
        );
    };

    for (let index = 0; index <= divisions; index += 1) {
        const offset = -radius + index * step;
        addClippedLine(offset, true);
        addClippedLine(offset, false);
    }

    return segments;
}
