import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "vite";

test("small SDK consumer retains selected exports and CSS; reports unused modules", async () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const input = fileURLToPath(new URL("./fixtures/tree-shaking.mjs", import.meta.url));
  const result = await build({
    root,
    configFile: false,
    logLevel: "warn",
    build: {
      write: false,
      minify: true,
      cssCodeSplit: false,
      rolldownOptions: {
        input,
        onLog(level, log, handler) {
          // This probe is a browser-only bundle, not an RSC library build.
          if (level === "warn" && log.code === "MODULE_LEVEL_DIRECTIVE" &&
              log.message.includes("use client")) return;
          handler(level, log);
        },
      },
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap(item => item.output);
  const chunks = outputs.filter(item => item.type === "chunk");
  const code = chunks.map(item => item.code).join("\n");
  const css = outputs.filter(item => item.type === "asset" && item.fileName.endsWith(".css"))
    .map(item => typeof item.source === "string" ? item.source : Buffer.from(item.source).toString("utf8")).join("\n");
  assert.ok(code.includes("__shivanyaTreeShakingProbe"), "Consumer exports missing");
  assert.ok(code.includes("shivanya-button-content"), "Selected Button implementation missing");
  assert.ok(css.includes(".shivanya-button"), "Automatic UI stylesheet missing");
  assert.ok(css.includes(".shivanya-icon"), "Icon foundation stylesheet missing");
  const modules = chunks.flatMap(chunk => Object.entries(chunk.modules))
    .filter(([, info]) => info.renderedLength > 0)
    .map(([id]) => id.replace(/\\/g, "/"));
  const unusedIcons = modules.filter(id => /\/icons\/icons\/[^/]+\.js$/.test(id) && !id.endsWith("/ArrowRightIcon.js") && !id.endsWith("/index.js"));
  const unusedCharts = modules.filter(id => /\/charts\/(DonutChart|PieChart|BarChart)\/[^/]+\.js$/.test(id));
  const docs = modules.filter(id => /\.docs\.js$/.test(id));
  // Guard the verified improvement without depending on an exact minifier output.
  assert.equal(docs.length, 0, "Unused documentation retained");
  assert.ok(unusedCharts.length <= 1, "Unused chart modules regressed");
  assert.ok(Buffer.byteLength(code) <= 135666, "Bundle exceeds original baseline");
  console.log(JSON.stringify({
    javascriptBytes: Buffer.byteLength(code),
    javascriptGzipBytes: gzipSync(code).length,
    cssBytes: Buffer.byteLength(css),
    cssGzipBytes: gzipSync(css).length,
    unusedIconModules: unusedIcons.length,
    unusedChartModules: unusedCharts.length,
    documentationModules: docs.length,
    examples: [...unusedIcons, ...unusedCharts, ...docs].slice(0, 12),
  }, null, 2));
});
