import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("automatic and explicit Shell styles share one complete entrypoint", () => {
  const root = new URL("../dist/styles/", import.meta.url);
  const loader = readFileSync(new URL("index.js", root), "utf8");
  assert.match(loader, /import\s+["']\.\/shell\.css["']/);
  const imports = [...readFileSync(new URL("shell.css", root), "utf8")
    .matchAll(/@import\s+["']([^"']+)["']/g)].map(match => match[1]);
  assert.ok(imports.includes("./website-shell.css"));
  assert.equal(new Set(imports).size, imports.length);
  for (const path of imports) {
    assert.ok(existsSync(new URL(path, root)), `Missing stylesheet: ${path}`);
  }
});
