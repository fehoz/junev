// junev: chunk dedup
// Finds repeated chunk digests: the first sighting is ok, later ones warn.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const VERSION = "0.3.6";

export type Status = "ok" | "fix" | "warn";
export interface Finding { digest: number; status: Status; text: string; key: string; dupOf?: number }

const HEX = /^[0-9a-fA-F]+$/;
const SRI = /^sha(256|384|512)-[A-Za-z0-9+/_-]+={0,2}$/;

/** Canonical key for comparing digests: hex is lower-cased, base64url becomes base64. */
export function keyOf(d: string): string | null {
  if (HEX.test(d) && [32, 40, 64, 128].includes(d.length)) return d.toLowerCase();
  if (SRI.test(d)) {
    const i = d.indexOf("-");
    return d.slice(0, i + 1) + d.slice(i + 1).replace(/-/g, "+").replace(/_/g, "/");
  }
  return null;
}

/** Analyse one digest per line (blank lines and # comments skipped). */
export function analyze(text: string, max = Infinity): Finding[] {
  const out: Finding[] = [];
  const seen = new Map<string, number>();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (out.length >= max) break;
    const n = out.length + 1;
    const key = keyOf(line);
    if (key === null) { out.push({ digest: n, status: "warn", text: line, key: line }); continue; }
    const first = seen.get(key);
    if (first !== undefined) { out.push({ digest: n, status: "warn", text: line, key, dupOf: first }); continue; }
    seen.set(key, n);
    out.push({ digest: n, status: key === line ? "ok" : "fix", text: line, key });
  }
  return out;
}

export function run(argv: string[]): number {
  let quiet = false, stdin = false, strict = false, fix = false, json = false, max = Infinity;
  const paths: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--quiet") quiet = true;
    else if (a === "--stdin" || a === "-") stdin = true;
    else if (a === "--strict") strict = true;
    else if (a === "--fix") fix = true;
    else if (a === "--max") {
      max = Number(argv[++i]);
      if (!Number.isInteger(max) || max < 1) { console.error("junev: --max needs a positive integer"); return 2; }
    } else if (a === "--report") {
      if (argv[++i] !== "json") { console.error("junev: --report only supports json"); return 2; }
      json = true;
    } else if (a.startsWith("--")) { console.error("junev: unknown flag " + a); return 2; }
    else paths.push(a);
  }
  if (!stdin && paths.length !== 1) { console.error("usage: junev [--quiet] [--stdin] [--strict] [--fix] [--max N] [--report json] FILE"); return 2; }
  let text: string;
  try { text = readFileSync(stdin ? 0 : paths[0], "utf8"); }
  catch (e) { console.error("junev: cannot read input: " + (e as Error).message); return 2; }
  const all = analyze(text, max);
  let shown = all;
  if (strict) { const i = all.findIndex((f) => f.status !== "ok"); shown = i < 0 ? [] : all.slice(i, i + 1); }
  if (!quiet) {
    for (const f of shown) {
      const note = f.dupOf ? ` (same as digest ${f.dupOf})` : "";
      if (json) console.log(JSON.stringify({ digest: f.digest, status: f.status, text: f.text, ...(f.dupOf ? { dupOf: f.dupOf } : {}) }));
      else console.log(`junev: digest ${f.digest}: ${f.status} - ${f.text.slice(0, 70)}${note}`);
    }
  }
  if (fix && !stdin) {
    writeFileSync(paths[0] + ".fixed", all.filter((f) => f.dupOf === undefined && f.status !== "warn").map((f) => f.key + "\n").join(""));
  }
  return all.some((f) => f.status !== "ok") ? 1 : 0;
}

export function selfTest(): void {
  const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`expected ${String(b)}, got ${String(a)}`); };
  const h = "d41d8cd98f00b204e9800998ecf8427e";
  eq(keyOf(h.toUpperCase()), h);
  eq(keyOf("d41d"), null);
  const r = analyze(`${h}\n# note\n${h.toUpperCase()}\nnope\n`);
  eq(r.map((f) => f.status).join(","), "ok,warn,warn");
  eq(r[1].dupOf, 1);
  eq(analyze(`${h.toUpperCase()}\n`)[0].status, "fix");
  eq(analyze("a\nb\nc\n", 2).length, 2);
  eq(keyOf("sha256-47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU="), "sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=");
  eq(run([]), 2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  if (process.argv.includes("--self-test")) { selfTest(); console.log("self-test ok"); process.exit(0); }
  process.exit(run(process.argv.slice(2)));
}
