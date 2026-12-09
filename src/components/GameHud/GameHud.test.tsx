// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import { GameHud } from "./GameHud";

afterEach(() => {
    cleanup();
    game.returnToBriefing();
});

describe("GameHud", () => {
    it("is hidden outside an active mission", () => {
        render(<GameHud />);

        expect(screen.queryByLabelText("Combat status")).toBeNull();
    });

    it("shows current mission and weapon state", () => {
        game.start();
        hud.setElapsed(30);
        hud.setAmmo(7, 84);
        hud.takeDamage(25);
        hud.recordKill();

        render(<GameHud />);

        const timer = screen.getByLabelText("Mission timer");
        const health = screen.getByLabelText("Player health");

        expect(timer.textContent).toContain("0:30");
        expect(timer.parentElement?.classList.contains("game-hud__timer")).toBe(true);
        expect(health.textContent).toContain("75%");
        expect(health.parentElement?.classList.contains("game-hud__top-right")).toBe(true);
        expect(screen.getByLabelText("Drones destroyed").textContent).toContain("1");
        const fireMode = screen.getByLabelText("Automatic fire mode");
        const ammunition = screen.getByLabelText("Ammunition");
        expect(fireMode.children).toHaveLength(5);
        expect(ammunition.contains(fireMode)).toBe(true);
        expect(ammunition.textContent).toContain("07/ 84");
        expect(screen.queryByText("DEFENSE ACTIVE")).toBeNull();
    });

    it("uses one cartridge to indicate semi-automatic fire", () => {
        game.start();
        hud.setFireMode("SEMI");

        render(<GameHud />);

        expect(screen.getByLabelText("Semi-automatic fire mode").children).toHaveLength(1);
        expect(screen.queryByLabelText("Automatic fire mode")).toBeNull();
    });

    it("queues a shot and holds automatic fire until release", () => {
        game.start();
        const parentPointerDown = vi.fn();
        render(
            <div onPointerDown={parentPointerDown}>
                <GameHud />
            </div>,
        );

        const fireButton = screen.getByRole("button", { name: "Fire weapon" });
        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 1 });

        expect(runtime.fireQueued).toBe(true);
        expect(runtime.fireHeld).toBe(true);
        expect(parentPointerDown).not.toHaveBeenCalled();

        fireEvent.pointerUp(fireButton, { isPrimary: true, pointerId: 1 });
        expect(runtime.fireHeld).toBe(false);

        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 2 });
        fireEvent.pointerCancel(fireButton, { isPrimary: true, pointerId: 2 });
        expect(runtime.fireHeld).toBe(false);

        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 3 });
        fireEvent.pointerUp(window, { isPrimary: true, pointerId: 3 });
        expect(runtime.fireHeld).toBe(false);

        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 4 });
        fireEvent.touchEnd(window);
        expect(runtime.fireHeld).toBe(false);
    });

    it("queues one semi-automatic shot without holding fire", () => {
        game.start();
        hud.setFireMode("SEMI");
        render(<GameHud />);

        fireEvent.pointerDown(screen.getByRole("button", { name: "Fire weapon" }), {
            isPrimary: true,
            pointerId: 1,
        });

        expect(runtime.fireQueued).toBe(true);
        expect(runtime.fireHeld).toBe(false);
    });

    it("remains visible while a debug mission is frozen", () => {
        game.start();
        game.pause();

        render(<GameHud />);

        expect(screen.getByLabelText("Combat status")).toBeTruthy();
        expect(screen.getByLabelText("Mission timer").textContent).toContain("1:00");
    });

    it("shows the reload prompt only when the magazine is low and not reloading", () => {
        game.start();
        hud.setAmmo(4);

        const { rerender } = render(<GameHud />);

        expect(screen.getByText(/press r to reload/i)).toBeTruthy();

        hud.setAmmo(5);
        rerender(<GameHud />);
        expect(screen.queryByText(/press r to reload/i)).toBeNull();

        hud.setAmmo(4);
        hud.setReloading(true);
        rerender(<GameHud />);
        expect(screen.queryByText(/press r to reload/i)).toBeNull();

        hud.setReloading(false);
        hud.setAmmo(0);
        rerender(<GameHud />);
        expect(screen.queryByText(/press r to reload/i)).toBeNull();
    });
});
