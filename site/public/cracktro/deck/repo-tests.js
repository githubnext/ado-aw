// 5,028 tests, 69% inline (MEASURED, .github/cracktro/refresh/repo-analysis.md §4.3)
window.CracktroDeck.slide({
  id: "repo-tests",
  build: (k) => k.slide({
    id: "repo-tests",
    group: "repo",
    kicker: ["Tests", "Rust", "vitest"],
    title: [k.em("5,028"), " tests guard the tree; 69% sit inline"],
    lede: "Counted as test attributes and vitest cases at the pinned commit: most tests live in the same file as the code they pin.",
    ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Why the bash lint test exists",
        "file": "tests/bash_lint_tests.rs",
        "lines": [
          "//! Integration test that lints the bash bodies of compiled pipeline YAML",
          "//! using `shellcheck`.",
          "//!",
          "//! ## Why this test exists",
          "//!",
          "//! Pipeline templates contain dozens of multi-line `bash:` steps. ADO bash",
          "//! steps fail only on the *last* command's exit code by default, which makes",
          "//! it easy for an earlier command to fail silently and the step to still",
          "//! report green. Rather than spread `set -eo pipefail` boilerplate across",
          "//! every step, we lint each bash body with shellcheck. Real silent-failure",
          "//! patterns surface here:",
          "//!",
          "//! * **SC2164** — `cd $X` without `|| exit` (the canonical silent-failure)"
        ],
        "first": 1,
        "mark": [1, 7, 13],
        "note": "One of the 339 integration tests: it compiles fixtures and shellchecks every generated bash step.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/tests/bash_lint_tests.rs?plain=1#L1-L13"
      })
    ],
    body: k.split({
      file: "src/hash.rs",
      first: 8,
      lines: [
        { t: "/// Compute the SHA-256 hex digest of a byte slice." },
        { t: "pub(crate) fn sha256_hex(data: &[u8]) -> String {" },
        { t: "    let hash = Sha256::digest(data);" },
        { t: "    hash.iter().map(|b| format!(\"{:02x}\", b)).collect()" },
        { t: "}" },
        { t: "" },
        { t: "#[cfg(test)]", step: 1 },
        { t: "mod tests {", step: 1 },
        { t: "    use super::*;", step: 1 },
        { t: "", step: 1 },
        { t: "    #[test]", step: 1 },
        { t: "    fn test_sha256_empty() {", step: 1 },
        { t: "        // SHA-256 of empty input is well-known.", step: 1 },
      ],
      outs: [
        { tag: "Inline", title: "#[cfg(test)] in src/", text: "The test module sits in the same file, right under the function it pins.", step: 1 },
        { tag: "Integration", title: "tests/*.rs", text: "Compile fixtures end to end and shellcheck every bash step they emit.", step: 2 },
        { tag: "Runtime kit", title: "vitest · 99 files", text: "The bundled TypeScript helpers, tested in isolation.", step: 3 },
      ],
    }),
    measured: {
      title: "Test cases at 21f7578",
      source: "git grep #[test] · it( · 2026-12-11",
      lw: 440,
      rows: [
        { label: "Rust · inline in src/", value: 3456, pk: true },
        { label: "TypeScript · vitest", value: 1233 },
        { label: "Rust · tests/ integration", value: 339 },
      ],
      peak: "3,456 of 5,028 tests (69%) live inline, beside the code they test.",
      release: "One test for every 49 lines of Rust and TypeScript. Next: who wrote it all?",
    },
    notes: "What: Three layers of tests, then measured counts per layer.\nWhy: The compiler is guarded mostly by inline unit tests, with a thin integration layer.\nWhen: Third repo slide.\nData: measured at githubnext/ado-aw 21f7578 (2026-12-11), #[test] and #[tokio::test] attributes plus vitest it/test calls; layer roles illustrative; .github/cracktro/refresh/repo-analysis.md §4.3.",
  }),
});
