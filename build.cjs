const fs = require("node:fs");
process.chdir(__dirname);
const read = (name) => fs.readFileSync(name, "utf8");
const html = read("index.html").replace(
  /<script src="(.*?)"><\/script>/g,
  (_, file) =>
    "<script>" + read(file).replace(/<\/script/gi, "<\\/script") + "</script>",
);
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(
  "dist/Coton.html",
  html + "<!--\n" + read("LICENSE") + "\n" + read("three.LICENSE") + "-->",
);
