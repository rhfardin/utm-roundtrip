const $ = (id) => document.getElementById(id);
const write = (p, tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  p.append(el);
  return el;
};
$("description").textContent = info.description;
$("headers").textContent = "Required columns • " + info.columns.join(", ");
$("guide").textContent = info.guide;
const controls = {};
for (const [k, [name, value]] of Object.entries(info.options)) {
  const label = write($("options"), "label", name);
  const input = write(label, "input", "");
  input.value = value;
  controls[k] = input;
}
let results;
function reset() {
  results = null;
  $("report").hidden = true;
  $("scroll").replaceChildren();
  $("error").textContent = "";
}
function analyzeInput() {
  reset();
  try {
    results = run(
      $("data").value,
      Object.fromEntries(
        Object.entries(controls).map(([k, e]) => [k, e.value]),
      ),
    );
    const counts = new Map();
    for (const r of results)
      counts.set(r.decision, (counts.get(r.decision) || 0) + 1);
    $("counts").textContent = Array.from(
      counts,
      ([k, n]) => k + " · " + n,
    ).join("    /    ");
    $("summary").textContent =
      results.length + " result" + (results.length === 1 ? "" : "s");
    const table = write($("scroll"), "table", "");
    const header = table.insertRow();
    const keys = Object.keys(results[0]);
    for (const k of keys) write(header, "th", k.replaceAll("_", " "));
    for (const row of results.slice(0, 100)) {
      const tr = table.insertRow();
      for (const k of keys) write(tr, "td", row[k] ?? "");
    }
    $("note").textContent =
      results.length > 100
        ? "Showing the first 100 results. Download the complete report above."
        : "All results shown.";
    $("report").hidden = false;
  } catch (e) {
    $("error").textContent = e.message;
  }
}
$("go").onclick = analyzeInput;
$("data").oninput = $("options").oninput = reset;
$("demo").onclick = () => {
  for (const [k, e] of Object.entries(controls)) e.value = info.options[k][1];
  $("data").value = info.example;
  analyzeInput();
};
$("clear").onclick = () => {
  reset();
  $("data").value = "";
  $("file").value = "";
};
$("pick").onclick = () => $("file").click();
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file) return;
  $("clear").click();
  try {
    if (file.size > 12000000) throw Error("Choose a file under 12 MB.");
    $("data").value = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
  } catch (e) {
    $("error").textContent = e.message;
  }
};
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv(results)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = info.slug + "-report.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$("data").placeholder = info.example;
