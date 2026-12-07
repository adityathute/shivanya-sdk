import { readdirSync, readFileSync } from "node:fs";
import { resolve, dirname, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = fileURLToPath(new URL("../", import.meta.url));
const labels = p => relative(root, p).replaceAll("\\", "/");
const roots = [
  ["ui", "styles/index.css"],
  ["shell", "styles/shell.css"],
  ["auth", "styles/index.css"],
];
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = resolve(dir, entry.name);
    if (entry.isSymbolicLink()) return [];
    return entry.isDirectory() ? walk(path) : [path];
  });
}
const withoutComments = text => text.replace(/\/\*[\s\S]*?\*\//g, "");
const hashes = new Map();
let broken = 0;
for (const [name, entry] of roots) {
  const src = resolve(root, "packages", name, "src");
  const files = walk(src);
  const css = files.filter(file => extname(file) === ".css");
  const known = new Set(css);
  const reachable = new Set();
  const repeats = [];
  const cycles = [];
  const external = [];
  const direct = new Set();
  function visit(file, ancestors = []) {
    if (!known.has(file)) {
      console.log("Missing or out-of-package stylesheet:", labels(file));
      broken++;
      return;
    }
    if (ancestors.includes(file)) {
      cycles.push(labels(file));
      broken++;
      return;
    }
    if (reachable.has(file)) {
      repeats.push(labels(file));
      return;
    }
    reachable.add(file);
    const text = withoutComments(readFileSync(file, "utf8"));
    for (const match of text.matchAll(/@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s;)]+))\s*\)?[^;]*;/g)) {
      const spec = match[1] ?? match[2] ?? match[3];
      if (!spec.startsWith(".")) {
        external.push({ from: labels(file), spec });
        continue;
      }
      visit(resolve(dirname(file), spec), [...ancestors, file]);
    }
  }
  visit(resolve(src, entry));
  // Also report static stylesheet imports in TypeScript source separately.
  for (const file of files.filter(f => /\.(?:ts|tsx|js|jsx)$/.test(f))) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/\bimport\s+(?:[^;\n]*?\s+from\s+)?["'](\.[^"']+\.css)["']/g)) {
      const target = resolve(dirname(file), match[1]);
      direct.add(target);
      if (!known.has(target)) {
        console.log("Missing direct stylesheet:", labels(target), "from", labels(file));
        broken++;
      }
    }
  }
  const unlinked = css.filter(file => !reachable.has(file) && !direct.has(file));
  for (const file of css) {
    const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
    const group = hashes.get(hash) ?? [];
    group.push(labels(file));
    hashes.set(hash, group);
  }
  console.log("\n=== " + name + " stylesheet audit ===");
  console.log(JSON.stringify({
    sourceFiles: css.length,
    sourceBytes: css.reduce((total, file) => total + readFileSync(file).length, 0),
    publicEntryReachable: reachable.size,
    directSourceImports: [...direct].map(labels),
    repeatedImportPaths: repeats,
    importCycles: cycles,
    externalImports: external,
    notLinkedByPublicEntryOrDirectImport: unlinked.map(labels),
  }, null, 2));
}
console.log("\nByte-identical stylesheet groups:");
console.log(JSON.stringify([...hashes.values()].filter(group => group.length > 1), null, 2));
console.log("Missing imports or cycles:", broken);
console.log("Read-only heuristic inventory. Conditional imports, selector usage, cascade and dynamic classes require review; no files deleted.");
process.exitCode = broken ? 1 : 0;
