import { useFrame, useThree } from "@react-three/fiber";
import { observer } from "mobx-react-lite";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getWeaponMuzzlePosition, MISSION } from "~/constants";
import { game } from "~/stores/GameStore";
import { runtime } from "~/stores/RuntimeStore";
import type { Burst } from "~/types/Burst";
import type { Tracer } from "~/types/Tracer";
import { ShellCasings } from "./ShellCasings";

const TracerEffect = ({ tracer }: { tracer: Tracer }) => {
    const mesh = useRef<THREE.Mesh>(null);
    const distance = tracer.start.distanceTo(tracer.end);

    useFrame(() => {
        if (!mesh.current || distance <= 0) {
            return;
        }

        const travelSeconds = distance / MISSION.bulletSpeed;
        const elapsed = Math.max(
            0,
            travelSeconds + MISSION.tracerSeconds - tracer.life,
        );
        const progress = Math.min(elapsed / travelSeconds, 1);

        mesh.current.position.lerpVectors(tracer.start, tracer.end, progress);
    });

    return (
        <mesh ref={mesh} position={tracer.start}>
            <sphereGeometry args={[0.08, 6, 6]} />
            <meshBasicMaterial
                color="#fff2a8"
                transparent
                opacity={0.9}
                depthWrite={false}
            />
        </mesh>
    );
};

const BurstEffect = ({ burst }: { burst: Burst }) => {
    const mesh = useRef<THREE.Mesh>(null);
    const material = useRef<THREE.MeshBasicMaterial>(null);

    useFrame(() => {
        const progress = 1 - Math.max(0, burst.life) / MISSION.burstSeconds;
        mesh.current?.scale.setScalar(0.35 + progress * 2.5);
        if (material.current) {
            material.current.opacity = Math.max(0, 0.9 - progress);
        }
    });

    return (
        <mesh ref={mesh} position={burst.position}>
            <icosahedronGeometry args={[0.8, 1]} />
            <meshBasicMaterial
                ref={material}
                color={burst.unsafe ? "#ff4d6d" : "#ffbd4a"}
                transparent
                opacity={0.9}
                depthWrite={false}
            />
        </mesh>
    );
};

const MuzzleFlash = () => {
    const group = useRef<THREE.Group>(null);
    const camera = useThree((state) => state.camera);
    const localMuzzle = useMemo(() => new THREE.Vector3(), []);

    useFrame(() => {
        if (!group.current) {
            return;
        }

        group.current.visible = runtime.muzzleFlash > 0;
        if (!group.current.visible) {
            return;
        }

        group.current.position
            .copy(localMuzzle.set(...getWeaponMuzzlePosition(runtime.aimProgress)))
            .applyQuaternion(camera.quaternion)
            .add(camera.position);
        group.current.quaternion.copy(camera.quaternion);
        group.current.scale.setScalar(0.75 + Math.random() * 0.4);
    });

    return (
        <group ref={group} visible={false}>
            <mesh>
                <octahedronGeometry args={[0.1, 0]} />
                <meshBasicMaterial color="#fff6b7" />
            </mesh>
            <pointLight color="#ffbd4a" intensity={2.5} distance={7} />
        </group>
    );
};

export const WeaponEffects = observer(() => {
    const effectRevision = runtime.effectRevision;

    useFrame((_, delta) => {
        if (game.phase === "playing") {
            runtime.updateEffects(Math.min(delta, 0.05));
        }
    });

    return (
        <>
            <ShellCasings />
            <group key={effectRevision}>
                <MuzzleFlash />
                {runtime.tracers.map((tracer) => (
                    <TracerEffect key={tracer.id} tracer={tracer} />
                ))}
                {runtime.bursts.map((burst) => (
                    <BurstEffect key={burst.id} burst={burst} />
                ))}
            </group>
        </>
    );
});
