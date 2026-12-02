import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MISSION } from "~/constants";
import sandbagBunkerUrl from "~/resources/models/sandbag-bunker.glb";
import concreteTextureUrl from "~/resources/textures/bunker-concrete.webp";
import grassTextureUrl from "~/resources/textures/terrain-grass.webp";
import { BEARING_PANELS, type PositionPanelConfig } from "./arenaLayout";
import {
    ARENA_GROUND_RADIUS,
    BUNKER_FLOOR_Y,
    BUNKER_OPENING_RADIUS,
    BUNKER_RIM_OUTER_RADIUS,
    createGroundGridSegments,
} from "./arenaTerrain";

const GUIDE_RINGS = [MISSION.safetyRadius, 50, 90];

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
    const [grassSource, concreteSource] = useLoader(THREE.TextureLoader, [
        grassTextureUrl,
        concreteTextureUrl,
    ]);
    const textures = useMemo(
        () => ({
            grass: cloneRepeatingTexture(grassSource, 64, 64),
            concreteWall: cloneRepeatingTexture(concreteSource, 8, 1),
            concreteFloor: cloneRepeatingTexture(concreteSource, 4, 4),
            concreteRim: cloneRepeatingTexture(concreteSource, 4, 4),
        }),
        [concreteSource, grassSource],
    );

    useEffect(
        () => () => {
            Object.values(textures).forEach((texture) => texture.dispose());
        },
        [textures],
    );

    return textures;
};

const GuideRing = ({ radius, color }: { radius: number; color: string }) => (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[radius - 0.12, radius + 0.12, 128]} />
        <meshBasicMaterial color={color} transparent opacity={0.72} />
    </mesh>
);

const GroundGrid = () => {
    const geometry = useMemo(() => {
        const positions: number[] = [];
        const colors: number[] = [];
        const majorColor = new THREE.Color("#5e91a2");
        const minorColor = new THREE.Color("#315b64");

        createGroundGridSegments().forEach(({ start, end, major }) => {
            const color = major ? majorColor : minorColor;
            positions.push(start[0], 0.025, start[1], end[0], 0.025, end[1]);
            colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
        });

        const gridGeometry = new THREE.BufferGeometry();
        gridGeometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(positions, 3),
        );
        gridGeometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        return gridGeometry;
    }, []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <lineSegments geometry={geometry}>
            <lineBasicMaterial vertexColors toneMapped={false} />
        </lineSegments>
    );
};

const SandbagBunker = () => {
    const gltf = useLoader(GLTFLoader, sandbagBunkerUrl);
    const scene = useMemo(() => {
        const clone = gltf.scene.clone(true);
        clone.traverse((object: THREE.Object3D) => {
            if (object instanceof THREE.Mesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });
        return clone;
    }, [gltf.scene]);

    return <primitive object={scene} dispose={null} />;
};

const PositionPanel = ({ position, rotationY, label }: PositionPanelConfig) => {
    const texture = useMemo(() => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = 256;
        canvas.height = 128;

        if (context) {
            context.fillStyle = "#343c2c";
            context.fillRect(0, 0, canvas.width, canvas.height);

            context.strokeStyle = "#c7c9a5";
            context.lineWidth = 7;
            context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

            context.fillStyle = "#8e9879";
            context.fillRect(15, canvas.height - 24, canvas.width - 30, 10);

            context.fillStyle = "#ecebd1";
            context.font = "900 76px monospace";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(label, canvas.width / 2, canvas.height / 2 - 4);
        }

        const panelTexture = new THREE.CanvasTexture(canvas);
        panelTexture.colorSpace = THREE.SRGBColorSpace;
        panelTexture.minFilter = THREE.LinearFilter;
        return panelTexture;
    }, [label]);

    useEffect(() => () => texture.dispose(), [texture]);

    const width = 2;
    const height = 1;
    const centerY = height / 2 + 0.05;

    return (
        <group position={[...position]} rotation={[0, rotationY, 0]}>
            <mesh castShadow receiveShadow position={[0, centerY, 0]}>
                <boxGeometry args={[width, height, 0]} />
                <meshStandardMaterial color="#293124" roughness={0.88} metalness={0.04} />
            </mesh>

            <mesh position={[0, centerY, 0.105]}>
                <planeGeometry args={[width * 0.94, height * 0.88]} />
                <meshBasicMaterial map={texture} toneMapped={false} fog={false} />
            </mesh>
        </group>
    );
};

export const Arena = () => {
    const textures = useArenaTextures();

    return (
        <group>
            {/* Flat terrain with an opening for the recessed emplacement. */}
            <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[BUNKER_OPENING_RADIUS, ARENA_GROUND_RADIUS, 128]} />
                <meshStandardMaterial map={textures.grass} roughness={0.96} />
            </mesh>

            <GroundGrid />

            {GUIDE_RINGS.map((radius, index) => (
                <GuideRing
                    key={radius}
                    radius={radius}
                    color={index === 0 ? "#ffcf5a" : "#8bc8d6"}
                />
            ))}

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

            <mesh
                receiveShadow
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.035, 0]}
            >
                <ringGeometry
                    args={[BUNKER_OPENING_RADIUS, BUNKER_RIM_OUTER_RADIUS, 96]}
                />
                <meshStandardMaterial
                    map={textures.concreteRim}
                    color="#747b78"
                    roughness={0.9}
                    metalness={0}
                />
            </mesh>

            <SandbagBunker />

            {BEARING_PANELS.map((panel) => (
                <PositionPanel key={`bearing-${panel.label}`} {...panel} />
            ))}
        </group>
    );
};
