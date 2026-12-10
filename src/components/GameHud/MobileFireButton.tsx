import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import { prepareGunfireAudio } from "~/systems/WeaponSystem/gunfireWebAudio";
import { RifleIcon } from "./RifleIcon";
import "./MobileFireButton.scss";

interface MobileFireButtonProps {
    side?: "left" | "right";
}

export const MobileFireButton = ({ side = "right" }: MobileFireButtonProps) => {
    const activePointer = useRef<number | null>(null);

    useEffect(() => {
        const stopHeldFire = (event: PointerEvent) => {
            if (event.pointerId === activePointer.current) {
                activePointer.current = null;
                runtime.setFireHeld(false);
            }
        };
        const clearFire = () => {
            activePointer.current = null;
            runtime.clearFireInput();
        };
        const stopWhenHidden = () => {
            if (document.hidden) {
                clearFire();
            }
        };

        window.addEventListener("pointerup", stopHeldFire, true);
        window.addEventListener("pointercancel", stopHeldFire, true);
        window.addEventListener("blur", clearFire);
        document.addEventListener("visibilitychange", stopWhenHidden);

        return () => {
            window.removeEventListener("pointerup", stopHeldFire, true);
            window.removeEventListener("pointercancel", stopHeldFire, true);
            window.removeEventListener("blur", clearFire);
            document.removeEventListener("visibilitychange", stopWhenHidden);
            activePointer.current = null;
            runtime.clearFireInput();
        };
    }, []);

    const stopFiring = (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (event.pointerId !== activePointer.current) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        activePointer.current = null;
        runtime.setFireHeld(false);
    };

    const startFiring = (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();

        if (
            activePointer.current !== null ||
            game.phase !== "playing" ||
            hud.reloading ||
            (event.pointerType === "mouse" && event.button !== 0)
        ) {
            return;
        }

        activePointer.current = event.pointerId;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        prepareGunfireAudio();
        runtime.requestFire();
        runtime.setFireHeld(hud.fireMode === "AUTO");
    };

    return (
        <button
            type="button"
            className={`mobile-fire-button mobile-fire-button--${side}`}
            aria-label={side === "left" ? "Fire weapon (left)" : "Fire weapon"}
            disabled={hud.reloading}
            onPointerDown={startFiring}
            onPointerUp={stopFiring}
            onPointerCancel={stopFiring}
            onLostPointerCapture={stopFiring}
            onContextMenu={(event) => event.preventDefault()}
        >
            <RifleIcon />
        </button>
    );
};
