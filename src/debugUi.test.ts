import { describe, expect, it } from "vitest";
import { isDebugUiEnabled } from "./debugUi";

describe("isDebugUiEnabled", () => {
    it("enables UI preview for the exact debug flag", () => {
        expect(isDebugUiEnabled("?debugui=1")).toBe(true);
        expect(isDebugUiEnabled("?foo=bar&debugui=1")).toBe(true);
    });

    it("keeps normal mode for missing or alternate values", () => {
        expect(isDebugUiEnabled("")).toBe(false);
        expect(isDebugUiEnabled("?debugui=0")).toBe(false);
        expect(isDebugUiEnabled("?debugui=true")).toBe(false);
    });
});
