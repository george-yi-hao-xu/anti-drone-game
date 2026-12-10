import { useEffect, useState } from "react";
import { RotateCw, Smartphone } from "lucide-react";
import { game } from "~/stores/GameStore";
import { runtime } from "~/stores/RuntimeStore";
import "./MobileOrientationGuard.scss";

const MOBILE_PORTRAIT_QUERY =
    "(orientation: portrait) and (hover: none) and (pointer: coarse)";

const matchesMobilePortrait = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(MOBILE_PORTRAIT_QUERY).matches;

export const MobileOrientationGuard = () => {
    const [portrait, setPortrait] = useState<boolean>(matchesMobilePortrait);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        if (typeof window.matchMedia !== "function") {
            return;
        }

        const mediaQuery = window.matchMedia(MOBILE_PORTRAIT_QUERY);
        const handleChange = () => {
            const isPortrait = mediaQuery.matches;
            setPortrait(isPortrait);

            if (isPortrait) {
                setDismissed(false);
                runtime.clearFireInput();
                game.pause();
            }
        };

        handleChange();
        mediaQuery.addEventListener("change", handleChange);

        return () => mediaQuery.removeEventListener("change", handleChange);
    }, []);

    if (!portrait || dismissed) {
        return null;
    }

    return (
        <div
            className="orientation-guard"
            role="dialog"
            aria-modal="true"
            aria-labelledby="orientation-guard-title"
        >
            <div className="orientation-guard__icon" aria-hidden="true">
                <Smartphone />
                {/* <RotateCw /> */}
            </div>
            <h1 id="orientation-guard-title">Rotate your device</h1>
            <p>This game is designed for landscape mode.</p>
            <button type="button" onClick={() => setDismissed(true)}>
                Continue with portrait
            </button>
        </div>
    );
};
