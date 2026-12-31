const fs = require("node:fs");
const { info } = require("./engine.js");
let html = fs.readFileSync("index.html", "utf8");
for (const f of ["engine.js", "app.js"]) {
  const tag = '<script src="' + f + '"></script>';
  if (!html.includes(tag)) throw Error("Missing script reference");
  html = html.replace(
    tag,
    () => "<script>" + fs.readFileSync(f, "utf8") + "</script>",
  );
}
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/" + info.slug + ".html", html);
