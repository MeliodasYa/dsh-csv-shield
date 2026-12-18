import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches formula injection, naive comma join, RAM buffer join & missing nosniff headers", () => {
  const dirty = `
app.get("/export.csv", async (_req, res) => {
  const lines = rows.map((r) => [r.id, r.email, r.note].join(","));
  res.setHeader("Content-Type", "text/csv");
  res.send(lines.join("\\n"));
});
`;
  const rules = new Set(scanText(dirty, "src/export.ts").map((f) => f.ruleId));
  for (const r of [
    "CSV_NAIVE_COMMA_JOIN_WITHOUT_RFC4180",
    "CSV_IN_MEMORY_FULL_EXPORT_BUFFER",
    "CSV_MISSING_ATTACHMENT_NOSNIFF_HEADERS",
  ]) {
    assert.ok(rules.has(r), r);
  }
  assert.equal(scanText("w = csv.writer(f)\nw.writerow(row)\n", "app/export.py")[0].ruleId, "CSV_FORMULA_INJECTION_UNESCAPED");
});

test("Safe CSV serializer neutralizes formulas while keeping valid negative numbers and passing self-audit", async () => {
  assert.equal(generate({ input: "columns=bad col!" }).ok, false);
  const res = generate({ input: "columns=id,email,amount,note" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.js, "csv-safe.mjs").length, 0);
  assert.equal(scanText(res.py, "csv_safe.py").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.js));
  assert.equal(mod.sanitizeCsvCell("=CMD('calc')"), "'=CMD('calc')");
  assert.equal(mod.sanitizeCsvCell(" +1+1"), "' +1+1");
  assert.equal(mod.sanitizeCsvCell("-19.99"), "-19.99");
  assert.equal(mod.sanitizeCsvCell(-42.5), "-42.5");
  assert.equal(mod.sanitizeCsvCell('Alice, "VIP"'), '"Alice, ""VIP"""');
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-csv-shield/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-csv-shield/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
