// Red-team findings close in a median 12 hours, but three have waited up to 189 days (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/red-team.md (GitHub API · githubnext/ado-aw · issues carrying
// gh-aw-workflow-id: red-team-security, filed 2026-04-14→10-13, snapshot 2026-12-11):
// 16 issues (13 High, 3 Medium); 13 closed as completed, median 12.0 h filed→closed, 8 within a day; 3 open, all High.
window.CracktroDeck.slide({
  id: "red-team",
  build: (k) => {
    const { h } = window.CracktroDeck;
    const T0 = Date.UTC(2026, 3, 1), SNAP = Date.UTC(2026, 11, 11), DAYS = (SNAP - T0) / 864e5;
    const PW = 1000, RH = 24;
    // [issue, severity, filed, closed | null] — closed as completed, or still open at the snapshot
    const rows = [
      [171, "H", "2026-04-14T11:29:53Z", "2026-04-14T12:25:33Z"],
      [209, "M", "2026-04-15T00:53:57Z", "2026-06-01T14:42:18Z"],
      [238, "H", "2026-04-17T00:54:18Z", "2026-06-01T14:42:14Z"],
      [260, "H", "2026-04-19T00:55:46Z", "2026-05-21T09:27:58Z"],
      [269, "H", "2026-04-21T01:01:06Z", "2026-04-24T10:41:13Z"],
      [369, "H", "2026-05-01T01:01:03Z", "2026-05-01T08:06:25Z"],
      [394, "M", "2026-05-05T01:02:35Z", "2026-05-05T08:01:59Z"],
      [426, "M", "2026-05-07T01:06:19Z", "2026-05-07T07:48:14Z"],
      [479, "H", "2026-05-09T01:09:16Z", "2026-05-09T08:15:28Z"],
      [499, "H", "2026-05-11T01:10:07Z", "2026-05-11T06:51:10Z"],
      [522, "H", "2026-05-13T01:04:51Z", "2026-05-13T13:07:31Z"],
      [546, "H", "2026-05-15T01:11:02Z", "2026-05-17T20:59:25Z"],
      [855, "H", "2026-06-05T01:13:50Z", null],
      [1014, "H", "2026-06-15T01:24:05Z", "2026-06-15T13:55:06Z"],
      [2261, "H", "2026-09-29T00:47:47Z", null],
      [2331, "H", "2026-10-13T01:05:36Z", null],
    ];
    const x = (iso) => ((Date.parse(iso) - T0) / 864e5 / DAYS) * PW;
    const css = `
      .rt { display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 36px; width: 100%; align-items: start; }
      .rt-chart { display: grid; gap: 10px; }
      .rt-chart > header { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; }
      .rt-chart > header b { font: 650 24px/1.2 var(--sans); color: #f0f6fc; }
      .rt-chart > header span { font: 500 15px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .rt-plot { display: grid; grid-template-columns: 70px ${PW}px; gap: 10px; }
      .rt-y { position: relative; height: ${rows.length * RH}px; font: 500 14px/1 var(--mono); color: var(--muted); }
      .rt-y span { position: absolute; right: 0; transform: translateY(-50%); }
      .rt-f { position: relative; width: ${PW}px; height: ${rows.length * RH}px; border-left: 1px solid var(--line); border-bottom: 1px solid var(--line);
        background: repeating-linear-gradient(180deg, transparent 0 ${RH - 1}px, #30363d55 ${RH - 1}px ${RH}px); }
      .rt-bar { position: absolute; height: 8px; margin-top: -4px; border-radius: 4px; background: #8b949e; width: 0; opacity: 0;
        transition: width .9s ease-out, opacity .4s; }
      .rt-dot { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: #c9d1d9; border: 2px solid #0d1117; }
      .rt-dot.rt-m { background: transparent; border: 2px solid #c9d1d9; }
      .rt:has(.rt-s1:not(.cr-reveal-future)) .rt-bar.rt-c { width: var(--w); opacity: 1; }
      .rt:has(.rt-s2:not(.cr-reveal-future)) .rt-bar.rt-c:not(.rt-day) { opacity: .3; }
      .rt:has(.rt-s2:not(.cr-reveal-future)) .rt-bar.rt-day { background: #f0f6fc; box-shadow: 0 0 10px 1px #f0f6fc88; }
      .rt:has(.rt-s3:not(.cr-reveal-future)) .rt-bar.rt-c { opacity: .25; box-shadow: none; background: #8b949e; }
      .rt:has(.rt-s3:not(.cr-reveal-future)) .rt-bar.rt-o { width: var(--w); opacity: 1; }
      .rt-bar.rt-o { background: var(--bad, #f85149); box-shadow: 0 0 14px 1px #f8514988; }
      .rt-lab { position: absolute; transform: translateY(-50%); font: 600 16px/1 var(--mono); color: #ff7b72; white-space: nowrap; opacity: 0; transition: opacity .5s .6s; }
      .rt:has(.rt-s3:not(.cr-reveal-future)) .rt-lab { opacity: 1; }
      .rt-snap { position: absolute; top: -8px; bottom: 0; right: 0; border-right: 2px dashed var(--muted); opacity: .6; }
      .rt-x { position: relative; margin-left: 80px; width: ${PW}px; height: 18px; font: 500 14px/1 var(--mono); color: var(--muted); }
      .rt-x span { position: absolute; transform: translateX(-50%); }
      .rt-key { display: flex; gap: 22px; margin-left: 80px; font: 500 15px/1.2 var(--mono); color: var(--muted); }
      .rt-key i { display: inline-block; width: 12px; height: 12px; border-radius: 50%; margin-right: 7px; vertical-align: -1px; background: #c9d1d9; }
      .rt-key i.rt-m { background: transparent; border: 2px solid #c9d1d9; width: 8px; height: 8px; }
      .ct .rt-hide.cr-reveal-item.cr-reveal-future { opacity: 0; transform: none; }
      .ct .rt-hide.cr-reveal-item { transform: none; }
      .rt-side { display: grid; gap: 14px; align-content: start; }
      .rt-st { display: grid; gap: 6px; padding: 14px 22px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
      .rt-st b { font: 750 46px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
      .rt-st span { font: 500 18px/1.3 var(--mono); color: var(--muted); }
      .rt-st.cr-reveal-current { border-color: var(--ac); }
      .rt-st.rt-s3 b { color: #ff7b72; }
      .rt-st.rt-s3.cr-reveal-current { border-color: #f85149; box-shadow: 0 0 0 1px #f85149, 0 18px 50px -20px #f85149; }
      .rt-rel { grid-column: 1 / -1; font: 600 25px/1.35 var(--sans); color: var(--ac); }
      .ct .rt-rel.cr-reveal-current { outline: none; }
      @media (prefers-reduced-motion: reduce) { .rt-bar, .rt-lab { transition: none; } }
      body.light .rt-f { background: repeating-linear-gradient(180deg, transparent 0 ${RH - 1}px, #d0d7de88 ${RH - 1}px ${RH}px); }
      body.light .rt-st { background: #ffffffe6; }
      body.light :is(.rt-st b, .rt-chart > header b) { color: #1f2328; }
      body.light .rt-dot { background: #57606a; border-color: #ffffff; }
      body.light .rt-dot.rt-m, body.light .rt-key i.rt-m { background: transparent; border-color: #57606a; }
      body.light .rt-key i { background: #57606a; }
      body.light .rt:has(.rt-s2:not(.cr-reveal-future)) .rt-bar.rt-day { background: #1f2328; box-shadow: none; }
      body.light .rt-st.rt-s3 b, body.light .rt-lab { color: #cf222e; }
    `;
    const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const marks = [];
    rows.forEach(([n, sev, filed, closed], i) => {
      const top = i * RH + RH / 2, left = x(filed);
      const open = !closed;
      const end = open ? PW : x(closed);
      const fast = !open && Date.parse(closed) - Date.parse(filed) <= 864e5;
      marks.push(h("div", { class: `rt-bar ${open ? "rt-o" : "rt-c"}${fast ? " rt-day" : ""}`,
        style: `top: ${top}px; left: ${left}px; --w: ${Math.max(6, end - left).toFixed(1)}px` }));
      marks.push(h("div", { class: `rt-dot${sev === "M" ? " rt-m" : ""}`, style: `top: ${top}px; left: ${left}px` }));
      if (open) {
        const age = Math.round((SNAP - Date.parse(filed)) / 864e5);
        const late = left > PW / 2;
        marks.push(h("div", { class: "rt-lab", style: late
          ? `top: ${top}px; right: ${PW - left + 14}px`
          : `top: ${top - 15}px; left: ${left + 10}px` }, `#${n} open · ${age} days`));
      }
    });
    const body = h("div", { class: "rt" },
      h("style", {}, css),
      h("div", { class: "rt-chart", role: "figure", "aria-label": "One row per issue filed by red-team-security, from its first issue on 2026-04-14 to the snapshot on 2026-12-11. A dot marks the day it was filed; a bar runs to the day it was closed as completed. 13 issues closed with a median of 12 hours from filing, 8 of them within a day. 3 High-severity issues, filed on 2026-06-05, 2026-09-29 and 2026-10-13, were still open at the snapshot: 189, 73 and 59 days. Measured, GitHub API." },
        h("header", {}, h("b", {}, "One row per red-team issue · filed → closed as completed"), h("span", {}, "MEASURED · GitHub API · 2026-04-14→12-11")),
        h("div", { class: "rt-plot" },
          h("div", { class: "rt-y", "aria-hidden": "true" }, ...rows.map(([n], i) => h("span", { style: `top: ${i * RH + RH / 2}px` }, `#${n}`))),
          h("div", { class: "rt-f", "aria-hidden": "true" }, ...marks, h("div", { class: "rt-snap" }))),
        h("div", { class: "rt-x", "aria-hidden": "true" },
          ...months.map((m, i) => h("span", { style: `left: ${x(new Date(Date.UTC(2026, 3 + i, 1)).toISOString())}px` }, m))),
        h("div", { class: "rt-key" }, h("span", {}, h("i", {}), "High"), h("span", {}, h("i", { class: "rt-m" }), "Medium"), h("span", {}, "dashed line · snapshot 2026-12-11"))),
      h("div", { class: "rt-side" },
        k.at(1, h("div", { class: "rt-st rt-s1 rt-hide" }, h("b", {}, "12 hours"), h("span", {}, "median, filed → closed · 13 closed as completed"))),
        k.at(2, h("div", { class: "rt-st rt-s2 rt-hide" }, h("b", {}, "8 of 13"), h("span", {}, "closed within a day of filing"))),
        k.at(3, h("div", { class: "rt-st rt-s3 rt-hide" }, h("b", {}, "3 still open"), h("span", {}, "all High · 59, 73 and 189 days")))),
      k.at(4, h("div", { class: "rt-rel rt-hide" }, "12 issues in April and May, nearly all closed fast. 4 since June, and 3 of those 4 are still open.")));

    return k.slide({
      id: "red-team",
      group: "ops",
      tag: "MEASURED",
      kicker: ["red-team-security", "every 2 days · max 1 issue", "copilot"],
      title: ["Red-team findings close in a median 12 hours, but ", k.em("three have waited"), " up to 189 days"],
      lede: "Each run hunts the compiler CTF-style and may file one issue. Here is what happened to every issue it filed.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "Red team front matter",
        "file": ".github/workflows/red-team-security.md",
        "lines": [
          "---",
          "on:",
          "  schedule: every 2 days",
          "description: Red team security audit — scans the codebase for exploitable vulnerabilities CTF-style",
          "permissions:",
          "  contents: read",
          "  issues: read",
          "  pull-requests: read",
          "  copilot-requests: write",
          "tools:",
          "  github:",
          "    toolsets: [default]",
          "  cache-memory: true",
          "network:",
          "  allowed: [defaults, rust, dev.azure.com, learn.microsoft.com]",
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  create-issue:",
          "    max: 1"
        ],
        "first": 1,
        "mark": [
          3,
          19,
          20
        ],
        "note": "Every two days, at most one issue.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/red-team-security.md?plain=1#L1-L20"
      })
      ],
      body,
      notes: "What: One row per issue red-team-security filed, a dot on the day it was filed. Bars grow to the day each was closed as completed: the median is 12 hours, and 8 of the 13 closed within a day, so they barely leave their dot. Then the closed bars fade and three red bars run to the snapshot line: three High findings still open after 59, 73 and 189 days.\nWhy: The band asks who watches the factory. The red team keeps its clock and its findings mostly get answered fast; the open three are the real story. Closed as completed is GitHub's state reason; who closed each issue, and whether a fix shipped, is not in the data, so do not claim either.\nWhen: After pr-sous-chef, before guardrails.\nData: measured counts from factory-metrics.md and refresh/red-team.md (GitHub API, issues filed 2026-04-14 to 2026-10-13, snapshot 2026-12-11); mechanism illustrative (bars start at the filing time, not the run that found the issue).",
    });
  },
});
