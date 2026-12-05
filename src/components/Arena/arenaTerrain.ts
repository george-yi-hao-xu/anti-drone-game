export const ARENA_GROUND_RADIUS = 210;

export const BUNKER_SIDES = 8;
// 外接圆半径
export const BUNKER_OPENING_RADIUS = 6.5;
export const BUNKER_RIM_OUTER_RADIUS = 7.1;
export const BUNKER_RIM_HEIGHT = 0.35;
export const BUNKER_RIM_BEVEL = 0.03;
export const BUNKER_FLOOR_Y = -2.4;
export const BUNKER_ROTATION_Y = Math.PI / BUNKER_SIDES;

export const TERRAIN_MAX_ELEVATION = 2.1;
const TERRAIN_FULL_ELEVATION_RADIUS = 24;

const normalizeAngleToFace = (angle: number) => {
    // 正八边形每隔一个 sectorAngle 就会重复相同的边界形状。
    const sectorAngle = (Math.PI * 2) / BUNKER_SIDES;

    // 先平移半个扇区，让每条平面的中心落在归一化区间的中央。
    const shiftedAngle = angle + sectorAngle / 2;

    // 将角度折叠到 [0, sectorAngle)；额外加一次 sectorAngle 用来修正 JS 的负数余数。
    const wrappedAngle =
        ((shiftedAngle % sectorAngle) + sectorAngle) % sectorAngle;

    // 再移回半个扇区，得到相对最近平面中心的角度：[-sectorAngle / 2, sectorAngle / 2)。
    return wrappedAngle - sectorAngle / 2;
};

/** Returns the distance from the bunker center to an octagon edge along a ray. */
export function getBunkerBoundaryRadius(
    circumradius: number,
    x: number,
    z: number,
): number {
    const angleFromNorth = Math.atan2(x, -z);
    const angleFromFaceCenter = normalizeAngleToFace(angleFromNorth);
    const apothem = circumradius * Math.cos(Math.PI / BUNKER_SIDES);

    return apothem / Math.cos(angleFromFaceCenter);
}

/**
 * 
 * @param x x坐标
 * @param z z坐标
 * @returns 高度值；根据x，z，通过一系列正弦、余弦函数，生成连续、有变化韵律的地形
 */
export function getTerrainHeight(x: number, z: number): number {
    const radius = Math.hypot(x, z);
    const bunkerBoundaryRadius = getBunkerBoundaryRadius(
        BUNKER_RIM_OUTER_RADIUS,
        x,
        z,
    );

    if (radius <= bunkerBoundaryRadius + Number.EPSILON * 32) {
        return 0;
    }

    const blend = Math.min(
        1,
        Math.max(
            0,
            (radius - bunkerBoundaryRadius) /
                (TERRAIN_FULL_ELEVATION_RADIUS - bunkerBoundaryRadius),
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
