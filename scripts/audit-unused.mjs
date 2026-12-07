import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const packages = ["core", "i18n", "ui", "ai", "shell", "auth"];
let failed = false;
for (const name of packages) {
  const cwd = join(root, "packages", name);
  const require = createRequire(join(cwd, "package.json"));
  const compiler = require.resolve("typescript/bin/tsc");
  console.log("\n=== " + name + " unused-code audit ===");
  const result = spawnSync(process.execPath, [
    compiler, "--project", "tsconfig.json", "--noEmit",
    "--noUnusedLocals", "--noUnusedParameters", "--pretty", "false",
  ], { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) {
    failed = true;
    console.log(name + ": findings or compiler failure (exit " + result.status + ")");
  } else {
    console.log(name + ": PASS");
  }
}
console.log("\nRead-only compiler audit; exported APIs and CSS usage require separate review.");
process.exitCode = failed ? 1 : 0;
