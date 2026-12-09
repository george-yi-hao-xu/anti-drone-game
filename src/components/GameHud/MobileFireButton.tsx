import { useEffect, type PointerEvent as ReactPointerEvent } from "react";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import { prepareGunfireAudio } from "~/systems/WeaponSystem/gunfireWebAudio";
import "./MobileFireButton.scss";

export const MobileFireButton = () => {
    useEffect(() => {
        const stopHeldFire = () => runtime.setFireHeld(false);
        const stopWhenHidden = () => {
            if (document.hidden) {
                runtime.clearFireInput();
            }
        };

        window.addEventListener("pointerup", stopHeldFire, true);
        window.addEventListener("pointercancel", stopHeldFire, true);
        window.addEventListener("touchend", stopHeldFire, true);
        window.addEventListener("touchcancel", stopHeldFire, true);
        window.addEventListener("blur", stopHeldFire);
        document.addEventListener("visibilitychange", stopWhenHidden);

        return () => {
            window.removeEventListener("pointerup", stopHeldFire, true);
            window.removeEventListener("pointercancel", stopHeldFire, true);
            window.removeEventListener("touchend", stopHeldFire, true);
            window.removeEventListener("touchcancel", stopHeldFire, true);
            window.removeEventListener("blur", stopHeldFire);
            document.removeEventListener("visibilitychange", stopWhenHidden);
            runtime.clearFireInput();
        };
    }, []);

    const stopFiring = (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();
        runtime.setFireHeld(false);
    };

    const startFiring = (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();

        if (event.isPrimary === false || game.phase !== "playing" || hud.reloading) {
            return;
        }

        event.currentTarget.setPointerCapture?.(event.pointerId);
        prepareGunfireAudio();
        runtime.requestFire();
        runtime.setFireHeld(hud.fireMode === "AUTO");
    };

    return (
        <button
            type="button"
            className="mobile-fire-button"
            aria-label="Fire weapon"
            disabled={hud.reloading}
            onPointerDown={startFiring}
            onPointerUp={stopFiring}
            onPointerCancel={stopFiring}
            onLostPointerCapture={stopFiring}
            onContextMenu={(event) => event.preventDefault()}
        >
            <span aria-hidden="true">Fire</span>
        </button>
    );
};
