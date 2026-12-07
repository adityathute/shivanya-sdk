import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../src/components/forms/" + path, import.meta.url), "utf8");
test("shared form-control styles retain their final cascade position", () => {
  const entry = read("forms.css").replace(/\r\n/g, "\n");
  assert.equal((entry.match(/@import "\.\/form-control\.css";/g) ?? []).length, 1);
  assert.ok(entry.includes('@import "./form-control.css";\n@import "./OtpInput/OtpInput.css";'));
  const shared = read("form-control.css");
  assert.equal((shared.match(/\{/g) ?? []).length, 5);
  assert.ok(shared.includes("background-color 9999s var(--shivanya-ease-out)"));
  for (const name of ["Autocomplete", "DatePicker", "DateRangePicker", "NumberInput", "OtpInput"]) {
    assert.ok(!read(name + "/" + name + ".css").includes(":where(.shivanya-form-control)"), name);
  }
});
