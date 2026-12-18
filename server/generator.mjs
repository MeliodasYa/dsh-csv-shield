/**
 * Streaming RFC 4180 & formula-neutralizing CSV serializer generator (JS/TS + Python).
 */
const COL_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function generate({ input = "columns=id,email,amount,note" } = {}) {
  const raw = String(input || "").trim();
  const colPart = raw.toLowerCase().startsWith("columns=") ? raw.slice(8) : raw;
  const cols = colPart.split(/[\s,;|]+/).map((s) => s.trim()).filter(Boolean);
  if (cols.length === 0 || cols.some((c) => !COL_RE.test(c))) {
    return { ok: false, error: "Provide valid column names, e.g. 'columns=id,email,amount,note'." };
  }
  const uniqueCols = [...new Set(cols)];
  const colList = uniqueCols.map((c) => JSON.stringify(c)).join(", ");

  const js = `// Zero-dependency RFC 4180 + Excel/Sheets formula-safe streaming CSV serializer.
export const CSV_COLUMNS = Object.freeze([${colList}]);
export const SAFE_CSV_HEADERS = Object.freeze({
  "Content-Type": "text/csv; charset=utf-8",
  "Content-Disposition": 'attachment; filename="export.csv"',
  "X-Content-Type-Options": "nosniff",
});
const FORMULA_TRIGGERS = /^[=+\\-@\\t\\r]/;

export function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  let text = String(value);
  const trimmed = text.trimStart();
  if (FORMULA_TRIGGERS.test(trimmed) && !/^-\\d+(?:\\.\\d+)?$/.test(trimmed)) {
    text = "'" + text;
  }
  if (/[",\\r\\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}

export function encodeCsvRow(fields) {
  const parts = [];
  for (let i = 0; i < fields.length; i += 1) parts.push(sanitizeCsvCell(fields[i]));
  return parts.join(",") + "\\r\\n";
}

export async function* streamCsvChunks(rowsIterable, columns = CSV_COLUMNS) {
  yield encodeCsvRow(columns);
  for await (const row of rowsIterable) {
    yield encodeCsvRow(columns.map((c) => row?.[c]));
  }
}
`;

  const py = `# Zero-dependency RFC 4180 + Excel/Sheets formula-safe streaming CSV serializer.
import csv
import io
import re

CSV_COLUMNS = (${uniqueCols.map((c) => JSON.stringify(c)).join(", ")},)
SAFE_CSV_HEADERS = {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="export.csv"',
    "X-Content-Type-Options": "nosniff",
}
_FORMULA_RE = re.compile(r"^[=+\\-@\\t\\r]")
_NEG_NUM_RE = re.compile(r"^-\\d+(?:\\.\\d+)?$")


def sanitize_csv_cell(value) -> str:
    if value is None:
        return ""
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return str(value)
    text = str(value)
    trimmed = text.lstrip()
    if _FORMULA_RE.match(trimmed) and not _NEG_NUM_RE.match(trimmed):
        return "'" + text
    return text


def stream_csv_rows(rows, columns=CSV_COLUMNS):
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\\r\\n")
    writer.writerow(columns)
    yield buf.getvalue()
    for row in rows:
        buf.seek(0)
        buf.truncate(0)
        writer.writerow([sanitize_csv_cell(row.get(c)) for c in columns])
        yield buf.getvalue()
`;

  return { ok: true, columns: uniqueCols, js, py, code: `// ===== Node.js =====\n${js}\n# ===== Python =====\n${py}` };
}
