import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import concreteTextureUrl from "~/resources/textures/bunker-concrete.webp";
import terrainTextureUrl from "~/resources/textures/terrain-scorched-soil.webp";
import { DeadTrees } from "./DeadTrees";
import {
    BEARING_PANEL_RADIUS,
    BEARING_PANELS,
    type PositionPanelConfig,
} from "./arenaLayout";
import {
    ARENA_GROUND_RADIUS,
    BUNKER_FLOOR_Y,
    BUNKER_OPENING_RADIUS,
    BUNKER_RIM_BEVEL,
    BUNKER_RIM_HEIGHT,
    BUNKER_RIM_OUTER_RADIUS,
    getTerrainHeight,
} from "./arenaTerrain";

const cloneRepeatingTexture = (
    source: THREE.Texture,
    repeatX: number,
    repeatY: number,
) => {
    const texture = source.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
};

const useArenaTextures = () => {
    const [terrainSource, concreteSource] = useLoader(THREE.TextureLoader, [
        terrainTextureUrl,
        concreteTextureUrl,
    ]);
    const textures = useMemo(
        () => ({
            terrain: cloneRepeatingTexture(terrainSource, 64, 64),
            concreteWall: cloneRepeatingTexture(concreteSource, 8, 1),
            concreteFloor: cloneRepeatingTexture(concreteSource, 4, 4),
            concreteRim: cloneRepeatingTexture(concreteSource, 4, 4),
        }),
        [concreteSource, terrainSource],
    );

    useEffect(
        () => () => {
            Object.values(textures).forEach((texture) => texture.dispose());
        },
        [textures],
    );

    return textures;
};

const Terrain = ({ texture }: { texture: THREE.Texture }) => {
    const geometry = useMemo(() => {
        const terrainGeometry = new THREE.RingGeometry(
            BUNKER_RIM_OUTER_RADIUS,
            ARENA_GROUND_RADIUS,
            128,
            64,
        );
        const positions = terrainGeometry.getAttribute("position");

        for (let index = 0; index < positions.count; index += 1) {
            const x = positions.getX(index);
            const z = -positions.getY(index);
            positions.setZ(index, getTerrainHeight(x, z));
        }

        positions.needsUpdate = true;
        terrainGeometry.computeVertexNormals();
        return terrainGeometry;
    }, []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} geometry={geometry}>
            <meshStandardMaterial map={texture} roughness={0.96} />
        </mesh>
    );
};

const BunkerRim = ({ texture }: { texture: THREE.Texture }) => {
    const geometry = useMemo(
        () =>
            // 旋转集合体，定义6个点，连成截面
            new THREE.LatheGeometry(
                [
                    new THREE.Vector2(BUNKER_OPENING_RADIUS, 0),
                    new THREE.Vector2(
                        BUNKER_OPENING_RADIUS,
                        BUNKER_RIM_HEIGHT - BUNKER_RIM_BEVEL,
                    ),
                    new THREE.Vector2(
                        BUNKER_OPENING_RADIUS + BUNKER_RIM_BEVEL,
                        BUNKER_RIM_HEIGHT,
                    ),
                    new THREE.Vector2(
                        BUNKER_RIM_OUTER_RADIUS - BUNKER_RIM_BEVEL,
                        BUNKER_RIM_HEIGHT,
                    ),
                    new THREE.Vector2(
                        BUNKER_RIM_OUTER_RADIUS,
                        BUNKER_RIM_HEIGHT - BUNKER_RIM_BEVEL,
                    ),
                    new THREE.Vector2(BUNKER_RIM_OUTER_RADIUS, 0),
                ],
                96,
            ),
        [],
    );

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <mesh castShadow receiveShadow geometry={geometry}>
            <meshStandardMaterial
                map={texture}
                color="#747b78"
                roughness={0.9}
                metalness={0}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
};

const NumericPositionPanel = ({ position, rotationY, label }: PositionPanelConfig) => {
    const texture = useMemo(() => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = 512;
        canvas.height = 256;

        if (context) {
            context.fillStyle = "#ecebd1";
            context.font = "400 196px 'Saira Stencil One'";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(label, canvas.width / 2, canvas.height / 2 - 4);

            // 随机擦除少量细小区域，模拟墙面喷漆斑驳脱落的效果。
            const STRENGTH = 1500
            for (let index = 0; index < STRENGTH; index += 1) {
                context.clearRect(
                    Math.random() * canvas.width,
                    Math.random() * canvas.height,
                    2 + Math.random() * 8,
                    2 + Math.random() * 2,
                );
            }
        }

        const panelTexture = new THREE.CanvasTexture(canvas);
        panelTexture.colorSpace = THREE.SRGBColorSpace;
        panelTexture.minFilter = THREE.LinearFilter;
        return panelTexture;
    }, [label]);

    useEffect(() => () => texture.dispose(), [texture]);

    // the number panels' siz
    const panelWidth = 3;
    const panelHeight = panelWidth / 2;
    const centerY = 0 + 0.2;
    const geometry = useMemo(() => {
        const curvedPlane = new THREE.PlaneGeometry(panelWidth, panelHeight, 12, 1);
        const positions = curvedPlane.getAttribute("position");

        for (let index = 0; index < positions.count; index += 1) {
            const x = positions.getX(index);
            positions.setZ(
                index,
                BEARING_PANEL_RADIUS -
                    Math.sqrt(BEARING_PANEL_RADIUS ** 2 - x ** 2),
            );
        }

        positions.needsUpdate = true;
        curvedPlane.computeVertexNormals();
        return curvedPlane;
    }, []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <group position={[...position]} rotation={[0, rotationY, 0]}>
            <mesh receiveShadow position={[0, centerY, 0]} geometry={geometry}>
                <meshStandardMaterial
                    map={texture}
                    transparent
                    alphaTest={0.1}
                    roughness={1}
                    metalness={0}
                    polygonOffset
                    polygonOffsetFactor={-1}
                />
            </mesh>
        </group>
    );
};

export const Arena = () => {
    const textures = useArenaTextures();

    return (
        <group>
            <Terrain texture={textures.terrain} />
            <DeadTrees />

            {/* Recessed player bunker. */}
            <mesh
                castShadow
                receiveShadow
                position={[0, BUNKER_FLOOR_Y / 2, 0]}
            >
                <cylinderGeometry
                    args={[
                        BUNKER_OPENING_RADIUS,
                        BUNKER_OPENING_RADIUS,
                        Math.abs(BUNKER_FLOOR_Y),
                        96,
                        1,
                        true,
                    ]}
                />
                <meshStandardMaterial
                    map={textures.concreteWall}
                    color="#777c78"
                    roughness={0.94}
                    metalness={0}
                    side={THREE.DoubleSide}
                />
            </mesh>

            <mesh receiveShadow position={[0, BUNKER_FLOOR_Y - 0.1, 0]}>
                <cylinderGeometry
                    args={[BUNKER_OPENING_RADIUS, BUNKER_OPENING_RADIUS, 0.2, 96]}
                />
                <meshStandardMaterial
                    map={textures.concreteFloor}
                    color="#69716f"
                    roughness={0.95}
                    metalness={0}
                />
            </mesh>

            <BunkerRim texture={textures.concreteRim} />

            {BEARING_PANELS.map((panel) => (
                <NumericPositionPanel key={`bearing-${panel.label}`} {...panel} />
            ))}
        </group>
    );
};
