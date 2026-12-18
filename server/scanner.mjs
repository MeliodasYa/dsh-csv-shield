/**
 * CSV & spreadsheet formula injection + RFC 4180 scanner for JS/TS and Python (zero dependencies).
 */
import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/export.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const fullCode = lines.join("\n");
  const isCsvCtx = /text\/csv|\.csv\b|csv\.writer|csv\.DictWriter|to_csv|json2csv/i.test(fullCode);
  const hasFormulaGuard = /\b(?:sanitizeCsvCell|sanitize_csv_cell|escapeFormula|FORMULA_TRIGGERS)\b/.test(fullCode);
  const hasQuoteEsc = /\b(?:sanitizeCsvCell|sanitize_csv_cell)\b|replace(?:All)?\s*\([^)]*""/.test(fullCode);
  const hasCsvHeaders = /Content-Disposition/i.test(fullCode) && /nosniff/i.test(fullCode);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    // 1. CSV_FORMULA_INJECTION_UNESCAPED
    if (!hasFormulaGuard) {
      const wrM = /\bcsv\.(?:writer|DictWriter)\s*\(|\.to_csv\s*\(|\b(?:json2csv|csvStringify)\s*\(/.exec(code);
      if (wrM) {
        push("CSV_FORMULA_INJECTION_UNESCAPED", "CRITICAL", i, wrM.index,
          "CSV writer emits cells without formula neutralization: leading `=`, `+`, `-`, `@`, `\\t` triggers Excel/Sheets DDE formula execution.",
          "Sanitize every string cell via `sanitizeCsvCell()` before writing CSV rows.");
      }
    }

    if (isCsvCtx) {
      // 2. CSV_NAIVE_COMMA_JOIN_WITHOUT_RFC4180
      const joinM = /\.join\s*\(\s*["'],["']\s*\)/.exec(code);
      if (joinM && !hasQuoteEsc) {
        push("CSV_NAIVE_COMMA_JOIN_WITHOUT_RFC4180", "HIGH", i, joinM.index,
          "Building CSV lines with `.join(',')` corrupts columns whenever data contains commas, quotes, or newlines.",
          "Wrap every cell with RFC 4180 quoting (`encodeCsvRow`) and formula sanitization.");
      }

      // 3. CSV_IN_MEMORY_FULL_EXPORT_BUFFER
      const bufM = /\.join\s*\(\s*["'](?:\\r)?\\n["']\s*\)/.exec(code);
      if (bufM) {
        push("CSV_IN_MEMORY_FULL_EXPORT_BUFFER", "MEDIUM", i, bufM.index,
          "Full-table CSV joined into a single in-memory string spikes heap usage and risks OOM on large exports.",
          "Stream CSV rows incrementally (`streamCsvRows` async generator / `StreamingResponse`).");
      }

      // 4. CSV_MISSING_ATTACHMENT_NOSNIFF_HEADERS
      const mimeM = /["']text\/csv["']/i.exec(code);
      if (mimeM && !hasCsvHeaders) {
        push("CSV_MISSING_ATTACHMENT_NOSNIFF_HEADERS", "MEDIUM", i, mimeM.index,
          "`text/csv` served without both `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.",
          'Send `"Content-Disposition": "attachment; filename=\\"export.csv\\""` and `"X-Content-Type-Options": "nosniff"`.');
      }
    }
  }

  return findings;
}
