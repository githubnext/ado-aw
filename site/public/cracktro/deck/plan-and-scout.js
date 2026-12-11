// Of /plan's 14 successful runs, 11 came in its first four days; /scout had none (MEASURED; mechanism illustrative)
// Data: .github/cracktro/refresh/plan-and-scout.md (GitHub API · githubnext/ado-aw · runs of
// issue-plan-maker.lock.yml and scout-command.lock.yml, 2026-04-18→07-31, snapshot 2026-12-11),
// consistent with factory-metrics.md (752 runs each; 14 and 0 success). Weeks start on Monday.
window.CracktroDeck.slide({
  id: "plan-and-scout",
  build: (k) => {
    const { h } = window.CracktroDeck;
    // [week start, skipped, held (action_required), succeeded, other (failure/cancelled/queued)]
    const PLAN = [["04-13",2,0,8,0],["04-20",29,13,3,0],["04-27",30,18,0,0],["05-04",52,38,0,0],["05-11",36,40,0,1],["05-18",23,21,0,0],["05-25",3,2,0,0],["06-01",7,3,0,0],["06-08",21,8,2,1],["06-15",28,13,0,0],["06-22",23,5,0,0],["06-29",23,1,0,0],["07-06",67,14,0,0],["07-13",12,1,0,0],["07-20",87,0,0,0],["07-27",113,1,1,2]];
    const SCOUT = [["04-13",10,0,0,0],["04-20",32,13,0,0],["04-27",30,18,0,0],["05-04",52,38,0,0],["05-11",37,40,0,0],["05-18",23,21,0,0],["05-25",3,2,0,0],["06-01",7,3,0,0],["06-08",24,8,0,0],["06-15",28,13,0,0],["06-22",23,5,0,0],["06-29",23,1,0,0],["07-06",67,14,0,0],["07-13",12,1,0,0],["07-20",87,0,0,0],["07-27",114,1,0,2]];
    const MAX = 117, PX = 130;
    const MONTH = { "04-13": "Apr", "05-04": "May", "06-01": "Jun", "07-06": "Jul" };
    const css = `
      .ps { display: grid; gap: 14px; width: 100%; align-content: start; }
      .ps > header { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; }
      .ps > header b { font: 650 27px/1.2 var(--sans); color: #f0f6fc; }
      .ps > header span { font: 500 16px/1.2 var(--mono); letter-spacing: .04em; color: var(--muted); }
      .ps-key { display: flex; gap: 26px; font: 500 17px/1.2 var(--mono); color: var(--muted); }
      .ps-key i { display: inline-block; width: 14px; height: 14px; margin-right: 8px; border-radius: 3px; vertical-align: -1px; }
      .ps-lane { display: grid; grid-template-columns: 230px repeat(16, minmax(0, 1fr)); column-gap: 10px; align-items: end; }
      .ps-name b { display: block; font: 650 28px/1.1 var(--mono); color: #e6edf3; }
      .ps-name span { display: block; margin-top: 4px; font: 500 16px/1.2 var(--mono); color: var(--muted); }
      .ps-name em { display: block; margin-top: 8px; font: 700 21px/1.2 var(--sans); font-style: normal; color: var(--ac); opacity: 0; transition: opacity .5s; }
      .ps-col { position: relative; display: flex; flex-direction: column-reverse; height: ${PX + 34}px; justify-content: flex-start; }
      .ps-col i { display: block; width: 100%; flex: none; transition: background .5s, box-shadow .5s; }
      .ps-col i.s, .ps-col i.a, .ps-col i.o { background: #6e7681aa; }
      .ps-col i.w { background: #6e7681aa; }
      .ps-col i:last-of-type { border-radius: 4px 4px 0 0; }
      .ps-col u { position: absolute; left: 50%; transform: translateX(-50%); text-decoration: none; font: 700 22px/1 var(--sans); color: var(--ac); opacity: 0; transition: opacity .5s; white-space: nowrap; }
      .ps-ax { display: grid; grid-template-columns: 230px repeat(16, minmax(0, 1fr)); column-gap: 10px; border-top: 2px solid var(--line); padding-top: 6px; font: 500 16px/1.2 var(--mono); color: var(--muted); }
      .ps-ax span:nth-child(2) { color: #b7c0c9; }
      .ps-brk { position: absolute; left: 0; right: calc(-100% - 10px); border-top: 3px solid var(--ac); opacity: 0; transition: opacity .5s; }
      .ps-brk::before, .ps-brk::after { content: ""; position: absolute; top: -3px; height: 12px; border-left: 3px solid var(--ac); }
      .ps-brk::before { left: 0; } .ps-brk::after { right: 0; }
      .ps-brk span { position: absolute; left: 0; top: -32px; white-space: nowrap; font: 650 21px/1.2 var(--sans); color: var(--ac); }
      .ps-ann.ps-s1 { color: var(--warn); }
      .ps-foot { min-height: 86px; display: grid; align-content: start; gap: 6px; }
      .ps-ann { font: 600 27px/1.3 var(--sans); color: var(--ac); }
      .ps-rel { font: 400 22px/1.35 var(--sans); color: #c9d1d9; }
      .ps-rel b { color: #f0f6fc; }
      .ps:has(.ps-s1:not(.cr-reveal-future)) .ps-col i.a { background: var(--warn); }
      .ps:has(.ps-s1:not(.cr-reveal-future)) .ps-key .ka { color: var(--warn); }
      .ps:has(.ps-s2:not(.cr-reveal-future)) .ps-col i.w { background: var(--ac); box-shadow: 0 0 18px -2px var(--ac); }
      .ps:has(.ps-s2:not(.cr-reveal-future)) .ps-col i.a { background: color-mix(in srgb, var(--warn) 45%, transparent); }
      .ps:has(.ps-s2:not(.cr-reveal-future)) :is(.ps-col u, .ps-brk, .ps-name em) { opacity: 1; }
      .ps:has(.ps-s2:not(.cr-reveal-future)) .ps-key .kw { color: var(--ac); }
      .ps:has(.ps-s2:not(.cr-reveal-future)) .ps-col i.o { background: var(--bad); }
      .ct .ps-hide.cr-reveal-item { transform: none; }
      .ct .ps-hide.cr-reveal-item.cr-reveal-future { display: none; }
      .ct .ps-hide.cr-reveal-current { outline: none; }
      .ps-mk { display: none; }
      @media (prefers-reduced-motion: reduce) { .ps-col i, .ps-col u, .ps-brk, .ps-name em { transition: none; } }
      body.light .ps > header b, body.light .ps-name b, body.light .ps-rel b { color: #1f2328; }
      body.light .ps-col i.s, body.light .ps-col i.a, body.light .ps-col i.o, body.light .ps-col i.w { background: #8c959f; }
      body.light .ps-rel { color: #31373d; }
      body.light .ps-ax span:nth-child(2) { color: #424a53; }
    `;
    const seg = (cls, n) => n ? h("i", { class: cls, style: `height:${(n / MAX * PX).toFixed(1)}px` }) : null;
    const col = ([wk, s, a, w, o], i, plan) => {
      const tot = s + a + w + o;
      const kids = [seg("s", s), seg("o", o), seg("a", a), seg("w", w)];
      if (plan && w) kids.push(h("u", { style: `bottom:${(tot / MAX * PX + 8).toFixed(1)}px` }, String(w)));
      if (plan && i === 0) kids.push(h("div", { class: "ps-brk", style: "bottom: 96px" }, h("span", {}, "11 successes · Apr 18–21")));
      return h("div", { class: "ps-col", title: `week of 2026-${wk}: ${tot} runs` }, ...kids.filter(Boolean));
    };
    const lane = (name, wf, rows, em, plan) => h("div", { class: "ps-lane" },
      h("div", { class: "ps-name" }, h("b", {}, name), h("span", {}, wf), h("em", {}, em)),
      ...rows.map((r, i) => col(r, i, plan)));

    const body = h("div", { class: "ps", role: "figure", "aria-label": "Weekly runs of the /plan (issue-plan-maker) and /scout (scout-command) workflows, githubnext/ado-aw, weeks starting 2026-04-13 to 2026-07-27, measured from the GitHub API. Every issue or comment event woke both workflows within a second, so both made 752 runs with identical weekly totals. Each workflow had 178 runs held at action_required and never run. /plan succeeded 14 times: 8 in the week of April 13 and 3 on April 21 (11 in its first four days, April 18 to 21), 2 on June 10 and 1 on July 30. /scout succeeded 0 times. Neither workflow has run since the comment router took over on 2026-07-31." },
      h("style", {}, css),
      h("header", {}, h("b", {}, "Runs per week, by outcome"), h("span", {}, "MEASURED · GitHub API · githubnext/ado-aw · 2026-04-18→07-31")),
      h("div", { class: "ps-key" },
        h("span", {}, h("i", { style: "background:#6e7681aa" }), "skipped: no command in the comment"),
        h("span", { class: "ka" }, h("i", { style: "background:var(--warn)" }), "held for approval, never run"),
        h("span", { class: "kw" }, h("i", { style: "background:var(--ac)" }), "succeeded")),
      lane("/plan", "issue-plan-maker · forward", PLAN, "14 succeeded", true),
      lane("/scout", "scout-command · back", SCOUT, "0 succeeded", false),
      h("div", { class: "ps-ax" }, h("span", {}, "week of"), ...PLAN.map(([wk]) => h("span", {}, MONTH[wk] || ""))),
      h("div", { class: "ps-foot" },
        h("div", { class: "ps-rel ps-base" }, "Every issue and comment woke ", h("b", {}, "both"), ", within the same second: the two lanes have identical weekly totals."),
        k.at(1, h("div", { class: "ps-ann ps-hide ps-s1" }, "178 wake-ups each stopped at action_required: held for an approval, never run.")),
        k.at(2, h("div", { class: "ps-ann ps-hide ps-s2" }, "/plan succeeded 14 times, 11 of them in its first four days. /scout never did.")),
        k.at(3, h("div", { class: "ps-rel ps-hide ps-s3" }, "After launch week: ", h("b", {}, "3 successful runs in 100 days."), " The 2026-07-31 comment router replaced this trigger, and neither has run since."))));

    return k.slide({
      id: "plan-and-scout",
      group: "backlog",
      tag: "MEASURED",
      kicker: ["issue-plan-maker · scout-command","/plan · /scout","copilot"],
      title: ["Of /plan's 14 successful runs, 11 came in its ", k.em("first four days"), "; /scout had none"],
      lede: "One looks forward, one digs back; both answer an issue with at most two comments, on request.",
      ev: [
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "/plan output",
        "file": ".github/workflows/issue-plan-maker.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 2"
        ],
        "first": 20,
        "mark": [
          23,
          24
        ],
        "note": "Two comments at most.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/issue-plan-maker.md?plain=1#L20-L24"
      }),
      window.CracktroDeck.evidence({
        "kind": "yaml",
        "title": "/scout output",
        "file": ".github/workflows/scout-command.md",
        "lines": [
          "safe-outputs:",
          "  threat-detection:",
          "    max-ai-credits: -1",
          "  add-comment:",
          "    max: 2"
        ],
        "first": 18,
        "mark": [
          21,
          22
        ],
        "note": "Two comments at most.",
        "href": "https://github.com/githubnext/ado-aw/blob/21f7578fa4aef759bf5136a0b5584194634e9409/.github/workflows/scout-command.md?plain=1#L18-L22"
      })
      ],
      body,
      notes: "What: Two lanes on one weekly axis, April to July 2026. First the grey columns: every issue or comment woke both workflows within the same second, so the lanes match week for week. Then amber: 178 runs in each lane stopped at action_required, held for an approval and never run. Then the peak: /plan's 14 successful runs light up, 11 of them bracketed in its first four days, April 18 to 21; /scout's lane stays dark. Last: three successful runs in the remaining hundred days, and on 2026-07-31 the comment router replaced the trigger; neither has run since.\nWhy: The previous slide grew structure without being asked; these two only act when asked, and the data shows how seldom that was after launch week. Runs measure requests, not the quality of the plans.\nWhen: Peak of the backlog band, after issue-arborist, before backlog-janitors.\nData: measured counts from factory-metrics.md; mechanism illustrative (the two-comment cap comes from workflow sources). Weekly outcomes are from refresh/plan-and-scout.md; who typed each command is not shown.",
    });
  },
});
