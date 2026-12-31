const test = require("node:test"),
  assert = require("node:assert/strict");
const { run, info, csv, readCSV } = require("./engine.js");
const eq = assert.deepEqual;
const data = (s, opts) => run(info.columns.join(",") + "\n" + s, opts);
const check = (s, opts) => data(s, opts).map((r) => r.decision);
const bad = (s) => assert.throws(() => data(s));
test("documented decisions", () =>
  eq(
    run(info.example).map((r) => r.decision),
    ["add_tags", "review", "consistent"],
  ));
test("quoted CSV and BOM", () =>
  eq(readCSV('\ufeffx,y\r\n"a,b","c""d"', ["x"]), [{ x: "a,b", y: 'c"d' }]));
test("avoid spreadsheet formulas", () =>
  eq(csv([{ a: "=1+1" }]).includes("'=1+1"), true));
test("reject truncated rows and malformed quotes", () => {
  for (const s of ["x,y\na", 'x\n"a', "x,X\na,b"])
    assert.throws(() => readCSV(s, []));
});
test("CLI JSON matches the browser engine", () =>
  eq(
    JSON.parse(
      require("node:child_process").execFileSync(process.execPath, [
        "cli.cjs",
        "example.csv",
        "--json",
      ]),
    ),
    run(info.example),
  ));
test("preserve raw query", async () => {
  eq(
    data("a,https://example.org/?x=a%20b#t")[0].suggested_url,
    "https://example.org/?x=a%20b&utm_source=newsletter&utm_medium=email&utm_campaign=spring#t",
  );
});
test("duplicate parameters", async () => {
  eq(check("a,https://a.org/?utm_source=newsletter&utm_source=newsletter"), [
    "review",
  ]);
});
test("idempotent repair", async () => {
  eq(check("a," + run(info.example)[0].suggested_url), ["consistent"]);
});
