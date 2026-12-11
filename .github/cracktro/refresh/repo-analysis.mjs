#!/usr/bin/env node
// Recompute the `repo` band figures from a checkout of githubnext/ado-aw (repo-analysis.md).
// Usage: node .github/cracktro/refresh/repo-analysis.mjs [--repo DIR] [--since 2026-03-06] [--until 2026-12-11]
// Prints JSON. Authors are aggregated into classes; no personal login or name is printed.
import { execFileSync } from "node:child_process";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const repo = arg("--repo", ".");
const since = arg("--since", "2026-03-06");
const until = arg("--until", "2026-12-11");
const git = (...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
const files = (...specs) => git("ls-files", "--", ...specs).split("\n").filter(Boolean);
const lines = list => list.reduce((n, f) => n + git("show", `HEAD:${f}`).split("\n").length - 1, 0);
const grepCount = (re, ...specs) => { try { return git("grep", "-hE", re, "--", ...specs).split("\n").filter(Boolean).length; } catch { return 0; } };

const rsSrc = files("src/*.rs", "src/**/*.rs"), rsTests = files("tests/*.rs", "tests/**/*.rs"), rsDerive = files("ado-aw-derive/**/*.rs");
const ts = files("*.ts").filter(f => !f.endsWith(".gen.ts"));
const code = {
  rust_src: lines(rsSrc), rust_tests_dir: lines(rsTests), rust_derive: lines(rsDerive),
  typescript: lines(ts), docs_md: lines(files("docs/*.md", "docs/**/*.md")), site_mdx: lines(files("*.mdx")),
};
code.rust = code.rust_src + code.rust_tests_dir + code.rust_derive;
code.rust_plus_ts = code.rust + code.typescript;

const modules = {};
for (const d of ["compile", "safe_outputs", "audit", "ado", "inspect", "runtimes", "ado_proxy", "tools", "sanitize", "mcp_author"])
  modules[`src/${d}`] = lines(files(`src/${d}/*.rs`, `src/${d}/**/*.rs`));
modules["src/*.rs (top level)"] = lines(files("src/*.rs").filter(f => !f.slice(4).includes("/")));
const safeOutputFiles = files("src/safe_outputs/*.rs").length;

const TEST = "#\\[(tokio::)?test";
const tests = {
  rust_inline: grepCount(TEST, "src", "ado-aw-derive"),
  rust_integration: grepCount(TEST, "tests"),
  typescript: grepCount("^[[:space:]]*(it|test)(\\.each\\([^)]*\\))?\\(", "*.test.ts", "*.test.mjs"),
};
tests.total = tests.rust_inline + tests.rust_integration + tests.typescript;

const log = git("log", `--since=${since}`, `--until=${until}`, "--format=%an%x09%s").split("\n").filter(Boolean).map(l => l.split("\t"));
const authors = { agentic_workflows: 0, release_please: 0, copilot_agent: 0, dependabot: 0, maintainers: 0 };
for (const [an, s] of log) {
  if (/^github-actions/.test(an)) authors[/^chore\(main\): release/.test(s) ? "release_please" : "agentic_workflows"]++;
  else if (/^Copilot$|^copilot-swe-agent/.test(an)) authors.copilot_agent++;
  else if (/^dependabot/.test(an)) authors.dependabot++;
  else authors.maintainers++;
}
const conventional = log.filter(([, s]) => /^[a-z]+(\([^)]*\))?!?: /.test(s)).length;

console.log(JSON.stringify({
  head: git("rev-parse", "HEAD").trim(), window: [since, until],
  code, modules, safe_output_files: safeOutputFiles, tests,
  commits: { total: log.length, conventional, authors, non_human: log.length - authors.maintainers },
}, null, 2));
