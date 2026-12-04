import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import fragmentShader from "./overcastSky.frag.glsl?raw";
import vertexShader from "./overcastSky.vert.glsl?raw";

export const OvercastSky = () => {
    // 保存实际 ShaderMaterial，以便每帧更新 uTime。
    const material = useRef<THREE.ShaderMaterial>(null);

    // uniform 对象只创建一次，避免 React 每次渲染都重新分配 Color。
    const uniforms = useMemo(
        () => ({
            uTime: { value: 0 },
            uHorizonColor: { value: new THREE.Color("#a39d8d") },
            uZenithColor: { value: new THREE.Color("#68747a") },
            uCloudLightColor: { value: new THREE.Color("#a7a8a1") },
            uCloudDarkColor: { value: new THREE.Color("#58636a") },
        }),
        [],
    );

    // 把游戏运行时间传入 GPU。shader 利用它平移噪声采样坐标，形成云的运动。
    useFrame(({ clock }) => {
        if (material.current) {
            material.current.uniforms.uTime.value = clock.elapsedTime;
        }
    });

    return (
        // 天空球包围整个场景，不应被常规视锥裁剪掉，并且最先绘制。
        <mesh frustumCulled={false} renderOrder={-100}>
            <sphereGeometry args={[420, 48, 24]} />
            <shaderMaterial
                ref={material}
                uniforms={uniforms}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                // 相机位于球体内部，所以只绘制球面的背面。
                side={THREE.BackSide}
                // 天空永远在最远处，不写入深度，避免遮挡无人机和地形。
                depthWrite={false}
                // World.tsx 的场景雾只作用于实体；天空自身已有地平线雾化。
                fog={false}
                // 颜色已在 shader 中确定，不再经过 Three.js 色调映射。
                toneMapped={false}
            />
        </mesh>
    );
};
