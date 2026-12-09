/// <reference types="vitest/config" />
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
    oxc: {
        jsx: {
            runtime: "automatic",
            importSource: "preact",
        },
    },
    build: {
        outDir: "../../build",
        emptyOutDir: true,
    },
    server: {
        port: 3000,
    },
    test: {
        include: ["src/**/*.test.ts"],
    },
});
