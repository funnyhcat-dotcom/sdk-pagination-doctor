const CHECKS = [
  { id: 'pagination-model', points: 9, message: 'Explains the pagination model.', test: t => /(pagination|paginated|pages?|cursor|page token|next token|offset)/i.test(t) },
  { id: 'auto-pagination', points: 10, message: 'Documents auto-pagination or explicitly says it is not supported.', test: t => /(auto[- ]?pagination|auto[- ]?paginate|automatically fetch|auto paging|autoPager|not support auto|manual pagination only)/i.test(t) },
  { id: 'iterator-example', points: 10, message: 'Shows iterator/loop example for consuming all pages.', test: t => /```(js|javascript|ts|typescript|python|ruby|go|java|csharp|php)?[\s\S]*(for await|async iterator|for .* of|while .*next|hasNext|nextPage|autoPagingEach|eachPage|iterator)/i.test(t) },
  { id: 'manual-pagination', points: 8, message: 'Shows manual next cursor/page token usage.', test: t => /(next_cursor|nextCursor|next page token|nextPageToken|starting_after|after|page_token|cursor)/i.test(t) && /(loop|while|pass|request|next page|subsequent)/i.test(t) },
  { id: 'page-size-limit', points: 8, message: 'Documents limit/page size defaults and maximums.', test: t => /(limit|page size|per_page|pageSize|max page|maximum|default page|up to \d+)/i.test(t) },
  { id: 'stop-condition', points: 8, message: 'Explains when pagination is complete.', test: t => /(no more pages|next.*null|has_more.*false|hasMore.*false|empty cursor|stop|done|last page)/i.test(t) },
  { id: 'ordering-stability', points: 8, message: 'Explains ordering stability and duplicate/missing item risks.', test: t => /(stable order|ordering|sort|deterministic|duplicate|missing|created_at|id tie|snapshot)/i.test(t) },
  { id: 'filter-sort-interaction', points: 6, message: 'Mentions keeping filters/sort consistent across pages.', test: t => /(filter|sort|query)/i.test(t) && /(same|consistent|do not change|keep)/i.test(t) },
  { id: 'error-resume', points: 7, message: 'Explains error handling and resume behavior.', test: t => /(error|retry|resume|restart|failed page|network|rate limit|429|backoff)/i.test(t) && /(cursor|token|page)/i.test(t) },
  { id: 'memory-warning', points: 6, message: 'Warns about memory/performance for collecting all results.', test: t => /(memory|large result|stream|lazy|do not load|collect all|performance|backpressure)/i.test(t) },
  { id: 'response-shape', points: 8, message: 'Documents page response shape and item collection field.', test: t => /(data|items|results|records)/i.test(t) && /(next_cursor|nextCursor|has_more|hasMore|next_page|nextPageToken|cursor)/i.test(t) },
  { id: 'rate-limit', points: 5, message: 'Mentions rate limits/backoff while paging.', test: t => /(rate limit|429|Retry-After|backoff|throttle|requests per)/i.test(t) },
  { id: 'examples', points: 7, message: 'Includes practical examples and expected behavior.', test: t => /(example|for example|expected|returns|prints|you should see|first page|all pages)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditSdkPaginationDocs(markdown, options = {}) {
  const text = String(markdown || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const warnings = buildWarnings(text);
  return {
    score,
    minScore: options.minScore ?? 80,
    passed: score >= (options.minScore ?? 80),
    earned,
    possible,
    checks,
    warnings,
    recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id))
  };
}

function buildWarnings(text) {
  const warnings = [];
  if (/offset/i.test(text) && !/(stable|duplicate|missing|sort|snapshot)/i.test(text)) warnings.push('Offset pagination docs should mention stability risks when data changes.');
  if (/auto[- ]?pagination|all pages/i.test(text) && !/(memory|stream|lazy|large result|limit)/i.test(text)) warnings.push('Auto-pagination docs should warn about memory and large result sets.');
  if (/(filter|sort)/i.test(text) && !/(same|consistent|do not change|keep)/i.test(text)) warnings.push('Pagination docs with filters/sort should tell users to keep them consistent across pages.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'pagination-model': 'Explain whether the SDK uses cursor, page token, offset, or page-number pagination.',
    'auto-pagination': 'Document auto-pagination behavior or explicitly say users must page manually.',
    'iterator-example': 'Add iterator/loop code for consuming all pages.',
    'manual-pagination': 'Show how to pass next cursor/page token into the next request.',
    'page-size-limit': 'Document default and maximum page size/limit.',
    'stop-condition': 'Explain how users know there are no more pages.',
    'ordering-stability': 'Explain stable ordering and duplicate/missing item risks.',
    'filter-sort-interaction': 'Tell users to keep filters and sort the same across pages.',
    'error-resume': 'Explain how to retry or resume after a page fetch fails.',
    'memory-warning': 'Warn about collecting all pages into memory; suggest streaming/lazy iteration.',
    'response-shape': 'Show response shape including items and next cursor/token fields.',
    'rate-limit': 'Mention 429/rate-limit/backoff behavior while paging.',
    examples: 'Add practical examples and expected behavior.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} sdk-pagination-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
