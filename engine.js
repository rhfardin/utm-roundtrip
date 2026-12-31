"use strict";
// Parse quoted fields without guessing the delimiter or dropping malformed rows.
function readCSV(text, required) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false,
    closed = false;
  const endField = () => {
    row.push(field);
    field = "";
    closed = false;
  };
  const endRow = () => {
    endField();
    if (row.length > 1 || row[0].trim()) rows.push(row);
    row = [];
  };
  text = text.replace(/^\uFEFF/, "");
  if (text.length > 12000000)
    throw Error("Split the input into files below 12 million characters.");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c != '"') field += c;
      else if (text[i + 1] == '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === ",") endField();
    else if (c === "\n" || c === "\r") {
      endRow();
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else if (closed)
      throw Error(
        "Unexpected character after a closing quote at record " +
          (rows.length + 1),
      );
    else if (c === '"') {
      if (field) throw Error("Unexpected quote at record " + (rows.length + 1));
      quoted = true;
    } else field += c;
  }
  if (quoted) throw Error("Unclosed CSV quote");
  endRow();
  const headers = (rows.shift() || []).map((x) => x.trim().toLowerCase());
  if (!rows.length)
    throw Error("Include the header and at least one data row.");
  if (new Set(headers).size !== headers.length || headers.includes(""))
    throw Error("Use unique, nonempty headers.");
  for (const h of required)
    if (!headers.includes(h)) throw Error("Missing column " + h);
  return rows.map((values, i) => {
    if (values.length !== headers.length)
      throw Error("Wrong column count at record " + (i + 2));
    return Object.fromEntries(headers.map((h, j) => [h, values[j].trim()]));
  });
}
function csv(rows) {
  const quote = (v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[\s\x00-\x1f]*[=+@\-＝＋＠－]/u.test(s))
      s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const keys = Object.keys(rows[0]);
  return (
    [keys, ...rows.map((r) => keys.map((k) => r[k]))]
      .map((line) => line.map(quote).join(","))
      .join("\r\n") + "\r\n"
  );
}
function run(text, settings = {}) {
  const opts = Object.fromEntries(
    Object.entries(info.options).map(([key, [, defaultValue]]) => [
      key,
      settings[key] ?? defaultValue,
    ]),
  );
  for (const key of Object.keys(settings))
    if (!Object.hasOwn(info.options, key)) throw Error("Unknown option " + key);
  const rows = readCSV(text, info.columns);
  const results = analyze(rows, opts);
  if (!results.length) throw Error("No reportable records.");
  return results;
}
const info = {
  slug: "utm-roundtrip",
  name: "UTM Roundtrip",
  description:
    "Audit campaign destinations and fill missing UTM tags while preserving existing query strings and fragments.",
  options: {
    source: ["Source", "newsletter"],
    medium: ["Medium", "email"],
    campaign: ["Campaign", "spring"],
  },
  example:
    "placement,url\nhero,https://example.org/shop?a=1#new\nfooter,https://example.org/unsubscribe?token=demo\nlogo,https://example.org/?utm_source=newsletter&utm_medium=email&utm_campaign=spring\n",
  columns: ["placement", "url"],
  guide:
    "Only use public marketing destinations. Exclude signed, transactional and preference links. No links are fetched.",
};
function analyze(rows, { source, medium, campaign }) {
  const defaults = {
    utm_source: source,
    utm_medium: medium,
    utm_campaign: campaign,
  };
  if (Object.values(defaults).some((s) => !s.trim() || s !== s.trim()))
    throw Error("Fill all campaign defaults without outer spaces.");
  return rows.map(({ placement, url }) => {
    const result = {
      placement,
      decision: "review",
      issues: "",
      suggested_url: "",
    };
    if (
      !placement ||
      !/^https?:\/\//i.test(url) ||
      /[\s{}<>\\]/.test(url) ||
      /%(?![0-9a-f]{2})/i.test(url)
    )
      return { ...result, issues: "invalid or templated URL" };
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { ...result, issues: "invalid URL" };
    }
    const params = parsed.searchParams,
      issues = [],
      missing = new URLSearchParams();
    if (parsed.username || parsed.password || parsed.protocol !== "https:")
      issues.push("credentials or insecure transport");
    if (
      /unsubscribe|opt[-_]?out|preferences|reset[-_]?password/i.test(
        parsed.pathname,
      ) ||
      [...params.keys()].some((k) =>
        /token|signature|^sig$|email|password|unsubscribe|x-amz-/i.test(k),
      )
    )
      issues.push("sensitive or signed link");
    for (const [key, value] of Object.entries(defaults)) {
      const matches = [...params.keys()].filter((k) => k.toLowerCase() === key);
      if (!matches.length) missing.set(key, value);
      else if (matches.length !== 1 || params.get(key) !== value)
        issues.push("check " + key);
    }
    if (issues.length) return { ...result, issues: issues.join(" | ") };
    const hash = url.indexOf("#"),
      base = hash === -1 ? url : url.slice(0, hash);
    const joiner = base.includes("?") ? (/[?&]$/.test(base) ? "" : "&") : "?";
    return {
      ...result,
      decision: missing.size ? "add_tags" : "consistent",
      issues: [...missing.keys()].join(" | "),
      suggested_url: missing.size
        ? base + joiner + missing + url.slice(base.length)
        : url,
    };
  });
}

if (typeof module !== "undefined") module.exports = { run, info, csv, readCSV };
