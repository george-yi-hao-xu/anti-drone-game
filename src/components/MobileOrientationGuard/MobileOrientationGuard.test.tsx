// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { game } from "~/stores/GameStore";
import { runtime } from "~/stores/RuntimeStore";
import { MobileOrientationGuard } from "./MobileOrientationGuard";

const installMatchMedia = (initialMatches: boolean) => {
    let matches = initialMatches;
    const listeners = new Set<() => void>();
    const mediaQuery = {
        media: "(orientation: portrait) and (hover: none) and (pointer: coarse)",
        get matches() {
            return matches;
        },
        onchange: null,
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList;

    vi.stubGlobal("matchMedia", vi.fn(() => mediaQuery));

    return (nextMatches: boolean) => {
        matches = nextMatches;
        listeners.forEach((listener) => listener());
    };
};

afterEach(() => {
    cleanup();
    game.returnToBriefing();
    vi.unstubAllGlobals();
});

describe("MobileOrientationGuard", () => {
    it("asks touch-device users to rotate while in portrait", () => {
        installMatchMedia(true);

        render(<MobileOrientationGuard />);

        expect(screen.getByRole("dialog", { name: "Rotate your device" })).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Continue with portrait" }));
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("clears firing and pauses when a running game turns to portrait", () => {
        const setPortrait = installMatchMedia(false);
        game.start();
        runtime.requestFire();
        runtime.setFireHeld(true);
        render(<MobileOrientationGuard />);

        act(() => setPortrait(true));

        expect(game.phase).toBe("paused");
        expect(runtime.fireHeld).toBe(false);
        expect(runtime.fireQueued).toBe(false);
    });

    it("removes the guard after returning to landscape without auto-resuming", () => {
        const setPortrait = installMatchMedia(true);
        game.start();
        render(<MobileOrientationGuard />);

        act(() => setPortrait(false));

        expect(screen.queryByRole("dialog")).toBeNull();
        expect(game.phase).toBe("paused");
    });

    it("shows the guard again after a dismissed device returns to portrait", () => {
        const setPortrait = installMatchMedia(true);
        render(<MobileOrientationGuard />);
        fireEvent.click(screen.getByRole("button", { name: "Continue with portrait" }));

        act(() => setPortrait(false));
        act(() => setPortrait(true));

        expect(screen.getByRole("dialog", { name: "Rotate your device" })).toBeTruthy();
    });
});
