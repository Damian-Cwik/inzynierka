/// <reference types="node" />
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Strefę maszyny można nadpisać: VITEST_TZ=UTC pnpm test (dowód, że logika
// czasu kampusu nie zależy od strefy komputera).
process.env.TZ = process.env.VITEST_TZ ?? "Europe/Warsaw";

afterEach(() => {
  cleanup();
});
