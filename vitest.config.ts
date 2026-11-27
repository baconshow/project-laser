import { defineConfig } from "vitest/config";

export default defineConfig({
  // Máquina ocupada passa dos 5 s de fábrica só para importar um módulo.
  test: { include: ["src/**/*.test.ts", "scripts/**/*.test.ts"], environment: "node", testTimeout: 20_000 },
});
