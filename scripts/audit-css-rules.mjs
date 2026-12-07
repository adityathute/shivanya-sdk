import { readdirSync, readFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = resolve(dir, e.name);
    return e.isSymbolicLink() ? [] : e.isDirectory() ? walk(p) : [p];
  });
}
const files = ["core", "i18n", "ui", "ai", "shell", "auth"].flatMap(n => walk(resolve(root, "packages", n, "src")));
const css = files.filter(p => p.endsWith(".css"));
const label = p => relative(root, p).replaceAll("\\", "/");
const repeated = new Map(), declarations = [], definitions = new Map(), references = new Set(), skipped = [];
let ruleCount = 0;

// Conservative lexical scanner: strings, comments and function arguments
// cannot accidentally become statement delimiters. Keep nesting context.
for (const file of css) {
  const source = readFileSync(file, "utf8");
  const stack = [];
  let token = "", line = 1, start = 1, quote = "", parens = 0, brackets = 0;
  function statement() {
    const frame = stack.at(-1);
    const match = token.trim().match(/^([\w-]+)\s*:\s*([\s\S]+)$/);
    if (frame && match && !frame.header.startsWith("@") && !frame.nested) {
      const [, property, value] = match;
      const key = property + ":" + value.trim();
      if (frame.seen.has(key)) declarations.push({ file: label(file), line: start, selector: frame.header, declaration: key });
      frame.seen.add(key);
    }
    token = "";
    start = line;
  }
  for (let i = 0; i < source.length; i++) {
    const c = source[i], next = source[i+1];
    if (c === "\n") line++;
    if (quote) {
      token += c;
      if (c === "\\" && next !== undefined) { token += next; i++; if (next === "\n") line++; }
      else if (c === quote) quote = "";
      continue;
    }
    if (c === "/" && next === "*") {
      const end = source.indexOf("*/", i+2);
      if (end < 0) { skipped.push(label(file) + ": unterminated comment"); break; }
      line += (source.slice(i, end+2).match(/\n/g) ?? []).length;
      i = end+1; token += " "; continue;
    }
    if (c === '"' || c === "'") { quote = c; token += c; continue; }
    if (c === "\\" && next !== undefined) { token += c + next; i++; if (next === "\n") line++; continue; }
    if (c === "(") parens++;
    if (c === ")") parens--;
    if (c === "[") brackets++;
    if (c === "]") brackets--;
    if (parens || brackets) { token += c; continue; }
    if (c === "{") {
      const header = token.trim();
      const parent = stack.at(-1);
      if (parent && !parent.header.startsWith("@")) parent.nested = true;
      if (header && !header.startsWith("@") && !stack.some(f => /^@(?:-\w+-)?keyframes\b/i.test(f.header))) {
        ruleCount++;
        const context = stack.map(f => f.header);
        const key = JSON.stringify([header, context]);
        const group = repeated.get(key) ?? [];
        group.push({ file: label(file), line: start });
        repeated.set(key, group);
      }
      stack.push({ header, seen: new Set(), nested: false });
      token = ""; start = line; continue;
    }
    if (c === ";") { statement(); continue; }
    if (c === "}") { statement(); if (!stack.length) skipped.push(label(file)+": unexpected closing brace"); else stack.pop(); continue; }
    if (!token.trim() && !/\s/.test(c)) start = line;
    token += c;
  }
  if (stack.length || quote || parens || brackets) skipped.push(label(file)+": unbalanced lexical state");
  for (const match of source.matchAll(/(--[\w-]+)\s*:/g)) {
    const group = definitions.get(match[1]) ?? new Set();
    group.add(label(file)); definitions.set(match[1], group);
  }
}
// Include source references in all packages, including inline styles and JS.
// Literal matching is only an inventory, not proof that a token is unused.
for (const file of files.filter(p => /\.(css|tsx?|jsx?|mjs)$/.test(p))) {
  const source = readFileSync(file, "utf8");
  for (const name of definitions.keys()) {
    if (source.includes("var(" + name) || source.includes('"' + name + '"') || source.includes("'" + name + "'") ||
        new RegExp("var\\(\\s*" + name + "(?![\\w-])").test(source)) references.add(name);
  }
}
const groups = [...repeated.entries()].filter(([, occurrences]) => occurrences.length > 1).map(([key, occurrences]) => {
  const [selector, context] = JSON.parse(key); return { selector, context, occurrences };
});
const tokens = [...definitions.entries()].filter(([name]) => !references.has(name)).map(([name, locations]) => ({ name, files: [...locations] }));
console.log(JSON.stringify({
  stylesheetFiles: css.length, ruleCount,
  identicalDeclarationCandidates: declarations,
  repeatedSelectorGroups: groups,
  customPropertiesWithoutLiteralReference: tokens,
  scannerWarnings: skipped,
  summary: { identicalDeclarations: declarations.length, repeatedSelectors: groups.length, unreferencedTokens: tokens.length }
}, null, 2));
console.log("Read-only lexical inventory. Repeated selectors and declarations may be intentional; external consumers, dynamic references, cascade and visual behavior require review. No automatic fixes.");
process.exitCode = skipped.length ? 1 : 0;
