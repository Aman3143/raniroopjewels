import fs from "fs";
import path from "path";
import { defineConfig } from "vitest/config";

function loadLocalEnv(): Record<string, string> {
  const envPath = path.resolve(__dirname, "./.env");
  const out: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return out;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) {
      out[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
  }
  return out;
}

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 30000,
    env: loadLocalEnv(),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
