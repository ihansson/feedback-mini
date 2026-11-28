import { readFile, writeFile } from "node:fs/promises";
import { defineConfig } from "tsup";

const CLIENT_OUTPUTS = ["dist/index.js", "dist/index.cjs"];

export default defineConfig({
  entry: { index: "src/index.ts", next: "src/next.tsx" },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  splitting: false,
  target: "es2022",
  // The Next entry loads the widget through the package's own client entry so
  // the "use client" boundary stays intact.
  external: ["react", "react-dom", "@ihansson/feedback-mini"],
  // Bundlers drop module-level directives, so add it once the build is done.
  async onSuccess() {
    for (const file of CLIENT_OUTPUTS) {
      const code = await readFile(file, "utf8");
      if (!code.startsWith('"use client"')) await writeFile(file, `"use client";\n${code}`);
    }
  },
});
