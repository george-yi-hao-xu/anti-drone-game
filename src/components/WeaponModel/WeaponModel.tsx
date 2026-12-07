import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { getWeaponViewPosition, MISSION, WEAPON_MODEL_SCALE } from "~/constants";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import { getReloadHandTravel } from "./reloadAnimation";

const RECOIL_OFFSET = [0.8, -1.8, 1.5] as const;
const RELOAD_HAND_OFFSET = [-0.04, -0.78, 0.16] as const;

const MetalMaterial = ({ color = "#243541" }: { color?: string }) => (
    <meshStandardMaterial color={color} roughness={0.42} metalness={0.68} />
);

const PolymerMaterial = ({ color = "#223330" }: { color?: string }) => (
    <meshStandardMaterial color={color} roughness={0.82} metalness={0.08} />
);

const GloveMaterial = () => (
    <meshStandardMaterial color="#2f4940" roughness={0.94} />
);

const IronSightMaterial = () => (
    <meshStandardMaterial color="#111b1e" roughness={0.38} metalness={0.72} />
);

const Receiver = () => (
    <>
        <mesh castShadow position={[0, -0.055, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.065, 0.4, 12]} />
            <PolymerMaterial color="#263b38" />
        </mesh>
        <mesh castShadow position={[0, -0.08, 0.05]}>
            <boxGeometry args={[0.32, 0.24, 0.72]} />
            <MetalMaterial />
        </mesh>
        <mesh castShadow position={[0, 0.055, -0.08]}>
            <boxGeometry args={[0.27, 0.07, 0.54]} />
            <MetalMaterial color="#17262c" />
        </mesh>
        <mesh castShadow position={[-0.166, -0.06, 0.02]}>
            <boxGeometry args={[0.018, 0.14, 0.42]} />
            <MetalMaterial color="#42524d" />
        </mesh>
    </>
);

const HandguardAndBarrel = () => (
    <>
        <mesh castShadow position={[0, -0.035, -0.58]}>
            <boxGeometry args={[0.27, 0.19, 0.58]} />
            <PolymerMaterial color="#2b403b" />
        </mesh>
        {[-0.77, -0.61, -0.45].map((z) => (
            <mesh key={z} castShadow position={[0, -0.137, z]}>
                <boxGeometry args={[0.3, 0.025, 0.06]} />
                <MetalMaterial color="#18282a" />
            </mesh>
        ))}
        <mesh castShadow position={[0, 0.02, -1.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.04, 0.72, 16]} />
            <MetalMaterial color="#142126" />
        </mesh>
        <mesh castShadow position={[0, 0.02, -1.43]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.05, 0.14, 12]} />
            <MetalMaterial color="#0e181c" />
        </mesh>
    </>
);

const MagazineAndGrip = () => (
    <>
        <mesh castShadow position={[0, -0.34, -0.03]} rotation={[0.1, 0, 0]}>
            <boxGeometry args={[0.18, 0.4, 0.24]} />
            <PolymerMaterial color="#1d2d2c" />
        </mesh>
        <mesh castShadow position={[0, -0.31, 0.27]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.14, 0.35, 0.17]} />
            <PolymerMaterial color="#172625" />
        </mesh>
    </>
);

const IronSights = () => {
    const rearZ = -0.3;
    const rearEarX = 0.05;

    return (
        <>
            {/* Rear sight ears and front post align on the camera-center ray. */}
            <mesh castShadow position={[0, 0.13, rearZ]}>
                <boxGeometry args={[0.18, 0.06, 0.08]} />
                <IronSightMaterial />
            </mesh>
            {[-rearEarX, rearEarX].map((x) => (
                <mesh key={x} castShadow position={[x, 0.185, rearZ]}>
                    <boxGeometry args={[0.075, 0.09, 0.065]} />
                    <IronSightMaterial />
                </mesh>
            ))}
            <mesh castShadow position={[0, 0.08, -1.05]}>
                <boxGeometry args={[0.026, 0.29, 0.026]} />
                <IronSightMaterial />
            </mesh>
        </>
    );
};

const Arms = ({ leftArm }: { leftArm: RefObject<THREE.Group | null> }) => (
    <>
        <mesh castShadow position={[0.13, -0.36, 0.22]} scale={[0.9, 1.08, 0.86]}>
            <sphereGeometry args={[0.12, 16, 10]} />
            <GloveMaterial />
        </mesh>
        <mesh castShadow position={[0.24, -0.65, 0.43]} rotation={[0.48, 0, 0.28]}>
            <capsuleGeometry args={[0.11, 0.5, 6, 12]} />
            <meshStandardMaterial color="#344e45" roughness={0.95} />
        </mesh>
        <group ref={leftArm}>
            <mesh castShadow position={[-0.23, -0.52, -0.33]} rotation={[0.66, 0, -0.42]}>
                <capsuleGeometry args={[0.11, 0.54, 6, 12]} />
                <meshStandardMaterial color="#344e45" roughness={0.95} />
            </mesh>
        </group>
    </>
);

export const WeaponModel = () => {
    const camera = useThree((state) => state.camera);
    // 整个第一人称武器模型的根节点，视觉位移和旋转都施加在这里。
    const weapon = useRef<THREE.Group>(null);
    // 左手单独保存引用，以便换弹时独立移动而不影响整把枪。
    const leftArm = useRef<THREE.Group>(null);
    // 复用同一个 Vector3，避免在每一帧中创建临时对象。
    const localPosition = useMemo(() => new THREE.Vector3(), []);

    useFrame(() => {
        if (!weapon.current) {
            return;
        }

        // 暂停时仍显示武器，简报和结算画面则隐藏武器。
        weapon.current.visible = game.phase === "playing" || game.phase === "paused";

        // 根据瞄准进度，取得腰射位置和机瞄位置之间的当前基础位置。
        const viewPosition = getWeaponViewPosition(runtime.aimProgress);

        // recoil 开火时增大并逐帧衰减，乘以各轴偏移后形成视觉后坐力。
        localPosition.set(
            viewPosition[0] + runtime.recoil * RECOIL_OFFSET[0],
            viewPosition[1] + runtime.recoil * RECOIL_OFFSET[1],
            viewPosition[2] + runtime.recoil * RECOIL_OFFSET[2],
        );

        // 将相机局部坐标中的持枪位置旋转并平移到世界坐标。
        weapon.current.position
            .copy(localPosition)
            .applyQuaternion(camera.quaternion)
            .add(camera.position);

        // 枪支复制镜头方向，方向关系是 camera -> weapon。
        weapon.current.quaternion.copy(camera.quaternion);

        if (leftArm.current) {
            // 根据换弹时间计算手部行程，换弹结束后该值会回到 0。
            const handDropProgress = getReloadHandTravel(
                runtime.elapsed,
                runtime.reloadEnd,
                MISSION.reloadSeconds,
                hud.reloading,
            );
            // 左手离开护木去操作弹匣，然后按同一路径返回原位。
            leftArm.current.position.set(
                RELOAD_HAND_OFFSET[0] * handDropProgress,
                RELOAD_HAND_OFFSET[1] * handDropProgress,
                RELOAD_HAND_OFFSET[2] * handDropProgress,
            );
        }
    });

    return (
        <group ref={weapon}>
            <group scale={WEAPON_MODEL_SCALE}>
                <Receiver />
                <HandguardAndBarrel />
                <MagazineAndGrip />
                <IronSights />
                <Arms leftArm={leftArm} />
            </group>
        </group>
    );
};
