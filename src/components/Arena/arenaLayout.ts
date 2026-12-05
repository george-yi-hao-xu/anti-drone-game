import {
    BUNKER_FLOOR_Y,
    BUNKER_OPENING_RADIUS,
    BUNKER_SIDES,
} from "./arenaTerrain";

export interface PositionPanelConfig {
    position: readonly [number, number, number];
    rotationY: number;
    label: string;
}

const NUM_MARK = BUNKER_SIDES;

export const BEARING_PANEL_RADIUS =
    BUNKER_OPENING_RADIUS * Math.cos(Math.PI / BUNKER_SIDES) - 0.01;
export const BEARING_PANEL_BASE_Y = BUNKER_FLOOR_Y + 0.3;

const panelRotationTowardOrigin = (x: number, z: number) => Math.atan2(-x, -z);

export const formatBearingLabel = (index: number) => {
    return Math.round(index * 360 / NUM_MARK)
        .toString()
        .padStart(3, "0");
};

export const BEARING_PANELS: PositionPanelConfig[] = Array.from(
    { length: NUM_MARK },
    (_, index) => {
        const angle = (index / NUM_MARK) * Math.PI * 2;
        const x = Math.sin(angle) * BEARING_PANEL_RADIUS;
        const z = -Math.cos(angle) * BEARING_PANEL_RADIUS;
        const label = formatBearingLabel(index);

        return {
            position: [x, BEARING_PANEL_BASE_Y, z] as const,
            rotationY: panelRotationTowardOrigin(x, z),
            label,
        };
    },
);
