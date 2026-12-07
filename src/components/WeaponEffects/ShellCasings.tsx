import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BUNKER_FLOOR_Y } from "~/components/Arena/arenaTerrain";
import { getWeaponViewPosition, WEAPON_MODEL_SCALE } from "~/constants";
import { game } from "~/stores/GameStore";
import { runtime } from "~/stores/RuntimeStore";

// 预先创建固定数量的弹壳并循环复用，避免自动射击时频繁创建和销毁 Mesh。
const CASING_POOL_SIZE = 24;
const CASING_LIFETIME = 2.4;
const CASING_FLOOR_Y = BUNKER_FLOOR_Y + 0.025;
// 枪械模型局部坐标中的抛壳口位置，正 X 方向是枪的右侧。
const CASING_EJECTION_LOCAL = [0.2, -0.02, 0.02] as const;

interface CasingState {
    mesh: THREE.Mesh | null;
    velocity: THREE.Vector3;
    angularVelocity: THREE.Vector3;
    life: number;
    settled: boolean;
}

export const ShellCasings = () => {
    const camera = useThree((state) => state.camera);
    // lastShot 用于判断这一帧是否发生了新的有效射击。
    const lastShot = useRef(runtime.lastShot);
    // 指向对象池中下一枚要复用的弹壳。
    const nextCasing = useRef(0);
    // 复用临时向量，避免在每次开火时产生短生命周期对象。
    const localPosition = useMemo(() => new THREE.Vector3(), []);
    const localVelocity = useMemo(() => new THREE.Vector3(), []);
    const casings = useRef<CasingState[]>(
        Array.from({ length: CASING_POOL_SIZE }, () => ({
            mesh: null,
            velocity: new THREE.Vector3(),
            angularVelocity: new THREE.Vector3(),
            life: 0,
            settled: false,
        })),
    );

    useFrame((_, delta) => {
        // 新任务开始时 lastShot 会重置为 -1，此时清空上一局遗留的弹壳。
        if (runtime.lastShot < lastShot.current) {
            lastShot.current = runtime.lastShot;
            casings.current.forEach((casing) => {
                casing.life = 0;
                if (casing.mesh) casing.mesh.visible = false;
            });
        }

        if (game.phase !== "playing") {
            return;
        }

        // registerShot() 会更新 runtime.lastShot，因此数值变化代表成功打出了一发子弹。
        if (runtime.lastShot >= 0 && runtime.lastShot !== lastShot.current) {
            lastShot.current = runtime.lastShot;
            const casing = casings.current[nextCasing.current];
            nextCasing.current = (nextCasing.current + 1) % CASING_POOL_SIZE;

            if (casing.mesh) {
                const viewPosition = getWeaponViewPosition(runtime.aimProgress);
                // 先得到抛壳口的相机局部坐标，再转换到 Three.js 世界坐标。
                casing.mesh.position
                    .copy(
                        localPosition.set(
                            viewPosition[0] +
                                CASING_EJECTION_LOCAL[0] * WEAPON_MODEL_SCALE,
                            viewPosition[1] +
                                CASING_EJECTION_LOCAL[1] * WEAPON_MODEL_SCALE,
                            viewPosition[2] +
                                CASING_EJECTION_LOCAL[2] * WEAPON_MODEL_SCALE,
                        ),
                    )
                    .applyQuaternion(camera.quaternion)
                    .add(camera.position);
                casing.mesh.rotation.set(
                    Math.random() * Math.PI,
                    Math.random() * Math.PI,
                    Math.random() * Math.PI,
                );
                casing.mesh.visible = true;
            }

            // 在枪械局部坐标中赋予向右、向上的随机初速度，然后跟随相机朝向旋转。
            casing.velocity
                .copy(
                    localVelocity.set(
                        5.35 + Math.random() * 0.5,
                        3 + Math.random() * 0.45,
                        (Math.random() - 1) * 2.5,
                    ),
                )
                .applyQuaternion(camera.quaternion);
            casing.angularVelocity.set(
                8 + Math.random() * 10,
                10 + Math.random() * 12,
                7 + Math.random() * 10,
            );
            casing.life = CASING_LIFETIME;
            casing.settled = false;
        }

        // 限制单帧物理步长，避免掉帧时弹壳一步穿过地面。
        const step = Math.min(delta, 0.05);
        casings.current.forEach((casing) => {
            if (!casing.mesh || casing.life <= 0) {
                return;
            }

            casing.life -= step;
            if (casing.life <= 0) {
                casing.mesh.visible = false;
                return;
            }
            if (casing.settled) {
                return;
            }

            // 简单的重力、位移和自转模拟。
            casing.velocity.y -= 9.8 * step;
            casing.mesh.position.addScaledVector(casing.velocity, step);
            casing.mesh.rotation.x += casing.angularVelocity.x * step;
            casing.mesh.rotation.y += casing.angularVelocity.y * step;
            casing.mesh.rotation.z += casing.angularVelocity.z * step;

            // 碰到堡垒地面后反弹并损失动量；速度足够小时直接静止，防止抖动。
            if (casing.mesh.position.y <= CASING_FLOOR_Y && casing.velocity.y < 0) {
                casing.mesh.position.y = CASING_FLOOR_Y;
                if (Math.abs(casing.velocity.y) < 0.65) {
                    casing.settled = true;
                    casing.angularVelocity.set(0, 0, 0);
                } else {
                    casing.velocity.y *= -0.38;
                    casing.velocity.x *= 0.72;
                    casing.velocity.z *= 0.72;
                    casing.angularVelocity.multiplyScalar(0.7);
                }
            }
        });
    });

    return (
        <group>
            {/* Mesh 只创建一次，之后由上面的对象池逻辑切换显示并更新位置。 */}
            {casings.current.map((casing, index) => (
                <mesh
                    key={index}
                    ref={(mesh) => {
                        casing.mesh = mesh;
                    }}
                    visible={false}
                    castShadow
                >
                    <cylinderGeometry args={[0.025, 0.025, 0.085, 8]} />
                    <meshStandardMaterial
                        color="#c99438"
                        roughness={0.36}
                        metalness={0.8}
                    />
                </mesh>
            ))}
        </group>
    );
};
