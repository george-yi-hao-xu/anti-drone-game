import { Arena } from "~/components/Arena/Arena";
import { DroneWave } from "~/components/DroneWave/DroneWave";
import { WeaponEffects } from "~/components/WeaponEffects/WeaponEffects";
import { WeaponModel } from "~/components/WeaponModel/WeaponModel";
import { OvercastSky } from "~/components/World/OvercastSky";
import { GameLoop } from "~/systems/GameLoop/GameLoop";
import { MissionSystem } from "~/systems/MissionSystem/MissionSystem";
import { PlayerControls } from "~/systems/PlayerControls/PlayerControls";
import { WeaponSystem } from "~/systems/WeaponSystem/WeaponSystem";

export const World = () => (
    <>
        <color attach="background" args={["#7f8583"]} />
        <fog attach="fog" args={["#96958c", 42, 175]} />

        <OvercastSky />

        <hemisphereLight args={["#c9d0d1", "#554f41", 1.65]} />
        <directionalLight
            castShadow
            color="#dedbd0"
            intensity={1.65}
            position={[-45, 65, 30]}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-far={180}
            shadow-camera-left={-90}
            shadow-camera-right={90}
            shadow-camera-top={90}
            shadow-camera-bottom={-90}
            shadow-radius={3}
            shadow-bias={-0.00015}
        />

        <Arena />
        <GameLoop />
        <PlayerControls />
        <WeaponModel />
        <WeaponSystem />
        <DroneWave />
        <MissionSystem />
        <WeaponEffects />
    </>
);
