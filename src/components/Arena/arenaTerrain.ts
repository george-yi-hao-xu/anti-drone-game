export const ARENA_GROUND_RADIUS = 210;

export const BUNKER_OPENING_RADIUS = 6.5;
export const BUNKER_RIM_OUTER_RADIUS = 7.1;
export const BUNKER_RIM_HEIGHT = 0.35;
export const BUNKER_RIM_BEVEL = 0.03;
export const BUNKER_FLOOR_Y = -2.4;

export const TERRAIN_MAX_ELEVATION = 2.1;
const TERRAIN_FULL_ELEVATION_RADIUS = 24;

/**
 * 
 * @param x x坐标
 * @param z z坐标
 * @returns 高度值；根据x，z，通过一系列正弦、余弦函数，生成连续、有变化韵律的地形
 */
export function getTerrainHeight(x: number, z: number): number {
    const radius = Math.hypot(x, z);

    if (radius <= BUNKER_RIM_OUTER_RADIUS + Number.EPSILON * 32) {
        return 0;
    }

    const blend = Math.min(
        1,
        Math.max(
            0,
            (radius - BUNKER_RIM_OUTER_RADIUS) /
                (TERRAIN_FULL_ELEVATION_RADIUS - BUNKER_RIM_OUTER_RADIUS),
        ),
    );
    const smoothBlend = blend * blend * (3 - 2 * blend);

    return (
        smoothBlend *
        1.2 *
        (Math.sin(x * 0.035) * Math.cos(z * 0.03) +
            0.5 * Math.sin((x + z) * 0.055) +
            0.25 * Math.cos(radius * 0.08))
    );
}
