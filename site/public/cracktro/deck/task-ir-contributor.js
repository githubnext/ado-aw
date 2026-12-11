// The IR contributor's PRs merge at 96%, twice the agent average (MEASURED peak, illustrative mechanism)
window.CracktroDeck.slide({
  id: "task-ir-contributor",
  build: (k) => {

    return k.slide({
      id: "task-ir-contributor",
      group: "improvers",
      kicker: ["ado-task-ir-contributor","every 4h","copilot"],
      title: ["One typed ADO task per PR: ", k.em("54 of 56"), " merged, twice the agent average"],
      lede: "Each run reads the Azure DevOps task docs and turns one task from raw string inputs into a typed Rust builder.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "IR contributor output",
        "file": ".github/workflows/ado-task-ir-contributor.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-pull-request:",
          "    max: 1",
          "    protected-files: fallback-to-issue",
          "    allowed-files:"
        ],
        "first": 18,
        "mark": [
          21,
          22,
          23
        ],
        "note": "One PR; protected files fall back to an issue.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/ado-task-ir-contributor.md?plain=1#L18-L24"
      }),
      window.CracktroDeck.evidence({
        "kind": "pull",
        "title": "A merged builder PR",
        "file": "githubnext/ado-aw#1017",
        "lines": [
          "Previously, any code that needed to emit a `CopyFiles@2` step had to hand-craft",
          "`TaskStep::new(\"CopyFiles@2\", ...)` with raw string inputs. This PR introduces a",
          "well-typed `copy_files_step()` helper that makes required inputs explicit at the"
        ],
        "first": 7,
        "mark": [
          8
        ],
        "outcome": "merged",
        "note": "Written by ado-task-ir-contributor; later refactored into a builder struct.",
        "href": "https://github.com/githubnext/ado-aw/pull/1017"
      })
      ],
      body: k.trace({ panels: [
        { file: "raw YAML step · before", hit: 4, lines: [
          "- task: CopyFiles@2",
          "  inputs:",
          "    Contents: \"**/*.rs\"",
          "    SourceFolder: src",
          "    TargetFoldr: out    # typo, still YAML",
        ] },
        { file: "typed builder · after", hit: 1, lines: [
          "#[derive(Deserialize)]",
          "#[serde(deny_unknown_fields)]  // typo flagged",
          "pub struct CopyFiles { … }",
          "CopyFiles::new(\"**/*.rs\", \"out\")",
          "    .source_folder(\"src\").into_step()",
        ] },
      ] }),
      measured: {
        title: "PRs merged, of PRs opened",
        source: "GitHub API · githubnext/ado-aw · 2026-03-06→12-11",
        lw: 470,
        rows: [
          { label: "ado-task-ir-contributor", value: 96.4, of: 100, text: "54/56 · 96%", pk: true },
          { label: "maintainer (people)", value: 92.6, of: 100, text: "275/297 · 93%" },
          { label: "Copilot coding agent", value: 87.2, of: 100, text: "212/243 · 87%" },
          { label: "all 26 agentic workflows", value: 49.2, of: 100, text: "563/1,145 · 49%" },
        ],
        peak: "102 runs → 56 PRs → 54 merged: a narrow, documented task is accepted as often as the maintainer's own work.",
        release: "Mechanical work with a spec to copy gets merged. The keepers next face specs that move under them.",
      },
      notes: "What: A raw YAML task step with a typo beside its typed builder, then merge rates.\nWhy: Typed builders catch input mistakes raw YAML lets through; one-task PRs from a spec merge almost always.\nWhen: Last improvers slide (Release), after tests-pair and before band-upstream.\nData: measured counts from factory-metrics.md (runs 102, 100 success; PRs 56 opened, 54 merged; comparison rows maintainer 297/275, Copilot coding agent 243/212, all agentic 1,145/563); mechanism illustrative (the YAML typo is a constructed example).",
    });
  },
});
