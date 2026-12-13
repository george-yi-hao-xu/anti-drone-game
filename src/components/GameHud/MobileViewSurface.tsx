import {
    useCallback,
    useEffect,
    useRef,
    type PointerEvent as ReactPointerEvent,
} from "react";
import { game } from "~/stores/GameStore";
import { runtime } from "~/stores/RuntimeStore";
import { applyPointerMovement } from "~/systems/PlayerControls/aimMath";
import "./MobileViewSurface.scss";

interface PointerPosition {
    x: number;
    y: number;
}

export const MobileViewSurface = () => {
    const activePointer = useRef<number | null>(null);
    const previousPosition = useRef<PointerPosition | null>(null);

    const resetDrag = useCallback(() => {
        activePointer.current = null;
        previousPosition.current = null;
    }, []);

    useEffect(() => {
        const stopActivePointer = (event: PointerEvent) => {
            if (event.pointerId === activePointer.current) {
                resetDrag();
            }
        };
        const stopWhenHidden = () => {
            if (document.hidden) {
                resetDrag();
            }
        };

        window.addEventListener("pointerup", stopActivePointer, true);
        window.addEventListener("pointercancel", stopActivePointer, true);
        window.addEventListener("blur", resetDrag);
        document.addEventListener("visibilitychange", stopWhenHidden);

        return () => {
            window.removeEventListener("pointerup", stopActivePointer, true);
            window.removeEventListener("pointercancel", stopActivePointer, true);
            window.removeEventListener("blur", resetDrag);
            document.removeEventListener("visibilitychange", stopWhenHidden);
            resetDrag();
        };
    }, [resetDrag]);

    const _startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (activePointer.current !== null || game.phase !== "playing") {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        activePointer.current = event.pointerId;
        previousPosition.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture?.(event.pointerId);
    };

    const _dragView = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerId !== activePointer.current || !previousPosition.current) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        const movementX = event.clientX - previousPosition.current.x;
        const movementY = event.clientY - previousPosition.current.y;
        previousPosition.current = { x: event.clientX, y: event.clientY };

        const aim = applyPointerMovement(
            runtime.yaw,
            runtime.pitch,
            movementX,
            movementY,
            game.sensitivity,
        );
        runtime.setAim(aim.yaw, aim.pitch);
    };

    const _stopDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerId !== activePointer.current) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        resetDrag();
    };

    return (
        <div
            className="mobile-view-surface"
            data-testid="mobile-view-surface"
            onPointerDown={_startDrag}
            onPointerMove={_dragView}
            onPointerUp={_stopDrag}
            onPointerCancel={_stopDrag}
            onLostPointerCapture={_stopDrag}
            onContextMenu={(event) => event.preventDefault()}
        />
    );
};
