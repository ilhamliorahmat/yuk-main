import { defineConfig } from "eslint/config";
import next from "eslint-config-next";

export default defineConfig([
  {
    ignores: ["dist/**/*", ".next/**/*", "out/**/*", "functions/**/*", "node_modules/**/*", "data/**/*", "android-host/**/*"],
  },
  ...next,
]);
