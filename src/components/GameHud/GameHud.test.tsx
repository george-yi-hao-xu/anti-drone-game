// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MISSION } from "~/constants";
import { game } from "~/stores/GameStore";
import { hud } from "~/stores/HudStore";
import { runtime } from "~/stores/RuntimeStore";
import { GameHud } from "./GameHud";

vi.mock("~/systems/WeaponSystem/reloadAudio", () => ({
    playReloadSound: vi.fn(),
}));

class MockPointerEvent extends MouseEvent {
    readonly pointerId: number;
    readonly pointerType: string;
    readonly isPrimary: boolean;

    constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 0;
        this.pointerType = init.pointerType ?? "";
        this.isPrimary = init.isPrimary ?? false;
    }
}

beforeAll(() => vi.stubGlobal("PointerEvent", MockPointerEvent));

afterAll(() => vi.unstubAllGlobals());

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

        expect(screen.getByRole("button", { name: "Fire weapon (left)" })).toBeTruthy();
        const fireButton = screen.getByRole("button", { name: "Fire weapon" });
        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 1, pointerType: "touch" });

        expect(runtime.fireQueued).toBe(true);
        expect(runtime.fireHeld).toBe(true);
        expect(parentPointerDown).not.toHaveBeenCalled();

        fireEvent.pointerUp(fireButton, { isPrimary: true, pointerId: 1, pointerType: "touch" });
        expect(runtime.fireHeld).toBe(false);

        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 2, pointerType: "touch" });
        fireEvent.pointerCancel(fireButton, { isPrimary: true, pointerId: 2, pointerType: "touch" });
        expect(runtime.fireHeld).toBe(false);

        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 3, pointerType: "touch" });
        fireEvent.pointerUp(window, { isPrimary: true, pointerId: 3, pointerType: "touch" });
        expect(runtime.fireHeld).toBe(false);

        fireEvent.pointerDown(fireButton, { isPrimary: true, pointerId: 4, pointerType: "touch" });
        fireEvent.pointerUp(window, { isPrimary: false, pointerId: 99, pointerType: "touch" });
        expect(runtime.fireHeld).toBe(true);
        fireEvent.pointerUp(window, { isPrimary: true, pointerId: 4, pointerType: "touch" });
        expect(runtime.fireHeld).toBe(false);
    });

    it("toggles mobile aim mode without bubbling to the view controls", () => {
        game.start();
        const parentClick = vi.fn();
        render(
            <div onClick={parentClick}>
                <GameHud />
            </div>,
        );

        const aimButton = screen.getByRole("button", { name: "Toggle aim mode" });
        expect(aimButton.getAttribute("aria-pressed")).toBe("false");

        fireEvent.click(aimButton);
        expect(runtime.aiming).toBe(true);
        expect(aimButton.getAttribute("aria-pressed")).toBe("true");
        expect(parentClick).not.toHaveBeenCalled();

        fireEvent.click(aimButton);
        expect(runtime.aiming).toBe(false);
        expect(aimButton.getAttribute("aria-pressed")).toBe("false");
    });

    it("reloads from the mobile ammo control without bubbling", () => {
        game.start();
        hud.setAmmo(10, 60);
        runtime.setFireHeld(true);
        runtime.setAiming(true);
        const parentClick = vi.fn();
        const { rerender } = render(
            <div onClick={parentClick}>
                <GameHud />
            </div>,
        );

        const getReloadButton = () =>
            screen.getByRole("button", { name: "Reload weapon" }) as HTMLButtonElement;
        const reloadButton = getReloadButton();

        expect(reloadButton.disabled).toBe(false);
        expect(screen.getByLabelText("Ammunition").contains(reloadButton)).toBe(true);

        fireEvent.click(reloadButton);

        expect(parentClick).not.toHaveBeenCalled();
        expect(hud.reloading).toBe(true);
        expect(hud.message).toBe("RELOADING");
        expect(runtime.fireHeld).toBe(false);
        expect(runtime.aiming).toBe(false);
        expect(runtime.reloadEnd).toBe(runtime.elapsed + MISSION.reloadSeconds);
        expect(getReloadButton().disabled).toBe(true);

        hud.setReloading(false);
        hud.setAmmo(MISSION.magazineSize, 60);
        rerender(<GameHud />);
        expect(getReloadButton().disabled).toBe(true);

        hud.setAmmo(10, 0);
        rerender(<GameHud />);
        expect(getReloadButton().disabled).toBe(true);

        hud.setAmmo(10, 60);
        game.pause();
        rerender(<GameHud />);
        expect(getReloadButton().disabled).toBe(true);
    });

    it("exits mobile aim mode when paused, reloading, or the mission ends", () => {
        game.start();
        const { rerender } = render(<GameHud />);
        const getAimButton = () =>
            screen.getByRole("button", { name: "Toggle aim mode" });

        fireEvent.click(getAimButton());
        expect(runtime.aiming).toBe(true);

        game.pause();
        rerender(<GameHud />);
        expect(runtime.aiming).toBe(false);
        expect((getAimButton() as HTMLButtonElement).disabled).toBe(true);

        game.resume();
        hud.setReloading(true);
        rerender(<GameHud />);
        expect((getAimButton() as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(getAimButton());
        expect(runtime.aiming).toBe(false);

        hud.setReloading(false);
        rerender(<GameHud />);
        fireEvent.click(getAimButton());
        expect(runtime.aiming).toBe(true);

        game.finish(false);
        rerender(<GameHud />);
        expect(runtime.aiming).toBe(false);
        expect(screen.queryByRole("button", { name: "Toggle aim mode" })).toBeNull();
    });

    it("drags anywhere on the mobile view surface while a second touch holds fire", () => {
        game.start();
        render(<GameHud />);

        const viewSurface = screen.getByTestId("mobile-view-surface");
        const fireButton = screen.getByRole("button", { name: "Fire weapon" });

        fireEvent.pointerDown(viewSurface, {
            clientX: 48,
            clientY: 56,
            isPrimary: true,
            pointerId: 10,
            pointerType: "touch",
        });
        fireEvent.pointerMove(viewSurface, {
            clientX: 88,
            clientY: 56,
            isPrimary: true,
            pointerId: 10,
            pointerType: "touch",
        });
        expect(runtime.yaw).toBeLessThan(0);

        fireEvent.pointerDown(fireButton, {
            isPrimary: false,
            pointerId: 11,
            pointerType: "touch",
        });
        expect(runtime.fireHeld).toBe(true);

        const releasedYaw = runtime.yaw;
        fireEvent.pointerUp(viewSurface, {
            isPrimary: true,
            pointerId: 10,
            pointerType: "touch",
        });
        fireEvent.pointerMove(viewSurface, {
            clientX: 120,
            clientY: 56,
            isPrimary: true,
            pointerId: 10,
            pointerType: "touch",
        });
        expect(runtime.yaw).toBe(releasedYaw);
        expect(runtime.fireHeld).toBe(true);

        fireEvent.pointerUp(fireButton, {
            isPrimary: false,
            pointerId: 11,
            pointerType: "touch",
        });
        expect(runtime.fireHeld).toBe(false);
    });

    it("lets a secondary touch drag the screen without stopping fire", () => {
        game.start();
        render(<GameHud />);

        const viewSurface = screen.getByTestId("mobile-view-surface");
        const fireButton = screen.getByRole("button", { name: "Fire weapon" });

        fireEvent.pointerDown(fireButton, {
            isPrimary: true,
            pointerId: 20,
            pointerType: "touch",
        });
        const initialPitch = runtime.pitch;
        fireEvent.pointerDown(viewSurface, {
            clientX: 56,
            clientY: 64,
            isPrimary: false,
            pointerId: 21,
            pointerType: "touch",
        });
        fireEvent.pointerMove(viewSurface, {
            clientX: 56,
            clientY: 24,
            isPrimary: false,
            pointerId: 21,
            pointerType: "touch",
        });

        expect(runtime.fireHeld).toBe(true);
        expect(runtime.pitch).toBeGreaterThan(initialPitch);

        fireEvent.pointerUp(fireButton, {
            isPrimary: true,
            pointerId: 20,
            pointerType: "touch",
        });
        expect(runtime.fireHeld).toBe(false);
        expect(runtime.pitch).toBeGreaterThan(initialPitch);

        fireEvent.pointerCancel(viewSurface, {
            isPrimary: false,
            pointerId: 21,
            pointerType: "touch",
        });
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
