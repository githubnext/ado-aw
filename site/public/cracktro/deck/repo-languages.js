// Rust writes 80% of the code lines (MEASURED, .github/cracktro/refresh/repo-analysis.md §4.1)
window.CracktroDeck.slide({
  id: "repo-languages",
  build: (k) => k.slide({
    id: "repo-languages",
    group: "repo",
    kicker: ["Code", "languages", "lines"],
    title: ["Rust writes ", k.em("80%"), " of 244,255 code lines"],
    lede: "Beyond the workflows sits the product: a Rust compiler and a TypeScript runtime kit, counted line by line at the pinned commit.",
    ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "The compiler crate",
        "file": "Cargo.toml",
        "lines": [
          "[package]",
          "name = \"ado-aw\"",
          "version = \"0.54.0\"",
          "edition = \"2024\"",
          "",
          "[dependencies]",
          "ado-aw-derive = { path = \"ado-aw-derive\" }",
          "clap = { features = [\"derive\", \"env\"], version = \"4.5.40\" }"
        ],
        "first": 1,
        "mark": [4, 7],
        "note": "One Rust 2024 crate plus a proc-macro crate; 195,411 Rust lines in 273 files.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/Cargo.toml?plain=1#L1-L8"
      })
    ],
    body: k.split({
      file: "Cargo.toml",
      first: 1,
      lines: [
        { t: "[package]" },
        { t: "name = \"ado-aw\"" },
        { t: "version = \"0.54.0\"" },
        { t: "edition = \"2024\"", step: 1 },
        { t: "" },
        { t: "[dependencies]" },
        { t: "ado-aw-derive = { path = \"ado-aw-derive\" }", step: 2 },
        { t: "clap = { features = [\"derive\", \"env\"], version = \"4.5.40\" }" },
      ],
      outs: [
        { tag: "Compiler", title: "Rust 2024 · 273 files", text: "Parses front matter, builds the typed pipeline IR and emits Azure DevOps YAML.", step: 1 },
        { tag: "Runtime kit", title: "TypeScript · 207 files", text: "ado-script helpers bundled by ncc: gates, prompt imports, execution context, the ADO proxy.", step: 2 },
      ],
    }),
    measured: {
      title: "Lines per language at 21f7578",
      source: "git ls-files · wc -l · 2026-12-11",
      lw: 420,
      rows: [
        { label: "Rust · src/", value: 178409, pk: true },
        { label: "TypeScript · ado-script", value: 48844 },
        { label: "Rust · tests/", value: 16664 },
        { label: "Markdown · docs/", value: 11099 },
        { label: "MDX · site", value: 9997 },
      ],
      peak: "Rust: 195,411 of 244,255 code lines (80%), counting tests/ and the derive crate.",
      release: "Next: where those 178,409 compiler lines actually live.",
    },
    notes: "What: A Cargo.toml excerpt names the two halves; then measured lines per language.\nWhy: The agents tend a real compiler, mostly Rust, with a TypeScript runtime kit.\nWhen: First repo slide.\nData: measured at githubnext/ado-aw 21f7578 (2026-12-11), generated *.gen.ts excluded; .github/cracktro/refresh/repo-analysis.md §4.1.",
  }),
});
