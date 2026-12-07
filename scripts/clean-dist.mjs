import { lstatSync, rmSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const allowed = ["core", "i18n", "ui", "shell", "auth", "ai"];
const cwd = realpathSync(process.cwd());
const name = allowed.find((item) => join(root, "packages", item) === cwd);
if (!name) throw new Error("Run cleanup only inside an SDK package.");
const manifest = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
if (manifest.name !== `shivanya-${name}`) throw new Error("Unexpected package.");
const target = join(cwd, "dist");
let stat;
try { stat = lstatSync(target); }
catch (error) { if (error.code !== "ENOENT") throw error; }
if (stat) {
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error("Refusing unsafe dist path.");
  rmSync(target, { recursive: true, force: true });
}
