import { afterEach, describe, expect, it, vi } from "vitest";

describe("Web Audio gunfire", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.resetModules();
    });

    it("decodes once and creates a lightweight source for each shot", async () => {
        const sources: FakeBufferSource[] = [];
        const gain = {
            gain: { value: 1 },
            connect: vi.fn(),
        };
        const decodedBuffer = { id: "gunfire" };

        class FakeBufferSource {
            buffer: unknown = null;
            onended: (() => void) | null = null;
            connect = vi.fn();
            disconnect = vi.fn();
            start = vi.fn();
        }

        const context = {
            state: "running",
            destination: {},
            createGain: vi.fn(() => gain),
            createBufferSource: vi.fn(() => {
                const source = new FakeBufferSource();
                sources.push(source);
                return source;
            }),
            decodeAudioData: vi.fn(async () => decodedBuffer),
            resume: vi.fn(async () => undefined),
        };

        class FakeAudioContext {
            constructor() {
                return context;
            }
        }

        vi.stubGlobal("window", { AudioContext: FakeAudioContext });
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                arrayBuffer: async () => new ArrayBuffer(8),
            })),
        );

        const { playGunfireSound, prepareGunfireAudio } = await import(
            "./gunfireWebAudio"
        );

        prepareGunfireAudio();
        await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalledOnce());
        await vi.waitFor(() => {
            playGunfireSound();
            expect(sources).toHaveLength(1);
        });

        expect(context.createGain).toHaveBeenCalledOnce();
        expect(gain.gain.value).toBe(0.2);
        expect(sources[0].buffer).toBe(decodedBuffer);
        expect(sources[0].connect).toHaveBeenCalledWith(gain);
        expect(sources[0].start).toHaveBeenCalledOnce();
    });
});
