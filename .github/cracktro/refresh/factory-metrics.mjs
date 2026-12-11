#!/usr/bin/env node
// Read-only: recompute every measured figure on the ado-aw cracktro deck (PRs, bot issues and workflow runs).
// Usage: node .github/cracktro/refresh/factory-metrics.mjs [FROM=2026-03-06] [TO=2026-12-11]
// Needs `gh auth login` and the installed skill (.agents/skills/cracktro). Prints JSON; writes nothing.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { repo, repoRoot } from "../../../.agents/skills/cracktro/refresh/repo.mjs";

const [FROM = "2026-03-06", TO = "2026-12-11"] = process.argv.slice(2);
const REPO = repo();
const ROOT = repoRoot();
const gh = args => execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28 });
const inWindow = iso => iso && iso.slice(0, 10) >= FROM && iso.slice(0, 10) <= TO;
// Agentic output carries a hidden `gh-aw-workflow-id: <id>` marker in its body; that is the attribution.
const wfOf = body => /gh-aw-workflow-id:\s*([\w-]+)/.exec(body || "")?.[1] ?? null;
// `gh pr list` stops at 1,000 results, so page the REST list endpoints instead.
const page = path => gh(["api", "--paginate", path, "--jq", ".[]|@json"]).split("\n").filter(Boolean).map(l => JSON.parse(l));

const prs = page(`repos/${REPO}/pulls?state=all&per_page=100`).filter(p => inWindow(p.created_at));
const author = p => p.user?.login ?? "ghost";
const tally = (rows, key) => {
  const out = {};
  for (const r of rows) {
    const k = key(r);
    if (!k) continue;
    const o = (out[k] ??= { opened: 0, merged: 0 });
    o.opened++;
    if (r.merged_at) o.merged++;
  }
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1].opened - a[1].opened));
};
const bot = prs.filter(p => author(p) === "github-actions[bot]");
const months = {};
for (const p of prs) {
  const m = (months[p.created_at.slice(0, 7)] ??= { total: 0, bot: 0, copilot: 0 });
  m.total++;
  if (author(p) === "github-actions[bot]") m.bot++;
  if (author(p) === "Copilot") m.copilot++;
}

const issues = page(`repos/${REPO}/issues?state=all&creator=app/github-actions&per_page=100&since=${FROM}T00:00:00Z`)
  .filter(i => !i.pull_request && inWindow(i.created_at));
const issuesBy = {};
for (const i of issues) {
  const k = wfOf(i.body) ?? (i.title.startsWith("[aw]") ? "[aw] failure report" : "other");
  const o = (issuesBy[k] ??= { filed: 0, completed: 0 });
  o.filed++;
  if (i.state_reason === "completed") o.completed++;
}

const count = (file, extra = "") =>
  Number(gh(["api", `repos/${REPO}/actions/workflows/${file}/runs?created=${FROM}..${TO}&per_page=1${extra}`, "--jq", ".total_count"]).trim());
const runs = {};
for (const file of readdirSync(`${ROOT}/.github/workflows`).filter(f => f.endsWith(".lock.yml")).sort()) {
  runs[file.replace(/\.lock\.yml$/, "")] = { total: count(file), success: count(file, "&status=success"), skipped: count(file, "&status=skipped") };
}

console.log(JSON.stringify({
  repo: REPO, window: { from: FROM, to: TO }, snapshot: new Date().toISOString().slice(0, 10),
  prs: { total: prs.length, merged: prs.filter(p => p.merged_at).length, byAuthor: tally(prs, author), byWorkflow: tally(bot, p => wfOf(p.body)) },
  months: Object.fromEntries(Object.entries(months).sort()),
  issues: { total: issues.length, byWorkflow: issuesBy },
  runs,
}, null, 1));
