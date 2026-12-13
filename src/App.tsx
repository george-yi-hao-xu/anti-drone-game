import { GameCanvas } from "./components/GameCanvas/GameCanvas";
import { GameHud } from "./components/GameHud/GameHud";
import { GameOverlay } from "./components/GameOverlay/GameOverlay";
import { MobileOrientationGuard } from "./components/MobileOrientationGuard/MobileOrientationGuard";

interface AppProps {
    debugUi?: boolean;
}

export const App = ({ debugUi = false }: AppProps) => (
    <main className="app">
        <GameCanvas />
        <GameHud />
        {!debugUi && <GameOverlay />}
        <MobileOrientationGuard />
    </main>
);
