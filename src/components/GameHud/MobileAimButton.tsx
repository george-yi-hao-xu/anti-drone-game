import { Crosshair } from "lucide-react";
import { observer } from "mobx-react-lite";
import type { MouseEvent as ReactMouseEvent } from "react";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import "./MobileAimButton.scss";

export const MobileAimButton = observer(() => {
    const toggleAim = (event: ReactMouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();

        if (game.phase !== "playing" || hud.reloading) {
            return;
        }

        runtime.setAiming(!runtime.aiming);
    };

    return (
        <button
            type="button"
            className="mobile-aim-button"
            aria-label="Toggle aim mode"
            aria-pressed={runtime.aiming}
            disabled={game.phase !== "playing" || hud.reloading}
            onClick={toggleAim}
            onContextMenu={(event) => event.preventDefault()}
        >
            <Crosshair aria-hidden="true" strokeWidth={2.2} />
        </button>
    );
});
