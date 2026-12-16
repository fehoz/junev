# junev design notes

These design notes explain why junev keeps its chunk dedup report sorted, small and free of runtime dependencies.

Scope: chunk dedup for checksums and digests, nothing else.

- Deterministic output: findings are sorted before printing.
- No network access and no dependencies.
- Truncated digests are common in UIs but weaker, so the parser treats that case explicitly.
