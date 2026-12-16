# junev

junev is a small TypeScript tool for chunk dedup on checksums and digests: it reads input, reports what it finds, and exits with a clear status code.

junev: compact hash utility for chunk dedup (typescript)


## Links

- [Releases](https://github.com/fehoz/junev/releases) and [wiki](https://github.com/fehoz/junev/wiki)

## Install

```sh
npm install github:fehoz/junev
```

No runtime dependencies. Tested with Node 20+.

## Usage

```sh
npx junev input.hash
```

Or from code:

```ts
import { run } from "./index";

const status = run(["--fix", "data.hash"]);
console.log(status);
```

Exit status is 0 when every digest passes, 1 when something needs attention, 2 on bad input.

## Options

| Flag | What it does |
|---|---|
| `--report json` | print findings as one JSON object per line |
| `--strict` | fail on the first problem instead of collecting all of them |
| `--stdin` | read from standard input instead of a file |
| `--max N` | stop after N digests |
| `--quiet` | print nothing, only set the exit code |

## Why

Two details cause most bugs here. First, line-ending conversion changes the hash of a text file. Second, SRI strings prefix the algorithm name, which plain digests lack.

## Edge cases it handles

- The same file hashed in text mode on Windows can differ.
- Base64 and base64url encodings differ in two characters and padding.
- Hex digests may be upper or lower case for the same value.
- Truncated digests are common in UIs but weaker.

## FAQ

**Can it run in CI?**
Yes. The exit codes are the contract; `--report json` gives machine-readable details.

**Does it change my checksums and digests?**
Only with `--fix`, and then it writes a new file; the input is never modified in place.

**What about very large inputs?**
It streams digests where the format allows, so memory stays roughly flat.

**Why not use a bigger library?**
Use one if you already depend on it. This is for scripts and CI jobs where a single file is easier to audit.


## Contributing

Small pull requests with a test case are welcome.

## Background

Line-ending conversion changes the hash of a text file. SRI strings prefix the algorithm name, which plain digests lack. The same file hashed in text mode on Windows can differ. Base64 and base64url encodings differ in two characters and padding. Hex digests may be upper or lower case for the same value. Truncated digests are common in UIs but weaker.

## Example report

```
junev: digest 1: ok - line-ending conversion changes the hash of a text file
junev: digest 2: warn - SRI strings prefix the algorithm name, which plain digests l
junev: digest 3: fix - the same file hashed in text mode on Windows can differ
junev: digest 4: warn - base64 and base64url encodings differ in two characters and 
```

## Testing

The test suite feeds each edge case above through the index.ts entry point and compares the report byte for byte with a stored expectation. Add a fixture and an expected report for every bug you fix.

## Design choices

There is no configuration file, only flags. Defaults are strict; flags relax them. Errors go to stderr and findings to stdout.

## Changelog

- 0.1.0: first release.
