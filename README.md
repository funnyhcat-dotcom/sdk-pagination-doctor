# sdk-pagination-doctor

A zero-dependency CLI that audits SDK pagination documentation for real user clarity.

It catches common docs gaps around cursor tokens, auto-pagination, manual loops, page limits, stop conditions, stable ordering, filter/sort consistency, resume behavior, rate limits, and memory safety.

## Quickstart

```bash
npx sdk-pagination-doctor README.md
```

## Usage

```text
sdk-pagination-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

## Options

| Option | Default | Description |
|---|---:|---|
| `--min-score <0-100>` | `80` | Minimum score needed for exit code 0. |
| `--json` | `false` | Print machine-readable output. |
| `--expect-fail` | `false` | Invert exit status for bad fixture tests. |
| `--help` | `false` | Print help. |

## Checks

- pagination model: cursor, page token, offset, or page number
- auto-pagination support
- iterator or loop example
- manual next cursor/page token usage
- default and maximum page size
- completion/stop condition
- stable ordering and duplicate/missing risks
- filter/sort consistency across pages
- error recovery and resume behavior
- memory/performance warning
- response shape
- rate-limit/backoff notes
- practical examples

## CI usage

```yaml
- name: Audit SDK pagination docs
  run: npx sdk-pagination-doctor README.md --min-score 85
```

## Examples

```bash
node bin/sdk-pagination-doctor.js examples/good.md --min-score 90
node bin/sdk-pagination-doctor.js examples/bad.md --min-score 90 --expect-fail
```

## Exit codes

| Code | Meaning |
|---:|---|
| 0 | Score met the threshold. |
| 1 | Score was below the threshold. |
| 2 | Missing file, invalid option, or unreadable file. |

## Development

```bash
npm test
npm run check
```

## License

MIT
