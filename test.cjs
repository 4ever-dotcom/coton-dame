const assert = require("node:assert/strict");
global.window = {};
require("./doll.js");
const { validate, choices, tool } = window.Cotton;
const base = { palette:"ink", hood:"cat", charm:"moon", note:"晚安" };
assert.equal(tool.name, "send_cotton_doll");
for (const [key, options] of Object.entries(choices)) {
  for (const value of options) {
    const recipe = { ...base, [key]: value };
    assert.deepEqual(validate(recipe), recipe);
  }
}
for (const bad of [null, {}, {...base, extra:1}, {...base, hood:"bad"}, {...base, note:" "}, {...base, note:"兔".repeat(101)}]) {
  assert.throws(() => validate(bad));
}
console.log("Recipe tests passed");
