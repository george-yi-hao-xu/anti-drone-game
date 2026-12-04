import * as THREE from "three";
import { getTerrainHeight } from "./arenaTerrain";

type TreePlacement = readonly [
    x: number,
    z: number,
    rotationDegrees: number,
    scale: number,
];

const TREE_PLACEMENTS: readonly TreePlacement[] = [
    [-36, -20, 18, 0.82],
    [42, -28, 205, 0.94],
    [-55, -52, 112, 1.08],
    [61, -58, 286, 0.88],
    [-82, -36, 52, 1.16],
    [88, -42, 164, 1.02],
    [-110, -85, 238, 0.91],
    [115, -76, 329, 1.12],
    [-38, 45, 74, 0.86],
    [48, 55, 192, 1.05],
    [-72, 85, 306, 0.98],
    [78, 92, 136, 1.18],
    [-118, 45, 24, 1.08],
    [125, 60, 257, 0.9],
    [-145, -68, 148, 1.2],
    [150, -58, 344, 1.04],
];

// All trees reuse these few GPU resources; only their parent transform changes.
const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.42, 7, 6);
const longBranchGeometry = new THREE.CylinderGeometry(0.07, 0.2, 3, 5);
const shortBranchGeometry = new THREE.CylinderGeometry(0.06, 0.17, 2.4, 5);
const treeMaterial = new THREE.MeshStandardMaterial({
    color: "#3a2c24",
    roughness: 1,
    metalness: 0,
});

const DeadTree = () => (
    <group>
        <mesh
            castShadow
            position={[0, 3.4, 0]}
            geometry={trunkGeometry}
            material={treeMaterial}
        />
        <mesh
            castShadow
            position={[-0.75, 4.55, 0]}
            rotation={[0, 0, 0.75]}
            geometry={longBranchGeometry}
            material={treeMaterial}
        />
        <mesh
            castShadow
            position={[0.65, 5.05, 0.04]}
            rotation={[0.1, 0, -0.85]}
            geometry={shortBranchGeometry}
            material={treeMaterial}
        />
        <mesh
            castShadow
            position={[0.02, 3.9, 0.7]}
            rotation={[0.95, 0.2, 0]}
            geometry={shortBranchGeometry}
            material={treeMaterial}
        />
    </group>
);

export const DeadTrees = () => (
    <group dispose={null}>
        {TREE_PLACEMENTS.map(([x, z, rotationDegrees, scale]) => (
            <group
                key={`${x}:${z}`}
                position={[x, getTerrainHeight(x, z) - 0.08, z]}
                rotation={[0, THREE.MathUtils.degToRad(rotationDegrees), 0]}
                scale={scale}
            >
                <DeadTree />
            </group>
        ))}
    </group>
);
