---
name: cracktro-refresh-guardrails
description: Refresh the per-workflow guardrail matrix on the guardrails slide of the ado-aw cracktro deck.
---

# Refresh: guardrails

## 1. Slide

`guardrails` in `site/public/cracktro/` (`deck/guardrails.js` rows array, `slides.md`).

## 2. Window & snapshot

- Window: none; a point-in-time read of the compiled workflows.
- Snapshot: 2026-12-11, `.github/workflows/*.lock.yml` at commit 164efbbf.

## 3. Sources

- The 26 compiled `.github/workflows/*.lock.yml` files (gh-aw output, not the `.md` front matter).
- Safe-outputs config: the JSON line after `config.json" << 'GH_AW_SAFE_OUTPUTS_CONFIG_…'`.
- Network allowlist: the AWF config's `"allowDomains":[…]`.

Checks, per workflow:

1. Read-only agent: the `agent` job has no `write` permission other than `copilot-requests` (model access, not a repository scope).
2. Network allowlist: `allowDomains` is present; the slide shows its length.
3. Detection gate: a `detection` job exists and `safe_outputs.needs` includes it.
4. Every write capped: every write type in the safe-outputs config has a `max`. Non-write keys are excluded:
   `create_report_incomplete_issue`, `missing_data`, `missing_tool`, `noop`, `report_incomplete`, `mentions`.
   The per-run write budget is the sum of every `max`.
5. Writes in own job: the `safe_outputs` job holds `write` permissions.

## 4. Queries (baseline values at the snapshot)

```python
import glob,json,re,os,yaml
NONWRITE={"create_report_incomplete_issue","missing_data","missing_tool","noop","report_incomplete","mentions"}
out=[]
for f in sorted(glob.glob(".github/workflows/*.lock.yml")):
    t=open(f).read(); y=yaml.safe_load(t); jobs=y["jobs"]
    name=os.path.basename(f)[:-9]
    ap=jobs["agent"].get("permissions",{}) or {}
    ro=all(v!="write" or k=="copilot-requests" for k,v in (ap.items() if isinstance(ap,dict) else []))
    m=re.search(r'"allowDomains":\[(.*?)\]',t); doms=len(re.findall(r'"[^"]+"',m.group(1))) if m else 0
    so=jobs.get("safe_outputs",{}); need=so.get("needs",[]); need=[need] if isinstance(need,str) else need
    det="detection" in jobs and "detection" in need
    cm=re.search(r"config\.json\" << '(GH_AW_SAFE_OUTPUTS_CONFIG_\w+)'\n(.*?)\n",t)
    cfg=json.loads(cm.group(2)); w={k:v for k,v in cfg.items() if k not in NONWRITE}
    capped=all(isinstance(v,dict) and "max" in v for v in w.values())
    budget=sum(v.get("max",0) for v in w.values() if isinstance(v,dict))
    sp=so.get("permissions",{}) or {}
    sep=any(v=="write" for v in sp.values())
    out.append([name,ro,doms,det,capped,budget,len(w),sep])
for r in out: print(r)
print(len(out), sum(r[1]+r[3]+r[4]+r[7]+(r[2]>0) for r in out))
b=sorted(r[5] for r in out); print("budget==1",sum(x==1 for x in b),"median",b[12],b[13])
```

```text
# 26 workflows · 130 of 130 checks pass
# allowDomains 45–76, median 52 · 47 write tools
# budget 1 ×11, 2 ×3, 7, 11 ×6, 30, 34, 40, 66, 85 (pr-sous-chef) · median 2
```

| Figure | Value |
|---|---|
| Workflows / checks passing | 26 / 130 of 130 |
| Allowlisted domains | 45–76, median 52 |
| Write tools (all capped) | 47 |
| Per-run write budget | 1–85, median 2 |
| Budget of 1 | 11 of 26 |
| Widest budget | 85, pr-sous-chef (`disabled_manually`, see `factory-metrics.md`) |

## 5. Update steps

1. Re-run the script from the repository root; replace the `rows` array in `deck/guardrails.js` (name, domains, budget, write types), sorted by budget.
2. Update the side cards, title, header source line, Notes, Summary, Steps and Reading in `slides.md`.
3. If any check fails, the title and peak change: show the failing cells, do not hide them.
4. Re-run story rank and keep the minimum at or above 80.

## 6. Validation

- The workflow count matches the lock files and `factory-metrics.md`.
- Every row has five booleans; passes = 5 × workflows only when all pass.

## 7. Pitfalls

- These are compiled settings, not observed runtime behaviour.
- Do not claim why pr-sous-chef is disabled.
- `mentions` is configuration, not a write; keep it excluded.
