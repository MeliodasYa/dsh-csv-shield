# dsh-csv-shield

Zero-token CSV & spreadsheet formula injection auditor for JS/TS and Python: flags unneutralized =/+/-/@ DDE formula triggers in CSV exports, naive comma joins without RFC 4180 quoting, whole-table RAM export buffers, and missing attachment/nosniff headers, plus a safe streaming CSV serializer generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `csv_shield_scan`: Scan JS/TS and Python CSV exporters for formula/DDE injection (=,+,-,@), naive .join(',') without RFC 4180 quoting, full-buffer RAM joins, and missing Content-Disposition/nosniff headers.
- `csv_shield_generate_exporter`: Generate zero-dep JS/TS & Python RFC 4180 + formula-neutralizing streaming CSV serializers from 'columns=id,email,amount,note'.

## Develop

```bash
npm run check
```

## License

MIT
