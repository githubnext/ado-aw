// ado-aw cracktro: the compiler and the agentic workflows that maintain it.
// Slides live in deck/<id>.js (loaded before this file, in deck order) and build from the kit below.
// Mechanisms are illustrative (configuration excerpts); each slide's Peak shows measured GitHub API counts
// from .github/cracktro/refresh/factory-metrics.mjs (window 2026-03-06 to 2026-12-11).
(() => {
  const D = window.CracktroDeck;
  const css = `
    .ct { --ac: #d896ff; --ac2: #a371f7; --ok: #3fb950; --bad: #f85149; --warn: #e3b341; --line: #30363d; --muted: #9198a1;
      color: #e6edf3; font: 400 30px/1.4 var(--sans); box-sizing: border-box; display: flex; flex-direction: column;
      gap: 26px; padding: 92px 132px 150px; }
    .ct *, .ct *::before, .ct *::after { box-sizing: border-box; }
    .ct .cr-head { display: grid; gap: 12px; margin: 0; max-width: 1560px; }
    .ct .kicker { color: var(--ac); display: flex; gap: 14px; align-items: center; flex-wrap: wrap; font-size: 22px; }
    .ct .kicker b { font-weight: 600; color: #e6edf3; text-transform: none; letter-spacing: .02em; }
    .ct .kicker i { font-style: normal; padding: 4px 10px; border: 1px solid var(--line); border-radius: 999px; color: var(--muted); letter-spacing: .06em; font-size: 17px; }
    .ct h2 { margin: 0; font: 700 70px/1.06 var(--display, var(--sans)); letter-spacing: -.015em; }
    .ct h2 em { font-style: normal; color: var(--ac); }
    .ct .cr-lede { margin: 0; max-width: 1480px; color: #c9d1d9; font-size: 28px; line-height: 1.35; }
    .ct-tag { position: absolute; top: 40px; right: 56px; font: 600 16px/1 var(--mono); letter-spacing: .18em; color: var(--warn);
      padding: 8px 12px; border: 1px solid color-mix(in srgb, var(--warn) 55%, transparent); border-radius: 6px; background: #0d1117cc; }
    .ct-ev { position: absolute; top: 34px; right: 250px; display: flex; gap: 10px; }
    .ct-body { position: relative; flex: 1; min-height: 0; display: flex; align-items: stretch; }
    .ct .cr-reveal-item.cr-reveal-current { outline: none; }
    .ct .cr-reveal-item.cr-reveal-future { opacity: .14; }
    .ct-card { position: relative; border: 1px solid var(--line); border-radius: 16px; background: #0d1117e6; padding: 20px 24px;
      transition: border-color .4s, box-shadow .4s, opacity .5s, transform .5s; }
    .ct-card.cr-reveal-current { border-color: var(--ac); box-shadow: 0 0 0 1px var(--ac), 0 18px 50px -18px var(--ac); }
    .ct-card h3 { margin: 0 0 6px; font: 650 30px/1.15 var(--sans); color: #f0f6fc; }
    .ct-card p { margin: 0; font-size: 22px; line-height: 1.35; color: #b7c0c9; }
    .ct-lab { display: block; margin-bottom: 8px; font: 500 16px/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ac); }
    .ct-mono { font-family: var(--mono); }

    /* code <-> consequence */
    .ct-split { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 40px; width: 100%; }
    .ct-code { margin: 0; padding: 18px 0; border: 1px solid var(--line); border-radius: 16px; background: #010409f0; font: 400 21px/1.5 var(--mono); overflow: hidden; }
    .ct-code .fn { padding: 0 22px 10px; font-size: 16px; color: var(--muted); border-bottom: 1px solid var(--line); margin-bottom: 8px; }
    .ct-code .ln { display: flex; padding: 0 22px; white-space: pre; color: #c9d1d9; border-left: 4px solid transparent; transition: background .4s, border-color .4s, opacity .5s; }
    .ct-code .ln span:first-child { width: 48px; flex: none; color: #6e7681; }
    .ct-code .ln.cr-reveal-current { background: #a371f722; border-left-color: var(--ac); }
    .ct-code .ln.cr-reveal-item.cr-reveal-future { opacity: .45; transform: none; }
    .ct-outs { display: grid; gap: 16px; align-content: start; }
    .ct-outs .ct-card { padding: 16px 22px; }

    /* transform pipeline */
    .ct-pipe { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 54px; width: 100%; align-items: stretch; position: relative; padding-top: 40px; }
    .ct-pipe .ct-card { display: grid; align-content: start; gap: 6px; }
    .ct-pipe .ct-card:not(:last-child)::after { content: "→"; position: absolute; right: -44px; top: 50%; translate: 0 -50%; font: 700 36px/1 var(--sans); color: var(--ac); }
    .ct-pipe ul { margin: 6px 0 0; padding-left: 22px; font-size: 21px; color: #b7c0c9; line-height: 1.4; }
    .ct-track { position: absolute; left: 0; right: 0; top: 8px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, transparent, #a371f744, transparent); }
    .ct-track i { position: absolute; top: -9px; width: 22px; height: 22px; border-radius: 50%; background: var(--ac); box-shadow: 0 0 18px 4px var(--ac); animation: ct-run 5s linear infinite; }
    .ct-track i:nth-child(2) { animation-delay: -2.5s; }
    @keyframes ct-run { from { left: 0%; } to { left: 100%; } }

    /* hub fan-out */
    .ct-hub { display: grid; grid-template-columns: 420px 120px 1fr; width: 100%; align-items: center; }
    .ct-hub .core { border-color: var(--ac); }
    .ct-bus { align-self: stretch; position: relative; }
    .ct-bus::before { content: ""; position: absolute; left: 0; right: 50%; top: 50%; height: 3px; background: var(--ac); }
    .ct-bus::after { content: ""; position: absolute; left: 50%; top: 9%; bottom: 9%; width: 3px; background: var(--ac); opacity: .7; }
    .ct-spokes { display: grid; gap: 12px; }
    .ct-spokes .ct-card { padding: 12px 20px; display: grid; grid-template-columns: 330px 1fr; gap: 18px; align-items: center; }
    .ct-spokes .ct-card::before { content: ""; position: absolute; left: -62px; top: 50%; width: 62px; height: 3px; background: var(--ac); opacity: .7; }
    .ct-spokes h3 { font-size: 24px; margin: 0; font-family: var(--mono); }
    .ct-spokes p { font-size: 20px; }

    /* swimlanes */
    .ct-lanes { display: grid; width: 100%; gap: 10px; align-content: center; }
    .ct-lane { display: grid; grid-template-columns: 230px repeat(var(--cols), 1fr); gap: 14px; align-items: center; min-height: 120px;
      padding: 8px 0; border-top: 1px dashed var(--line); }
    .ct-lane > b { font: 600 20px/1.2 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ac); }
    .ct-lane .ct-card { padding: 12px 18px; }
    .ct-lane .ct-card h3 { font-size: 23px; }
    .ct-lane .ct-card p { font-size: 18px; }

    /* boundary map */
    .ct-bnd { display: grid; grid-template-columns: repeat(var(--zones), 1fr); width: 100%; gap: 0; position: relative; }
    .ct-zone { padding: 18px 26px 120px; border: 1px solid var(--line); background: #0d1117c0; display: grid; gap: 12px; align-content: start; }
    .ct-zone:first-child { border-radius: 16px 0 0 16px; } .ct-zone:last-child { border-radius: 0 16px 16px 0; }
    .ct-zone + .ct-zone { border-left: 4px dashed var(--ac); }
    .ct-zone h3 { margin: 0; font: 650 30px/1.1 var(--sans); }
    .ct-zone .sub { font: 500 16px/1.2 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
    .ct-zone ul { margin: 0; padding-left: 22px; font-size: 21px; color: #c9d1d9; line-height: 1.45; }
    .ct-pk { position: absolute; bottom: 24px; height: 64px; left: 0; right: 0; }
    .ct-pk span { position: absolute; top: 0; padding: 10px 16px; border-radius: 999px; font: 600 18px/1 var(--mono); white-space: nowrap;
      border: 2px solid var(--ok); color: #e6edf3; background: #0d1117; animation: ct-hop 6s ease-in-out infinite; }
    .ct-pk span.bad { border-color: var(--bad); animation-name: ct-block; }
    .ct-pk span.lane2 { top: 36px; animation-delay: -3s; }
    @keyframes ct-hop { 0% { left: 2%; opacity: 0; } 10% { opacity: 1; } 85% { opacity: 1; } 100% { left: 78%; opacity: 0; } }
    @keyframes ct-block { 0% { left: 2%; opacity: 0; } 10% { opacity: 1; } 45%, 70% { left: calc(var(--wall) - 15%); opacity: 1; } 100% { left: calc(var(--wall) - 15%); opacity: 0; } }

    /* console */
    .ct-con { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 36px; width: 100%; align-items: start; }
    .ct-term { border: 1px solid var(--line); border-radius: 16px; background: #010409f5; overflow: hidden; font: 400 21px/1.5 var(--mono); }
    .ct-term .bar { display: flex; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 16px; align-items: center; }
    .ct-term .bar i { width: 12px; height: 12px; border-radius: 50%; background: #30363d; }
    .ct-term .tl { padding: 2px 20px; white-space: pre-wrap; color: #c9d1d9; }
    .ct-term .tl.p { color: #f0f6fc; } .ct-term .tl.p::before { content: "$ "; color: var(--ac); }
    .ct-term .tl.ok { color: var(--ok); } .ct-term .tl.bad { color: var(--bad); } .ct-term .tl.dim { color: #6e7681; }
    .ct-term .tl.cr-reveal-item { transform: none; }
    .ct-term .tl.cr-reveal-future { opacity: 0; }
    .ct-term .body { padding: 12px 0; }
    .ct-side { display: grid; gap: 16px; align-content: start; }

    /* timeline */
    .ct-tl { position: relative; display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 22px; width: 100%; padding-top: 70px; align-items: start; }
    .ct-tl::before { content: ""; position: absolute; left: 0; right: 0; top: 30px; height: 3px; background: linear-gradient(90deg, var(--ac2), var(--ac)); opacity: .6; }
    .ct-tl .ct-card::before { content: ""; position: absolute; left: 24px; top: -48px; width: 22px; height: 22px; border-radius: 50%; background: #0d1117; border: 4px solid var(--ac); }
    .ct-tl .ct-card.cr-reveal-current::before { background: var(--ac); box-shadow: 0 0 18px var(--ac); }
    .ct-crew { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .ct-crew span { font: 500 15px/1 var(--mono); padding: 6px 8px; border-radius: 6px; background: #a371f722; color: #e5c7ff; }

    /* race / strike-out */
    .ct-race { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; width: 100%; }
    .ct-col { display: grid; gap: 12px; align-content: start; }
    .ct-col > header { display: grid; gap: 4px; padding-bottom: 10px; border-bottom: 3px solid var(--ac); }
    .ct-col > header b { font: 650 34px/1.1 var(--mono); color: #f0f6fc; }
    .ct-col > header span { font-size: 21px; color: var(--muted); }
    .ct-col:last-child > header { border-color: var(--ac2); }
    .ct-row { display: flex; gap: 14px; align-items: baseline; padding: 12px 18px; border-radius: 12px; border: 1px solid var(--line); background: #0d1117d9; font-size: 23px; color: #d0d7de; transition: opacity .5s, border-color .4s; }
    .ct-row::before { content: "✓"; color: var(--ok); font-weight: 700; }
    .ct-row.x::before { content: "✕"; color: var(--bad); }
    .ct-row.x.cr-reveal-previous, .ct-row.x.cr-reveal-current { text-decoration: line-through; text-decoration-color: var(--bad); color: var(--muted); }
    .ct-row.cr-reveal-current { border-color: var(--ac); }

    /* dense grid */
    .ct-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; width: 100%; align-content: start; }
    .ct-cell { --c: #8b949e; position: relative; padding: 14px 14px 12px; min-height: 96px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--c) 50%, #30363d);
      background: linear-gradient(160deg, color-mix(in srgb, var(--c) 20%, #0d1117), #0d1117 80%); display: grid; align-content: space-between; gap: 6px; }
    .ct-cell b { font: 600 18px/1.2 var(--mono); color: #f0f6fc; overflow-wrap: anywhere; }
    .ct-cell span { font: 500 14px/1.1 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--c); }
    .ct-cell.cr-reveal-item { transform: none; }
    .ct-legend { display: flex; gap: 22px; flex-wrap: wrap; margin-top: 12px; font: 500 18px/1 var(--mono); color: var(--muted); }
    .ct-legend span::before { content: ""; display: inline-block; width: 14px; height: 14px; margin-right: 8px; border-radius: 4px; background: var(--c); vertical-align: -1px; }

    /* dashboard */
    .ct-dash { display: grid; grid-template-columns: repeat(var(--cols, 4), 1fr); gap: 14px; width: 100%; align-content: start; }
    .ct-tile { display: grid; grid-template-columns: 64px 1fr; gap: 14px; align-items: center; padding: 14px 16px; }
    .ct-tile .dial { width: 60px; height: 60px; border-radius: 50%; border: 3px solid #30363d; position: relative; }
    .ct-tile .dial::after { content: ""; position: absolute; left: 50%; top: 6px; width: 3px; height: 24px; margin-left: -1.5px; background: var(--ac); border-radius: 2px;
      transform-origin: 50% 24px; animation: ct-spin var(--t, 8s) linear infinite; }
    .ct-tile h3 { font: 600 20px/1.15 var(--mono); margin: 0; }
    .ct-tile p { font: 500 17px/1.2 var(--mono); color: var(--ac); margin-top: 4px; }
    @keyframes ct-spin { to { transform: rotate(360deg); } }

    /* trace across panels */
    .ct-trace { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 26px; width: 100%; align-items: start; }
    .ct-trace .ct-code { font-size: 19px; }
    .ct-trace .ln.hit { background: #e3b34122; border-left-color: var(--warn); }
    .ct-trace .ln.hit.cr-reveal-future { background: transparent; border-left-color: transparent; }

    /* measured peak: the mechanism gives way to a labelled bar chart of real counts */
    .ct-meas { position: absolute; inset: 0; display: grid; grid-template-rows: auto 1fr auto; gap: 16px; padding: 22px 30px 20px;
      border: 1px solid var(--line); border-radius: 18px; background: #010409f2; }
    .ct-meas.cr-reveal-item, .ct-meas .cr-reveal-item { transform: none; }
    .ct-meas.cr-reveal-future { visibility: hidden; }
    .ct-meas.cr-reveal-current { outline: none; }
    .ct-body:has(> .ct-meas:not(.cr-reveal-future)) > :not(.ct-meas) { visibility: hidden; }
    .ct-meas > header { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; }
    .ct-meas > header b { font: 650 30px/1.2 var(--sans); color: #f0f6fc; }
    .ct-meas > header span { font: 500 17px/1.2 var(--mono); color: var(--muted); letter-spacing: .04em; }
    .ct-bars { display: grid; gap: 10px; align-content: center; }
    .ct-bar { display: grid; grid-template-columns: var(--lw, 380px) 1fr 230px; gap: 18px; align-items: center; font: 500 22px/1.2 var(--mono); color: #b7c0c9; }
    .ct-bar .tr { position: relative; height: 30px; border-radius: 6px; background: #30363d55; }
    .ct-bar .tr i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; background: #6e768199; }
    .ct-bar .tr i.of { background: #6e768155; }
    .ct-bar .tr i.v { background: #8b949e; transition: background .4s; }
    .ct-bar .val { text-align: right; color: #d0d7de; font-variant-numeric: tabular-nums; }
    .ct-meas:has(.ct-ann:not(.cr-reveal-future)) .ct-bar.pk .tr i.v { background: var(--ac); box-shadow: 0 0 22px -4px var(--ac); }
    .ct-meas:has(.ct-ann:not(.cr-reveal-future)) .ct-bar.pk { color: #f0f6fc; }
    .ct-meas:has(.ct-ann:not(.cr-reveal-future)) .ct-bar.pk .val { color: var(--ac); font-weight: 700; }
    .ct-meas > footer { display: grid; gap: 8px; }
    .ct-ann { font: 600 28px/1.3 var(--sans); color: var(--ac); }
    .ct-rel { font: 400 23px/1.35 var(--sans); color: #c9d1d9; }
    .ct-ann.cr-reveal-future, .ct-rel.cr-reveal-future { visibility: hidden; }
    .ct-ann.cr-reveal-current, .ct-rel.cr-reveal-current { outline: none; }
    .ct-stats { display: flex; gap: 22px; flex-wrap: wrap; }
    .ct-stats div { display: grid; gap: 4px; padding: 16px 22px; border-radius: 14px; border: 1px solid var(--line); background: #0d1117e6; }
    .ct-stats b { font: 750 56px/1 var(--sans); color: #f0f6fc; font-variant-numeric: tabular-nums; }
    .ct-stats span { font: 500 20px/1.2 var(--mono); color: var(--muted); }
    .ct-stats div.cr-reveal-current { border-color: var(--ac); } .ct-stats div.cr-reveal-current b { color: var(--ac); }

    .bh-meas{position:absolute;right:140px;top:182px;width:660px;display:flex;flex-direction:column;gap:22px}
  .bh-st{display:flex;flex-direction:column;gap:6px;transition:opacity .4s,transform .4s}
  .bh-st.cr-reveal-future{opacity:0;transform:translateY(16px)}
  .bh-st b{font:800 84px/1.12 "Mona Sans",sans-serif;color:var(--bh);letter-spacing:-.02em}
  .slide.bh .bh-head h2{font-size:118px}
  .slide.bh .bh-sub{margin-top:24px}
  .bh-st span{font:500 30px/1.2 "Mona Sans",sans-serif;color:#c9d1d9}
  .bh-src{font:500 18px/1 "Monaspace Neon",monospace;letter-spacing:.06em;color:#9198a1}
  .bh-src.cr-reveal-future{opacity:0}
    body.light .bh-st span{color:#424a53}
    body.light .bh-src{color:#59636e}
  /* graph explorer */
    .ct-gx { display: grid; grid-template-columns: 1fr 460px; gap: 30px; width: 100%; }
    .ct-gx .ct-stage { position: relative; }
    .ct-gx svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .ct-gx svg line { stroke: var(--ac); stroke-width: 3; opacity: .6; transition: opacity .4s; }
    .ct-gx svg line.cr-reveal-future { opacity: 0; }
    .ct-node { position: absolute; translate: -50% -50%; padding: 12px 16px; min-width: 200px; text-align: center; border-radius: 14px; border: 2px solid var(--line);
      background: #0d1117; font: 600 19px/1.2 var(--mono); color: #e6edf3; cursor: pointer; }
    .ct-node.parent { border-color: var(--ac); }
    .ct-node.sel { box-shadow: 0 0 0 3px var(--ac); }
    .ct-node:focus-visible { outline: 3px solid var(--ac); outline-offset: 3px; }

    /* explorer */
    .ct-ex { display: grid; grid-template-columns: 520px 1fr; gap: 30px; width: 100%; }
    .ct-ex .list { display: grid; gap: 10px; align-content: start; }
    .ct-ex button { all: unset; cursor: pointer; padding: 14px 18px; border-radius: 12px; border: 1px solid var(--line); background: #0d1117d9; font: 600 22px/1.2 var(--sans); color: #d0d7de; }
    .ct-ex button.sel { border-color: var(--ac); color: #f0f6fc; box-shadow: 0 0 0 1px var(--ac); }
    .ct-ex button:focus-visible { outline: 3px solid var(--ac); outline-offset: 2px; }
    .ct-ex .detail h3 { font-size: 40px; }
    .ct-ex .detail p { font-size: 26px; line-height: 1.45; }

    /* physical metaphor */
    .ct-cv { display: grid; grid-template-columns: 1fr 520px; gap: 34px; width: 100%; }
    .ct-cv canvas { width: 100%; height: 100%; border-radius: 16px; border: 1px solid var(--line); background: #010409c0; }

    /* title / finale */
    .ct-hero { justify-content: center; gap: 30px; }
    .ct-hero h1 { margin: 0; font: 800 176px/1.12 var(--display, var(--sans)); letter-spacing: -.03em; }
    .ct-hero .l-grad { padding-right: .12em; font-style: normal; background: linear-gradient(100deg, #e5c7ff, #d896ff 45%, #a371f7); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .ct-hero p { margin: 0; max-width: 1400px; font-size: 38px; color: #c9d1d9; }
    .ct-cmds { display: flex; gap: 18px; flex-wrap: wrap; }
    .ct-cmds code { font: 500 30px/1 var(--mono); padding: 18px 24px; border-radius: 12px; border: 1px solid var(--ac); background: #0d1117e6; color: #f0f6fc; }
        .ct-foot { font: 500 28px/1 var(--mono); color: #8b949e; }
    .ct-cmds code.cr-reveal-current { box-shadow: 0 0 30px -6px var(--ac); }
    @media (prefers-reduced-motion: reduce) {
      .ct-track i, .ct-pk span, .ct-tile .dial::after { animation: none; }
    }
    body.light .ct { color: #1f2328; --line: #d0d7de; --muted: #59636e; --ac: #6b46c1; --ac2: #8250df; }
    body.light .ct .cr-lede, body.light .ct-card p, body.light .ct-zone ul, body.light .ct-row { color: #31373d; }
    body.light :is(.ct-card, .ct-zone, .ct-row, .ct-node, .ct-ex button, .ct-cmds code, .ct-cell) { background: #ffffffe6; color: #1f2328; }
    body.light :is(.ct-card h3, .ct-zone h3, .ct-cell b, .ct-col > header b, .ct-cmds code) { color: #1f2328; }
    body.light :is(.ct-code, .ct-term, .ct-meas) { background: #f6f8fa; }
    body.light :is(.ct-meas > header b, .ct-stats b) { color: #1f2328; }
    body.light :is(.ct-code .ln, .ct-term .tl) { color: #1f2328; }
  `;

  const kit = ({ h, s, reveal, head }) => {
    const em = t => h("em", {}, t);
    const at = (n, el) => (n == null ? el : (el.setAttribute("data-step", String(n)), el));
    const steps = (el, n, o) => reveal(el, n, o);
    const card = (o, step) => at(step, h("div", { class: `ct-card ${o.cls || ""}` },
      o.tag ? h("span", { class: "ct-lab" }, o.tag) : null, o.title ? h("h3", {}, o.title) : null,
      o.text ? h("p", {}, o.text) : null, o.list ? h("ul", {}, ...o.list.map(x => h("li", {}, x))) : null));

    const split = ({ file, first, lines, outs }) => h("div", { class: "ct-split" },
      h("pre", { class: "ct-code", "aria-label": `Excerpt of ${file}` }, h("div", { class: "fn" }, file),
        ...lines.map((l, i) => at(l.step, h("div", { class: "ln" }, h("span", {}, String(first + i)), h("span", {}, l.t || " "))))),
      h("div", { class: "ct-outs" }, ...outs.map(o => card(o, o.step))));

    const pipeline = ({ stages }) => h("div", { class: "ct-pipe" },
      h("div", { class: "ct-track", "aria-hidden": "true" }, h("i"), h("i")),
      ...stages.map((o, i) => card(o, i + 1)));

    const hub = ({ core, spokes }) => h("div", { class: "ct-hub" },
      card({ ...core, cls: "core" }, 1), h("div", { class: "ct-bus", "aria-hidden": "true" }),
      h("div", { class: "ct-spokes" }, ...spokes.map((o, i) => at(i + 2, h("div", { class: "ct-card" }, h("h3", {}, o.title), h("p", {}, o.text))))));

    const lanes = ({ lanes, cols, items }) => h("div", { class: "ct-lanes", style: `--cols: ${cols}` },
      ...lanes.map((name, li) => h("div", { class: "ct-lane" }, h("b", {}, name),
        ...Array.from({ length: cols }, (_, c) => {
          const k = items.findIndex(it => it.lane === li && it.col === c);
          return k < 0 ? h("span") : card(items[k], k + 1);
        }))));

    const boundary = ({ zones, packets, wall = 50 }) => h("div", { class: "ct-bnd", style: `--zones: ${zones.length}; --wall: ${wall}%` },
      ...zones.map((z, i) => at(i + 1, h("div", { class: "ct-zone" }, h("span", { class: "sub" }, z.sub), h("h3", {}, z.title), h("ul", {}, ...z.list.map(x => h("li", {}, x)))))),
      at(zones.length + 1, h("div", { class: "ct-pk", "aria-hidden": "true" }, ...packets.map((p, i) => h("span", { class: `${p.bad ? "bad" : ""} ${i % 2 ? "lane2" : ""}` }, p.label)))));

    const term = ({ title, lines, side }) => {
      let k = 0;
      return h("div", { class: "ct-con" },
        h("div", { class: "ct-term", role: "log" }, h("div", { class: "bar" }, h("i"), h("i"), h("i"), h("span", {}, title)),
          h("div", { class: "body" }, ...lines.map(l => at(l.s, h("div", { class: `tl ${l.c || ""}` }, l.t))))),
        h("div", { class: "ct-side" }, ...side.map(o => card(o, o.step ?? ++k))));
    };

    const timeline = ({ events }) => h("div", { class: "ct-tl", style: `--n: ${events.length}` },
      ...events.map((e, i) => {
        const c = card(e, i + 1);
        if (e.crew) c.append(h("div", { class: "ct-crew" }, ...e.crew.map(x => h("span", {}, x))));
        return c;
      }));

    const race = ({ left, right }) => {
      const col = (side, start) => h("div", { class: "ct-col" }, h("header", {}, h("b", {}, side.title), h("span", {}, side.sub)),
        ...side.rows.map((r, i) => at(start + i * 2, h("div", { class: `ct-row ${r.x ? "x" : ""}` }, r.t))));
      return h("div", { class: "ct-race" }, col(left, 1), col(right, 2));
    };

    const grid = ({ cells, clusters }) => {
      const order = Object.keys(clusters);
      return h("div", { style: "width: 100%" },
        h("div", { class: "ct-grid" }, ...cells.map(([name, c]) => at(order.indexOf(c) + 1,
          h("div", { class: "ct-cell", style: `--c: ${clusters[c][1]}` }, h("b", {}, name), h("span", {}, clusters[c][0]))))),
        h("div", { class: "ct-legend" }, ...order.map(c => h("span", { style: `--c: ${clusters[c][1]}` }, clusters[c][0]))));
    };

    const dash = ({ tiles, cols = 4, groups }) => h("div", { class: "ct-dash", style: `--cols: ${cols}` },
      ...tiles.map(t => at(groups.indexOf(t.g) + 1, h("div", { class: "ct-card ct-tile" },
        h("i", { class: "dial", style: `--t: ${t.spin}s`, "aria-hidden": "true" }),
        h("div", {}, h("h3", {}, t.name), h("p", {}, t.every))))));

    const trace = ({ panels }) => h("div", { class: "ct-trace", style: `--n: ${panels.length}` },
      ...panels.map((p, i) => h("pre", { class: "ct-code" }, h("div", { class: "fn" }, p.file),
        ...p.lines.map((t, j) => at(p.hit === j ? i + 1 : null, h("div", { class: `ln ${p.hit === j ? "hit" : ""}` }, h("span", {}, ""), h("span", {}, t)))))));

    // Story-driven graph explorer: steps grow the tree; afterwards each node is a button that shows its role.
    const graphx = ({ nodes, edges, w = 980, hgt = 560, intro }) => {
      const detail = h("div", { class: "ct-card" }, h("span", { class: "ct-lab" }, "Selected"), h("h3", {}, intro[0]), h("p", {}, intro[1]));
      const show = (n, btn) => {
        stage.querySelectorAll(".ct-node").forEach(b => b.classList.toggle("sel", b === btn));
        detail.replaceChildren(h("span", { class: "ct-lab" }, n.kind), h("h3", {}, n.label), h("p", {}, n.text));
      };
      const svg = s("svg", { viewBox: `0 0 ${w} ${hgt}`, "aria-hidden": "true" },
        ...edges.map(([a, b]) => { const A = nodes[a], B = nodes[b]; return at(B.step, s("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y })); }));
      const stage = h("div", { class: "ct-stage", style: `width: ${w}px; height: ${hgt}px` }, svg,
        ...Object.values(nodes).map(n => {
          const b = at(n.step, h("button", { class: `ct-node ${n.parent ? "parent" : ""}`, style: `left: ${n.x}px; top: ${n.y}px`, type: "button" }, n.label));
          b.addEventListener("click", e => { e.stopPropagation(); show(n, b); });
          return b;
        }));
      return h("div", { class: "ct-gx" }, stage, detail);
    };

    const explorer = ({ items }) => {
      const detail = h("div", { class: "ct-card detail", "aria-live": "polite" });
      const btns = items.map((it, i) => {
        const b = h("button", { type: "button" }, it.title);
        b.addEventListener("click", e => { e.stopPropagation(); pick(i); });
        return b;
      });
      const pick = i => {
        btns.forEach((b, j) => b.classList.toggle("sel", i === j));
        detail.replaceChildren(h("span", { class: "ct-lab" }, items[i].tag), h("h3", {}, items[i].title), h("p", {}, items[i].text));
      };
      pick(0);
      const el = h("div", { class: "ct-ex" }, h("div", { class: "list" }, ...btns), detail);
      el.pick = pick;
      return el;
    };


    // Measured Peak: rows of real counts (value, optionally of a total); `pk` marks the Peak row, lit with the annotation.
    const measure = ({ title, source, rows, peak, release, lw }, start) => {
      const max = Math.max(...rows.map(r => r.of ?? r.value));
      const pct = v => `${(100 * v / max).toFixed(2)}%`;
      return at(start, h("div", { class: "ct-meas", role: "figure", "aria-label": `${title}. Measured: ${source}` },
        h("header", {}, h("b", {}, title), h("span", {}, source)),
        h("div", { class: "ct-bars", ...(lw ? { style: `--lw: ${lw}px` } : {}) }, ...rows.map(r => h("div", { class: `ct-bar ${r.pk ? "pk" : ""}` },
          h("span", {}, r.label),
          h("span", { class: "tr" }, r.of != null ? h("i", { class: "of", style: `width: ${pct(r.of)}` }) : null, h("i", { class: "v", style: `width: ${pct(r.value)}` })),
          h("span", { class: "val" }, r.text ?? r.value.toLocaleString("en-US"))))),
        h("footer", {}, at(start + 1, h("div", { class: "ct-ann" }, peak)), release ? at(start + 2, h("div", { class: "ct-rel" }, release)) : null)));
    };

    // Title and finale: a big gradient word, a lede, measured stats and the commands as stepped chips.
    const hero = ({ kicker, h1, lede, stats = [], cmds = [], foot }) => [
      h("div", { class: "kicker" }, kicker),
      h("h1", {}, ...h1.map(x => typeof x === "string" ? x : (x.classList.add("l-grad"), x))),
      h("p", {}, lede),
      stats.length ? h("div", { class: "ct-stats" }, ...stats.map((x, i) => at(i + 1, h("div", {}, h("b", {}, x[0]), h("span", {}, x[1]))))) : null,
      cmds.length ? h("div", { class: "ct-cmds" }, ...cmds.map((c, i) => at(stats.length + i + 1, h("code", {}, c)))) : null,
      foot ? h("p", { class: "ct-foot" }, foot) : null,
    ];
    const heroSlide = ({ id, group, notes, body, tag = "ILLUSTRATIVE" }) => {
      const el = h("section", { class: "slide ct ct-hero" }, h("span", { class: "ct-tag" }, tag), ...body);
      const n = el.querySelectorAll("[data-step]").length;
      const st = steps(el, n);
      return { id, group, notes, el, enter: st.enter, steps: st.steps, onNext: st.onNext, onPrev: st.onPrev };
    };

    // Physical metaphor: a knotted line that straightens one pull per step.
    const tangle = ({ steps: list }) => {
      const cv = h("canvas", { width: 1100, height: 600, "aria-label": "A knotted line straightens as each step is revealed" });
      const n = list.length;
      let shown = 0, raf = 0;
      const draw = k => {
        const g = cv.getContext("2d");
        if (!g) return;
        const W = cv.width, H = cv.height, amp = 1 - k / n;
        g.clearRect(0, 0, W, H);
        g.lineWidth = 10; g.lineCap = "round"; g.lineJoin = "round";
        const grad = g.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, "#d896ff"); grad.addColorStop(1, "#3fb950");
        g.strokeStyle = grad;
        g.beginPath();
        for (let x = 60; x <= W - 60; x += 4) {
          const u = (x - 60) / (W - 120);
          const loop = Math.sin(u * Math.PI * 9) * 150 * amp * Math.sin(u * Math.PI);
          const dx = Math.cos(u * Math.PI * 9) * 70 * amp * Math.sin(u * Math.PI);
          const y = H / 2 + loop;
          x === 60 ? g.moveTo(x + dx, y) : g.lineTo(x + dx, y);
        }
        g.stroke();
        g.fillStyle = "#8b949e"; g.font = `600 26px ${window.CracktroDeck.font("mono")}`;
        g.fillText(k >= n ? "complexity ↓  behaviour =" : `pull ${k} / ${n}`, 60, H - 30);
      };
      const go = target => {
        cancelAnimationFrame(raf);
        if (window.CracktroDeck.reducedMotion()) { shown = target; draw(shown); return; }
        const from = shown, t0 = performance.now();
        const frame = t => {
          const p = Math.min(1, (t - t0) / 600);
          shown = from + (target - from) * (1 - (1 - p) ** 3);
          draw(shown);
          if (p < 1) raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      };
      const el = h("div", { class: "ct-cv" }, cv,
        h("div", { class: "ct-side" }, ...list.map(([tag, text], i) => card({ tag, text }, i + 1))));
      el.ctStep = k => go(k);
      draw(0);
      return el;
    };

    // One slide: kicker (workflow · trigger · engine), heading, lede, ILLUSTRATIVE tag, evidence buttons, body.
    const slide = ({ id, group, kicker, title, lede, ev = [], body, notes, cls = "", onStep, tick, enter, measured, tag }) => {
      const kick = Array.isArray(kicker) ? [h("b", {}, kicker[0]), ...kicker.slice(1).flatMap(x => [" ", h("i", {}, x)])] : kicker;
      const wrap = h("div", { class: "ct-body" }, body);
      if (measured) {
        const k = Math.max(0, ...[...wrap.querySelectorAll("[data-step]")].map(x => Number(x.dataset.step)));
        wrap.append(measure(measured, k + 1));
      }
      const el = h("section", { class: `slide ct ${cls}` },
        h("span", { class: "ct-tag" }, tag || (measured ? "MEASURED" : "ILLUSTRATIVE")),
        ev.length ? h("div", { class: "ct-ev" }, ...ev) : null,
        head(kick, title, lede), wrap);
      const n = Math.max(0, ...[...el.querySelectorAll("[data-step]")].map(x => Number(x.dataset.step)));
      const onS = onStep || body?.ctStep;
      const st = steps(el, n, onS ? { onStep: onS } : undefined);
      return {
        id, group, notes, el,
        enter: dir => { st.enter(dir); enter?.(dir); },
        steps: st.steps, onNext: st.onNext, onPrev: st.onPrev,
        ...(tick && { tick }),
      };
    };
    return { em, at, steps, card, measure, hero, heroSlide, tangle, split, pipeline, hub, lanes, boundary, term, timeline, race, grid, dash, trace, graphx, explorer, slide };
  };

  // ---------- sound (M to unmute) ----------
  const arp = (note, vol = 0.05) => [{ voice: "bell", note, every: 0.09, vol }];
  const pad = (note, vol = 0.028) => ({ voice: "pad", note, dur: 2.4, vol });
  const sound = D.synth({
    muted: true,
    music: {
      intro: [...arp([62, 66, 69, 74]), pad([50, 57, 66])],
      product: [...arp([62, 69, 74, 78], 0.04), pad([50, 57, 62])],
      factory: [...arp([60, 64, 67, 71], 0.04), pad([48, 55, 64])],
      review: arp([57, 60, 64, 69]),
      backlog: arp([59, 62, 66, 71]),
      improvers: arp([64, 67, 71, 76], 0.04),
      upstream: arp([55, 59, 62, 67]),
      ops: arp([57, 61, 64, 69]),
      finale: [...arp([62, 66, 69, 78], 0.06), pad([50, 57, 66, 74], 0.035)],
    },
    sounds: { chime: [{ voice: "bell", note: 86, vol: 0.08 }] },
  });

  // ---------- band themes: ado-aw purple on GitHub dark, a hue shift per band ----------
  const R = Math.PI / 180;
  const purple = { base: [13, 10, 22], pal: ["#2a1450", "#1f103d", "#24124a", "#1a0d33"], grid: [216, 150, 255, 0.03, 0.075], accent: ["#d896ff", "#a371f7", "#e5c7ff", "#6639ba"] };
  const THEME = {
    intro: { ...purple, ang: 15 * R, cell: 40, music: "intro", prog: [0] },
    product: { ...purple, ang: 0, cell: 36, music: "product", prog: [0, 2, 4, 7] },
    factory: { base: [9, 12, 24], pal: ["#1b1f5c", "#141846", "#191c52", "#10133a"], grid: [160, 170, 255, 0.03, 0.075], ang: 30 * R, cell: 32, accent: ["#b4a7ff", "#8c7cf7", "#dcd6ff", "#4b3fb3"], music: "factory", prog: [0, 3, 5] },
    review: { base: [20, 9, 22], pal: ["#45124a", "#36103d", "#3d1144", "#2b0c31"], grid: [255, 150, 240, 0.03, 0.075], ang: -15 * R, cell: 40, accent: ["#f49cf0", "#d062d8", "#fbd3f7", "#7c2a85"], music: "review", prog: [0, 5] },
    backlog: { base: [10, 14, 24], pal: ["#13305c", "#0f2649", "#132b52", "#0c1f3e"], grid: [140, 190, 255, 0.03, 0.075], ang: 0, cell: 28, accent: ["#9ecbff", "#58a6ff", "#cae8ff", "#1f5fb8"], music: "backlog", prog: [0, 2, 5, 7] },
    improvers: { base: [9, 16, 14], pal: ["#0f3a2c", "#0c2e23", "#103528", "#09261c"], grid: [120, 240, 190, 0.03, 0.07], ang: 20 * R, cell: 36, accent: ["#7ee2b8", "#3fb950", "#c5f5de", "#1a7f4b"], music: "improvers", prog: [0, 4, 7] },
    upstream: { base: [20, 14, 8], pal: ["#3d2a10", "#33230d", "#2e1f0b", "#40300f"], grid: [240, 190, 110, 0.03, 0.07], ang: -30 * R, cell: 44, accent: ["#f2c46d", "#e3b341", "#fbe6b8", "#8a5a00"], music: "upstream", prog: [0, 3] },
    ops: { base: [22, 10, 12], pal: ["#4a1420", "#3a1019", "#42121c", "#2e0c14"], grid: [255, 140, 150, 0.03, 0.07], ang: 10 * R, cell: 32, accent: ["#ff9bab", "#f85149", "#ffd1d8", "#8e1b2b"], music: "ops", prog: [0, 2, 3] },
    finale: { ...purple, ang: -15 * R, cell: 40, music: "finale", prog: [0] },
  };

  const BANDS = {
    product: ["One file, three guarded jobs", "45 markdown lines compile to a 1,785-line pipeline whose model never holds a write token", "band-product"],
    factory: ["Agents opened 1,145 PRs", "26 workflows ran 8,123 times; which of them actually ship?", "band-factory"],
    review: ["Reviewers ran 943 times", "Five reviewers read pull requests; which one carries the load?", "band-review"],
    backlog: ["Gardeners ran 800 times", "Agents file most of the issues the gardeners tend; does the backlog stay small?", "band-backlog"],
    improvers: ["Improvers merged 272 PRs", "Small scheduled fixes: which improvers land and which get declined?", "band-improvers"],
    upstream: ["Keepers opened 760 PRs", "Version bumps and docs sync: what does keeping up cost reviewers?", "band-upstream"],
    ops: ["Red team filed 16 issues", "Who watches the factory itself?", "band-ops"],
    repo: ["Agents: 76% of commits", "What code do the agents tend, and who writes it?", "band-repo"],
  };

  // Band headers: three measured stats replace the section map and reveal one per step (factory-metrics.md).
  const GH_SRC = "GitHub API · 2026-03-06→12-11";
  const HDR = {
    product: { src: "ado-aw v0.54.0 compile · 2026-12-11", stats: [["45 → 1,785", "markdown lines → pipeline lines"], ["98 ms", "to compile it"], ["0", "write-token refs in model jobs"]] },
    factory: { src: GH_SRC, stats: [["8,123", "workflow runs"], ["1,145", "PRs opened by agents (62%)"], ["563", "of them merged"]] },
    review: { src: GH_SRC, stats: [["943", "reviewer runs on PRs"], ["360", "by review-rust alone"], ["68", "router dispatches since Jul 31"]] },
    backlog: { src: GH_SRC, stats: [["424", "of 582 issues filed by agents"], ["588", "triage runs"], ["241", "agent issues closed not planned"]] },
    improvers: { src: GH_SRC, stats: [["370", "improver PRs opened"], ["272", "merged (74%)"], ["22 / 22", "bash-lint PRs merged"]] },
    upstream: { src: GH_SRC, stats: [["760", "keeper PRs opened"], ["284", "merged (37%)"], ["334", "AWF bumps, 71 merged"]] },
    ops: { src: GH_SRC, stats: [["124", "red-team runs"], ["16", "issues filed, 13 completed"], ["1", "sous-chef run, then disabled"]] },
    repo: { src: "git @ 21f7578 · 2026-03-06→12-11", stats: [["244,255", "lines of Rust + TypeScript (80% Rust)"], ["5,028", "tests, 69% inline"], ["893 / 1,177", "commits on main by agents and bots"]] },
  };
  const headerStats = deck => {
    for (const s of deck.slides) {
      const cfg = s.header && HDR[s.group];
      if (!cfg) continue;
      const panel = D.h(
        "div",
        { class: "bh-meas" },
        cfg.stats.map(([big, label], i) => D.h("div", { class: "bh-st", "data-step": i + 1 }, D.h("b", {}, big), D.h("span", {}, label))),
        D.h("div", { class: "bh-src", "data-step": 1 }, `MEASURED · ${cfg.src}`)
      );
      s.el.querySelector(".bh-map")?.replaceWith(panel);
      const r = D.reveal(panel, cfg.stats.length);
      s.enter = r.enter;
      s.onNext = r.onNext;
      s.onPrev = r.onPrev;
      s.steps = r.steps;
    }
  };

  const TOURS = {
    product: { title: "Product in five", summary: "What ado-aw is and how it keeps agents safe", slides: ["title", "what-is-ado-aw", "three-stages", "credential-boundary", "finale"] },
    factory: { title: "The workflow factory", summary: "One slide per cluster of the repository's own workflows", slides: ["workflow-inventory", "review-fan-out", "triage-flow", "clippy-fixer", "awf-and-models", "pr-sous-chef", "guardrails"] },
  };

  const TYPE = {
    sans: '"Mona Sans", -apple-system, "Segoe UI", sans-serif',
    mono: '"Monaspace Neon", ui-monospace, Menlo, monospace',
    faces: [
      { family: "Mona Sans", src: 'url("fonts/MonaSansVF.woff2") format("woff2")', weight: "200 900", stretch: "100% 125%", display: "block" },
      { family: "Monaspace Neon", src: 'url("fonts/MonaspaceNeonVF.woff") format("woff")', weight: "200 800", display: "block" },
    ],
  };
  const SKINS = {
    "ado-aw": { title: "ado-aw purple", summary: "brand purple on GitHub dark", tokens: { "--ui-accent": "#d896ff" } },
    neutral: {
      title: "Neutral",
      summary: "quiet grey canvas and dots for projectors",
      dark: { base: [13, 17, 23], pal: ["#161b22", "#0d1117", "#1c2128", "#010409"], grid: [139, 148, 158, 0.025, 0.05], pattern: "dots", glow: 0.4, drift: 0, cell: 36 },
      tokens: { "--ui-accent": "#c9d1d9" },
      sound: { wave: "sine", echo: 0.4 },
    },
  };

  const deck = D.create({
    scheme: "auto",
    width: 1920,
    height: 1080,
    css,
    kit,
    sound,
    themes: THEME,
    bands: BANDS,
    tours: TOURS,
    skins: SKINS,
    type: TYPE,
    last: "finale",
    captions: window.CracktroCaptions,
    voice: window.CracktroVoice,
  });
  headerStats(deck);
})();
