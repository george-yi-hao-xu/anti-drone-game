import { afterEach, describe, expect, it, vi } from "vitest";

describe("gunfire audio", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.resetModules();
    });

    it("cycles a four-voice pool for sustained automatic fire", async () => {
        const instances: FakeAudio[] = [];

        class FakeAudio {
            preload = "";
            volume = 1;
            currentTime = 1;
            play = vi.fn(() => Promise.resolve());

            constructor(readonly src: string) {
                instances.push(this);
            }
        }

        vi.stubGlobal("Audio", FakeAudio);

        const { playGunfireSound } = await import("./gunfireAudio");

        for (let shot = 0; shot < 5; shot += 1) {
            playGunfireSound();
        }

        expect(instances).toHaveLength(4);
        expect(
            instances.every((audio) => audio.src.endsWith("gunfire-cs-style.wav")),
        ).toBe(true);
        expect(instances.every((audio) => audio.preload === "auto")).toBe(true);
        expect(instances.every((audio) => audio.volume === 0.2)).toBe(true);
        expect(instances.map((audio) => audio.play.mock.calls.length)).toEqual([2, 1, 1, 1]);
        expect(instances.every((audio) => audio.currentTime === 0)).toBe(true);
    });
});
