/// <reference types="vitest/config" />
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
    // Relative paths: one build works at the root of a domain and in any folder
    base: "./",
    oxc: {
        jsx: {
            runtime: "automatic",
            importSource: "preact",
        },
    },
    build: {
        outDir: "../../build",
        emptyOutDir: true,
        rolldownOptions: {
            // The card and the editor are separate pages; paths are relative to this folder
            input: ["index.html", "editor/index.html"],
        },
    },
    server: {
        port: 3000,
    },
    test: {
        include: ["src/**/*.test.ts"],
    },
});
