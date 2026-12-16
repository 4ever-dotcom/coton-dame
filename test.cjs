const assert = require("node:assert/strict");
global.window = {};
require("./doll.js");
const { validate, choices, tool } = window.Cotton;
const base = { palette:"ink", hood:"cat", charm:"moon", note:"晚安" };
assert.equal(tool.name, "send_cotton_doll");
assert.deepEqual(validate({ ...base, style: "高丸子" }), { ...base, style: "高丸子", hood: "none" });
assert.equal(validate({ ...base, style: "双丸子", hood: "bunny" }).hood, "bunny");
for (const [key, options] of Object.entries(choices)) {
  for (const value of options) {
    const recipe = { ...base, [key]: value };
    assert.deepEqual(validate(recipe), value === "高丸子" ? { ...recipe, hood: "none" } : recipe);
  }
}
for (const bad of [null, {}, {...base, extra:1}, {...base, hood:"bad"}, {...base, note:" "}, {...base, note:"兔".repeat(101)}]) {
  assert.throws(() => validate(bad));
}
for (const palette of ["noel", "fir"]) {
  const doll = { ...base, palette, hood:"santa", outfit:"圣诞裙", style:"麻花辫" };
  assert.deepEqual(validate(doll), doll);
  assert.equal(validate({...doll,style:"高丸子"}).hood,"none");
}
let count = 0;
for (const style of choices.style) {
  for (const hood of tool.parameters.properties.hood.enum) {
    for (const outfit of choices.outfit) {
      const recipe = { ...base, style, hood, outfit };
      assert.deepEqual(validate(recipe), { ...recipe, hood: style === "高丸子" ? "none" : hood });
      count++;
    }
  }
}
console.log("Recipe tests passed, including", count, "hair/hat/outfit combinations");

// The browser adapter must release each viewer but reuse its snapshot canvas.
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const assertWindow = {};
let canvases = 0, disposals = 0, contextLost;
runInNewContext(readFileSync(require.resolve("./example.js"), "utf8"), {
  window: assertWindow,
  document: { createElement() {
    canvases++;
    return {
      addEventListener(event, callback) {
        assert.equal(event, "webglcontextlost");
        contextLost = callback;
      },
      toDataURL() { return "data:image/png;base64,example"; },
    };
  } },
  Cotton: { validate, view: () => ({ dispose: () => { disposals++; } }) },
});
assertWindow.createDollMessage(base);
assertWindow.createDollMessage(base);
assert.equal(canvases, 1);
assert.equal(disposals, 2);
contextLost();
assertWindow.createDollMessage(base);
assert.equal(canvases, 2);
assert.equal(disposals, 3);
console.log("Snapshot canvas reuse and recovery passed");
