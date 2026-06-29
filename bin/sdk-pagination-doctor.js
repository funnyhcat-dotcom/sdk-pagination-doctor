#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditSdkPaginationDocs, formatReport, parseArgs } from '../src/index.js';

function main(argv) {
  let options;
  try { options = parseArgs(argv); } catch (error) { console.error(error.message); return 2; }
  if (options.help) {
    console.log(`sdk-pagination-doctor

Usage:
  sdk-pagination-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]

Checks SDK pagination docs for user clarity:
  - cursor/page tokens, auto-pagination, async iterators, manual loops
  - limits, ordering stability, stopping conditions, errors, memory warnings

Examples:
  sdk-pagination-doctor README.md
  sdk-pagination-doctor docs/pagination.md --min-score 90 --json`);
    return 0;
  }
  if (!options.file) { console.error('Missing file. Run: sdk-pagination-doctor <README.md|docs.md>'); return 2; }
  let text;
  try { text = readFileSync(resolve(options.file), 'utf8'); } catch (error) { console.error(`Cannot read ${options.file}: ${error.message}`); return 2; }
  const report = auditSdkPaginationDocs(text, options);
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
  const passed = report.score >= options.minScore;
  if (options.expectFail) return passed ? 1 : 0;
  return passed ? 0 : 1;
}
process.exitCode = main(process.argv.slice(2));
