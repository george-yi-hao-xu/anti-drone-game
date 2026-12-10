import { MISSION } from "~/constants";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import { playReloadSound } from "./reloadAudio";

export const canReload = () =>
    game.phase === "playing" &&
    !hud.reloading &&
    hud.ammo < MISSION.magazineSize &&
    hud.reserve > 0;

export const requestReload = () => {
    if (!canReload()) {
        return false;
    }

    hud.setReloading(true);
    hud.setMessage("RELOADING");
    runtime.beginReload();
    playReloadSound();

    return true;
};
