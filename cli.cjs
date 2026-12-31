const { readFileSync } = require("node:fs");
const { info, run, csv } = require("./engine.js");
async function main() {
  const [file, ...args] = process.argv.slice(2);
  if (!file || file === "--help") {
    console.log(
      info.description +
        "\nnode cli.cjs input.csv [--json] " +
        Object.keys(info.options)
          .map((k) => "[" + k + "=VALUE]")
          .join(" ") +
        "\nColumns: " +
        info.columns.join(", "),
    );
    return;
  }
  const options = Object.create(null);
  let json = false;
  for (const arg of args) {
    if (arg === "--json") {
      json = true;
      continue;
    }
    const at = arg.indexOf("=");
    if (at < 1) throw Error("Options must use name=value");
    options[arg.slice(0, at)] = arg.slice(at + 1);
  }
  let results = run(
    file === "--demo"
      ? info.example
      : readFileSync(file === "-" ? 0 : file, "utf8"),
    options,
  );

  process.stdout.write(
    json ? JSON.stringify(results, null, 2) + "\n" : csv(results),
  );
}
main().catch((err) => {
  console.error(err.message);
  process.exitCode = 2;
});
