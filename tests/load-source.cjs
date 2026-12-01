/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test adapter evaluates compiled modules. */
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

// Execute the actual TypeScript modules with controlled browser/SDK adapters.
// "server-only" throws outside the react-server condition; every test runs as the server.
module.exports = function createLoader(customOverrides = {}) {
  const overrides = { "server-only": {}, ...customOverrides };
  const cache = new Map();
  function load(filename) {
    const file = path.resolve(filename);
    if (cache.has(file)) return cache.get(file).exports;
    const loaded = { exports: {} };
    cache.set(file, loaded);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    new Function("require", "exports", "module", code)((name) => {
      if (Object.hasOwn(overrides, name)) return overrides[name];
      if (name.endsWith(".json") && name.startsWith(".")) return JSON.parse(fs.readFileSync(path.resolve(path.dirname(file), name), "utf8"));
      if (name.endsWith(".module.css")) return new Proxy({}, { get: (_, key) => key === "__esModule" ? false : String(key) });
      if (name.startsWith(".") || name.startsWith("@/")) {
        const base = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(file), name);
        const isFile = (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile();
        return load([base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(isFile) ?? `${base}.tsx`);
      }
      return require(name);
    }, loaded.exports, loaded);
    return loaded.exports;
  }
  return load;
};
