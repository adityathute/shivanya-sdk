import { register } from "node:module";

// Register the existing test-only resolver before loading test modules.
register("./resolve-extension.mjs", import.meta.url);
