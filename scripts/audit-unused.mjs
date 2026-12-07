import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const packages = ["core", "i18n", "ui", "ai", "shell", "auth"];
let failed = false;
for (const name of packages) {
  const cwd = join(root, "packages", name);
  console.log("\n=== " + name + " unused-code audit ===");
  const args = [
    "exec", "tsc", "--project", "tsconfig.json", "--noEmit",
    "--noUnusedLocals", "--noUnusedParameters", "--pretty", "false",
  ];
  // All command tokens are fixed above; no user input is interpolated.
  const windows = process.platform === "win32";
  const options = { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 };
  const result = windows
    ? spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/c", "pnpm.cmd " + args.join(" ")], options)
    : spawnSync("pnpm", args, options);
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
