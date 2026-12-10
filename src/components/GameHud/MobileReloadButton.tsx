import { observer } from "mobx-react-lite";
import type { MouseEvent as ReactMouseEvent } from "react";
import { canReload, requestReload } from "~/systems/WeaponSystem/weaponActions";
import "./MobileReloadButton.scss";

export const MobileReloadButton = observer(() => {
    const reload = (event: ReactMouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.stopPropagation();
        requestReload();
    };

    return (
        <button
            type="button"
            className="mobile-reload-button"
            aria-label="Reload weapon"
            disabled={!canReload()}
            onClick={reload}
            onContextMenu={(event) => event.preventDefault()}
        >
            <span className="mobile-reload-button__label" aria-hidden="true">
                R
            </span>
        </button>
    );
});
