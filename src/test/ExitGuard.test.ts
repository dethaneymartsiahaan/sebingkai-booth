import { describe, expect, it } from "vitest";
import { shouldConfirmBoothExit } from "@/lib/booth/exitGuard";

describe("konfirmasi keluar bilik", () => {
    it("tidak menahan halaman awal sebelum bilik dipilih", () => {
        expect(shouldConfirmBoothExit(1, false)).toBe(false);
    });

    it("menahan langkah gaya dan kamera", () => {
        expect(shouldConfirmBoothExit(2, false)).toBe(true);
        expect(shouldConfirmBoothExit(3, false)).toBe(true);
    });

    it("menahan undangan yang sedang dibuka walaupun masih di langkah awal", () => {
        expect(shouldConfirmBoothExit(1, true)).toBe(true);
    });
});
