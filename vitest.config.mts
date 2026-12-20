import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // jsdom gives tests a browser-like window with localStorage
    environment: "jsdom",
  },
});
