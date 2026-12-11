# Cracktro slide list

The ado-aw deck: every slide is ILLUSTRATIVE. The runtime generates each band header from `bands`; it is listed
here too. Each slide has a unique stable Id, Summary, Keywords and at least two caption turns. A docs build
refreshes captions.js after changes to this list.

### ado-aw compiles agents into safe Azure DevOps pipelines {#title}

#### Notes

illustrative

#### Summary

Title: ado-aw compiles natural-language agents into safe Azure DevOps pipelines; its own 26 agent workflows have run 8,123 times maintaining the compiler.

#### Keywords

ado-aw, Azure DevOps, agentic workflows, compiler

#### Captions

- ado-aw turns a markdown file into a three-stage Azure DevOps pipeline.
- Twenty-six of its own agent workflows, eight thousand runs so far, maintain the compiler itself.

### ado-aw's own 26 agents opened 62% of its pull requests {#agent-share}

#### Notes

illustrative

#### Summary

Title: ado-aw compiles markdown agents into three guarded Azure DevOps jobs; its own 26 agent workflows opened 62% of the repository's 1,847 pull requests, and 563 of those merged.

#### Keywords

ado-aw, Azure DevOps, agentic workflows, compiler, pull requests

#### Captions

- This is a compiler that turns a markdown description of a job into a pipeline the agent cannot write through.
- Its maintainers trust that shape enough to let agents open most of their own pull requests.
- First, what happens to that one file when you compile it.

#### Reading

[{"type":"text","text":"One markdown agent compiles into three jobs: Agent, Detection and SafeOutputs. Across 2026-03-06 to 2026-12-11, the repository's 26 agentic workflows ran 8,123 times and opened 62% of its pull requests."},{"type":"table","caption":"Pull requests opened in githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Author","Opened","Merged"],"rows":[["Agentic workflows",1145,563],["Maintainer",297,275],["Copilot coding agent",243,212],["Release and dependabot",162,"—"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, flow
narrative-pattern: transformation, reveal
techniques: flow-diagram, unit-chart, stacked-bar
composition: sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 2, voice 2, memorability 3
fingerprint: af8eb473c888
rubric: 1
ranked: 2026-12-11
why: Measured 62% headline over the markdown→pipeline morph
fix: Add a Show-evidence button for the 62% so the title is checkable; title unchanged

### One file, three guarded jobs {#band-product}

#### Summary

Band claim: one short markdown file becomes a long pipeline in under a tenth of a second, and the jobs that run a model never reference the write token. Question: how does one file stay that safe?

#### Keywords

the compiler, measured, band

#### Captions

- Start with the smallest unit: a single markdown file an author can read in a minute.
- Compiled, it grows about forty times longer, and the part that thinks is fenced away from the part that writes.
- So what exactly sits inside that pipeline?

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 7259bad74410
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: overview-to-detail header; keep, tighten tile labels

### A 45-line agent file compiles to 1,785 pipeline lines {#what-is-ado-aw}

#### Notes

illustrative

#### Summary

An ado-aw agent is one short markdown file whose front matter declares when it runs, what it may read and what it may propose; the 45-line triage example compiles to 1,785 pipeline lines (40×) in 98 ms, and all four bundled examples grow 33–48×.

#### Keywords

front matter, safe outputs, schedule, compile, measured

#### Captions

- Before opening that pipeline, look at the part a person actually writes, and it fits on one screen.
- Every choice a reviewer cares about lives in those few lines, and none of them can change anything by itself.
- The generated side dwarfs it by a factor of forty, so what exactly does the compiler put in there?

#### Reading

[{"type":"text","text":"An ado-aw agent is one markdown file. The front matter of the 45-line work-item triage example declares when it runs, what it may read and what it may propose; compiled by ado-aw v0.54.0 it becomes a 1,785-line pipeline, 40 times longer, in 98 ms. All four bundled examples grow 33 to 48 times and compile in 92 to 98 ms."},{"type":"table","caption":"Bundled examples compiled by ado-aw v0.54.0 on 2026-12-11 (mean of 5 runs)","columns":["Example","Markdown lines","Pipeline lines","Ratio","Compile time"],"rows":[["azure-devops-mcp",45,"1,785","40×","98 ms"],["dogfood-failure-reporter",51,"1,667","33×","96 ms"],["lean-verifier",39,"1,325","34×","94 ms"],["sample-agent",22,"1,048","48×","92 ms"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: transformation, reveal
techniques: code-listing, bar-chart
composition: juxtaposed, sequential
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: b8d426b8f739
rubric: 1
ranked: 2026-12-11
why: 45 vs 1,785 lines nested as a bright track: the compiler's leverage in one bar
fix: Keep

### Writes run last, in the smallest job: 9 to 13 steps, no model {#three-stages}

#### Notes

illustrative

#### Summary

Every compiled pipeline runs Agent, Detection and SafeOutputs jobs in order; across the four bundled examples the Agent job takes 22 to 35 steps, Detection is always 16, and SafeOutputs, the only job that writes and the one that runs no model, is the smallest at 9 to 13.

#### Keywords

agent, detection, safe outputs, stages, threat detection, graph dump, job size, measured

#### Captions

- So that file turns into a big pipeline. Where in all that generated YAML does anything actually get changed?
- Only at the very end, and in the smallest piece of it: fewer than half the steps of the agent's job, with no model anywhere near it.
- Small enough to review in a sitting. But the agent still has to read Azure DevOps somehow, so where does its credential live?

#### Steps

- Two illustrative proposals travel the track: one reaches SafeOutputs, the other stops at Detection with a cross.
- Agent job bars appear for the four examples: 22, 31, 35 and 34 steps.
- Detection bars appear, all the same length: 16 steps in every example.
- SafeOutputs bars light in the accent: 9, 13, 10 and 9 steps, and the SafeOutputs header lights up.
- The closing line appears: review the steps that can write, not the ones that think.

#### Reading

[{"type":"text","text":"In all four bundled examples compiled by ado-aw v0.54.0, SafeOutputs, the only job that writes and the only one of the three that runs no model, is the smallest: 9 to 13 steps, under half of the Agent job's 22 to 35. Detection runs the same 16 steps in every example. Step counts measure pipeline size, not how often Detection rejects a proposal."},{"type":"table","caption":"Steps per job, bundled examples, ado-aw v0.54.0 graph dump, 2026-12-11","columns":["Example","Agent","Detection","SafeOutputs","SafeOutputs as share of Agent"],"rows":[["sample-agent",22,16,9,"41%"],["lean-verifier",31,16,13,"42%"],["azure-devops-mcp",35,16,10,"29%"],["dogfood-failure-reporter",34,16,9,"26%"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: reveal, contrast
techniques: small-multiples, bar-chart, custom:pipeline-track
composition: juxtaposed, sequential
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: ce072540fd64
rubric: 1
ranked: 2026-12-11
why: Steps per job bar puts the write job last and smallest
fix: Cut lede words (162 on final frame)

### 0 of 6 write-token references reach a job that runs a model {#credential-boundary}

#### Notes

illustrative

#### Summary

The agent reaches Azure DevOps only through ado-proxy, a trusted sidecar that holds the read token and answers catalogued requests, while the write token is wired only into jobs that never run a model.

#### Keywords

ado-proxy, SC_READ_TOKEN, SC_WRITE_TOKEN, credential isolation, AWF, sidecar, least privilege, measured

#### Captions

- If the first stage never holds a write token, how does the agent read anything from Azure DevOps at all?
- It asks a doorman: a sidecar keeps the credential and passes back answers, so a leaked prompt has nothing worth stealing.
- And the compiled YAML backs that up line by line, which is why the next question is simply how you get from an idea to that pipeline.

#### Steps

- The Agent zone appears inside the AWF sandbox.
- The ado-proxy zone appears across a dashed wall, holding the read token.
- A work-item request crosses the wall while the raw token bounces off it.
- A measured bar chart replaces the diagram: write-token references per job.
- The Agent and Detection rows light up at zero.
- The release line reports that the read token reaches only the ado-proxy step.

#### Reading

[{"type":"text","text":"In the azure-devops-mcp example compiled by ado-aw v0.54.0, the write token SC_WRITE_TOKEN is referenced 3 times in SafeOutputs and 3 times in Conclusion, and 0 times in Agent and Detection, the only two jobs that run a model. The read token SC_READ_TOKEN is projected into 1 of the Agent job's 35 steps, the one that starts ado-proxy; the AWF-wrapped copilot step receives none. The agent gets Azure DevOps responses, never a token."},{"type":"table","caption":"Credential references per job, examples/azure-devops-mcp.md compiled by ado-aw v0.54.0 on 2026-12-11","columns":["Job","Runs a model","SC_WRITE_TOKEN references","Steps receiving SC_READ_TOKEN"],"rows":[["Agent","yes",0,"1 of 35 (ado-proxy start)"],["Detection","yes",0,"0 of 16"],["SafeOutputs","no",3,"0 of 10"],["Conclusion","no",3,"0 of 6"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: contrast, reveal
techniques: bar-chart, custom:boundary-map
composition: sequential, juxtaposed
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: da2701f95638
rubric: 1
ranked: 2026-12-11
why: Six write-token refs, all in the model-free job
fix: Keep

### Five commands run the whole loop, and compile answers in under 100 ms {#authoring-lifecycle}

#### Notes

illustrative

#### Summary

One ado-aw CLI carries an agent through its whole lifecycle (init, compile, enable, run, audit), and the step an author repeats, compile, takes 92–98 ms on every bundled example: the 1,785-line azure-devops-mcp pipeline costs only 6 ms more than the 1,048-line sample.

#### Keywords

init, compile, enable, run, audit, inner loop, compile time, measured

#### Captions

- So much safety sounds like ceremony, so what does an author actually go through to ship one of these?
- Less than you would think: a single tool handles everything from the empty repository to the post-mortem, and the step repeated all day finishes before your finger leaves the key.
- With a loop that cheap, it becomes reasonable to let agents maintain the project themselves, and this repository does exactly that.

#### Steps

- A terminal runs init, which adds the authoring agent and skill.
- compile writes the lock file: 1,785 lines in 98 ms.
- enable and run register the definition and queue a build.
- audit brings the run back as per-stage data.
- A measured bar chart replaces the terminal: compile time for four examples against a 100 ms track.
- The azure-devops-mcp row lights up at 98 ms, the largest pipeline.
- The release line states the edit-compile loop stays under 0.1 s.

#### Reading

[{"type":"text","text":"The ado-aw CLI covers the whole lifecycle: init adds an authoring agent and skill, compile turns the markdown into a pipeline, enable and run register and queue it in Azure DevOps, and audit downloads the run's artifacts for analysis. Compile is the step an author repeats; with ado-aw v0.54.0 it took 92 to 98 ms on all four bundled examples, and the largest pipeline (1,785 lines, 1.7 times the smallest) cost only 6 ms more than the smallest."},{"type":"table","caption":"Bundled examples compiled by ado-aw v0.54.0 on 2026-12-11 (darwin-arm64, mean of 5 runs)","columns":["Example","Markdown lines","Pipeline lines","Compile time"],"rows":[["sample-agent",22,"1,048","92 ms"],["lean-verifier",39,"1,325","94 ms"],["dogfood-failure-reporter",51,"1,667","96 ms"],["azure-devops-mcp",45,"1,785","98 ms"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, flow
narrative-pattern: journey, reveal
techniques: bar-chart, custom:terminal-session
composition: sequential, juxtaposed
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels, reference-line

#### Rank

total: 83.3
scores: thesis 2, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 8b2df3abd1fe
rubric: 1
ranked: 2026-12-11
why: Title carries two messages (five commands + compile speed)
fix: Split the thesis: 'Compile answers in under 100 ms, so the loop stays local'

### Agents opened 1,145 PRs {#band-factory}

#### Summary

Band claim: the repository's own agentic workflows opened most of its pull requests and about half of those merged. Question: which workflows actually ship?

#### Keywords

the factory, measured, band

#### Captions

- Now turn the compiler's idea on its own repository.
- Most of the pull requests here were not typed by a person, yet only about half of them landed.
- Which of these workflows earn their keep?

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: f42e88da9474
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Rephrase tile label 'One run runs → PRs and issues → merged'

### Seven reviewers lead the roster, but five keepers ran 3× their runs {#workflow-inventory}

#### Notes

illustrative

#### Summary

Grouped by job, review is the largest of the factory's five clusters (7 of 26 workflows), yet the five scheduled upstream & docs keepers made 3,089 of the 8,123 workflow runs between 2026-03-06 and 2026-12-11 (38%), 3.1× the reviewers' 993: 618 runs per keeper against 142 per reviewer.

#### Keywords

gh-aw, workflows, inventory, clusters, workflow runs, part-to-whole, measured, show evidence

#### Captions

- Which ones earn their keep depends on whether you count heads or hours.
- The crowd gathered around code review spends most of its time waiting, while a small crew tending documentation and dependencies never really stops.
- That gap comes down to timing, so the real question is what sets each agent's clock.

#### Steps

- A bar splits the 26 workflows into five jobs: review 7, backlog 6, improvers 6, upstream & docs 5, ops 2.
- Ribbons pour each job into a second bar of the 8,123 runs it made.
- Upstream & docs lights up: 19% of the agents, 38% of the runs.
- The release line contrasts timers (every 4 hours to weekly) with reviewers waiting for a pull request.

#### Reading

[{"type":"text","text":"The repository's 26 gh-aw workflows fall into five jobs. Review has the most members (7), but between 2026-03-06 and 2026-12-11 the five upstream and docs keepers, which run on schedules, made 3,089 of the 8,123 workflow runs (38%), 3.1 times the 993 runs of the seven review workflows, which run on pull requests. Runs are activity, not outcomes: 1,128 of backlog's runs were skipped plan and scout runs."},{"type":"table","caption":"Workflows and workflow runs by cluster, githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Cluster","Workflows","Share of workflows","Runs","Share of runs","Runs per workflow"],"rows":[["review",7,"27%","993","12%",142],["backlog",6,"23%","2,304","28%",384],["improvers",6,"23%","1,612","20%",269],["upstream & docs",5,"19%","3,089","38%",618],["ops",2,"8%","125","2%",63]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: contrast, reveal
techniques: stacked-bar, custom:ribbon-flow
composition: juxtaposed, sequential
animation: progressive-reveal
devices: highlight, annotation, direct-labels

#### Rank

total: 83.3
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: c2fd875e706f
rubric: 1
ranked: 2026-12-11
why: Roster-vs-runs contrast; only 3 steps, grouping illustrative
fix: Add a peak step isolating the 3× keepers

### Timer agents succeeded on 97% of 5,037 runs; command agents on 1% of 1,504 {#workflow-cadence}

#### Notes

illustrative

#### Summary

Between 2026-03-06 and 2026-12-11 the 15 timer-only workflows, on clocks from every 4 hours to weekly, made 5,037 runs and 4,875 succeeded (97%). The command-only /plan, /scout and /risk agents made 1,504 runs, as many as an 8-hour clock, but only 14 succeeded (1%) and 1,128 were skipped; all of them predate the 2026-07-31 comment router, and none ran after it.

#### Keywords

schedule, cadence, slash commands, triggers, success rate, scatter, log scale, measured, show evidence

#### Captions

- If a timer explains who works hardest, what wakes the agents that have no timer at all?
- Raw counts flatter the agents that wait for a typed command; once only completed work counts, almost all of their activity turns out to be noise.
- So a clock is a promise of steady work, and what one of those working runs actually does is the next thing to follow.

#### Steps

- A scatter places the 15 timer-only workflows by declared schedule (log axis) and by runs; pr-sous-chef sits alone at 15 minutes with one cancelled run.
- The command-only agents are parked off the axis: /plan and /scout at 752 runs each, /risk at 0.
- Every dot drops to its successful runs: timers keep 4,875 of 5,037, commands fall to 14 of 1,504.
- The release dates all command runs before the 2026-07-31 router; none ran after it.

#### Reading

[{"type":"text","text":"Between 2026-03-06 and 2026-12-11, the 15 gh-aw workflows triggered only by a schedule made 5,037 runs, and 4,875 of them succeeded (97%). The three workflows triggered only by a slash command made 1,504 runs (/plan 752, /scout 752, /risk 0), but only 14 succeeded (1%) and 1,128 were skipped. All of those command runs predate the central comment router added on 2026-07-31; since then /plan, /scout and /risk have not run. pr-sous-chef, declared every 15 minutes, ran once (cancelled) and is disabled."},{"type":"table","caption":"Declared trigger, runs and successful runs per workflow, githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Workflow","Declared trigger","Runs","Successful runs"],"rows":[["doc-freshness-check","every 4h","1,261","1,204"],["ado-task-ir-contributor","every 4h","102","100"],["frontmatter-aligner","every 6 hours","870","868"],["clippy-fixer","every 8h","665","648"],["docs-writer","every 8h","661","645"],["test-reducer","every 12h","414","407"],["issue-arborist","daily","164","159"],["update-awf-version","daily around 11:00","269","262"],["bash-lint-auditor","daily on weekdays","161","144"],["cyclomatic-complexity-reducer","daily on weekdays","179","166"],["red-team-security","every 2 days","124","121"],["test-gap-finder","weekly on monday","91","75"],["update-copilot-models","weekly on monday","28","28"],["stale-bot-issue-janitor","weekly","24","24"],["deps-notes-consolidator","weekly","24","24"],["Timer-only total (15)","schedule","5,037","4,875"],["issue-plan-maker","/plan","752","14"],["scout-command","/scout","752","0"],["risk","/risk","0","0"],["Command-only total (3)","slash command","1,504","14"],["pr-sous-chef","every 15m and /souschef (disabled)","1","0"]]}]

#### Visualization

slide-type: data
analytical-intent: correlation, comparison
narrative-pattern: contrast, reveal
techniques: scatter-plot, custom:drop-to-success
composition: single
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels, reference-line, evidence-drill

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 32ca8d89dbc6
rubric: 1
ranked: 2026-12-11
why: Declared clock vs runs scatter; 97% vs 1% lands
fix: Keep

### 8,123 runs opened 1,569 PRs and issues: about one for every five runs {#one-run}

#### Notes

illustrative

#### Summary

Between 2026-03-06 and 2026-12-11 the gh-aw workflows in githubnext/ado-aw made 8,123 runs: 6,231 succeeded (77%), 1,175 were skipped and 717 ended otherwise. In the same window the agents opened 1,569 pull requests and issues (1,145 PRs, 424 issues), about one for every five runs, so at least 6,554 runs (81%) opened neither; 563 of the PRs merged, one for every 14 runs.

#### Keywords

runs, pull requests, issues, merged, safe outputs, write lane, funnel, bar chart, measured, show evidence

#### Captions

- Follow one of those working runs to its end, and the surprise is how rarely it reaches anyone.
- Most of the factory's motion stays inside the pipeline; only an occasional run leaves something a person has to read.
- That occasional output is where humans come back in, so the next question is who reviews it.

#### Steps

- One grey bar holds all 8,123 runs, on the scale every later bar shares.
- The bar splits by outcome: 6,231 succeeded (77%), 1,175 skipped, 717 ended otherwise.
- The PRs and issues the agents opened grow beside it, 1,569 (1,145 PRs and 424 issues), and the peak reads that at least 6,554 runs (81%) opened neither.
- 563 merged PRs close the funnel, one for every 14 runs.
- The release: reviewers face 1,569 PRs and issues, not 8,123 runs.

#### Reading

[{"type":"text","text":"Between 2026-03-06 and 2026-12-11, gh-aw workflows in githubnext/ado-aw made 8,123 runs: 6,231 succeeded (77%), 1,175 were skipped and 717 ended with another conclusion. Over the same window agents opened 1,145 pull requests and 424 issues, 1,569 in total, about one for every five runs. Each PR or issue comes from one run, so at least 6,554 runs (81%) opened neither. 563 of the agent PRs merged, one for every 14 runs. PRs and issues are not linked to the run that opened them, so these are ratios rather than per-run rates; 211 of the 424 issues are [aw] failure reports, and comments, labels and reviews are not counted."},{"type":"table","caption":"gh-aw runs and the PRs and issues agents opened, githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Measure","Count","Share of runs"],"rows":[["Runs","8,123","100%"],["Succeeded","6,231","77%"],["Skipped","1,175","14%"],["Other conclusion","717","9%"],["PRs and issues opened","1,569","19%"],["Agent PRs","1,145","14%"],["Agent issues","424","5%"],["Runs that opened neither (lower bound)","6,554","81%"],["Merged agent PRs","563","7%"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: reveal, contrast
techniques: bar-chart, custom:write-funnel
composition: sequential
animation: progressive-reveal, staged-transition
devices: highlight, annotation, direct-labels, evidence-drill

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 27c0050685c5
rubric: 1
ranked: 2026-12-11
why: Where runs end; lane labels illustrative
fix: Use a single funnel bar so 1-in-5 reads by length

### Reviewers ran 943 times {#band-review}

#### Summary

Band claim: five reviewer workflows ran on pull requests 943 times, and one Rust reviewer did more than a third of that. Question: where does review effort concentrate?

#### Keywords

reviewers, measured, band

#### Captions

- Every change in this repository gets read by machines before a person looks.
- Two reviewers re-run on every push, so they carry far more load than their siblings.
- Is that load spent where it matters?

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 6d11548d31d2
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Keep; name the peak reviewer in the subtitle

### Re-running on every push, review-rust ran 360 times; its ready-only siblings about 120 each {#review-fan-out}

#### Summary

Five specialist reviewers share one review base, but the trigger sets their load: review-rust, which re-runs on every push, ran 360 times while the three ready-only reviewers ran 118 to 123 times each.

#### Keywords

/review, reviewers, synchronize, ready_for_review, trigger cadence, bar chart

#### Captions

- So where does the effort go? Watch what each reviewer waits for.
- Reviewers that wake once per ready pull request move together; one that wakes on every push pulls far ahead.
- And none of them can say yes; a verdict belongs to a different command.

#### Reading

[{"type":"text","text":"The trigger, not the code watched, sets review load: review-rust re-runs on every push and ran 360 times, about three times each of the three reviewers that run only when a pull request is marked ready (118 to 123), although all four watch src/**. Every reviewer can post at most 10 inline comments and one review, as COMMENT or REQUEST_CHANGES, never APPROVE."},{"type":"table","caption":"Reviewer workflow runs, githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Reviewer","Pull request trigger","Runs","Succeeded"],"rows":[["review-rust","ready_for_review, synchronize (every push)",360,254],["review-typescript","ready_for_review, synchronize (every push)",220,195],["review-security","ready_for_review",123,108],["review-compiler-contract","ready_for_review",122,106],["review-tests","ready_for_review",118,104]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, ranking
narrative-pattern: reveal, contrast
techniques: bar-chart
composition: single
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: b7201775f087
rubric: 1
ranked: 2026-12-11
why: Trigger type, not code, sets reviewer load
fix: Keep

### The comment router ran 1,830 times and called /risk 0 times {#risk-verdict}

#### Notes

illustrative

#### Summary

/risk is routed like /review and capped at one verdict comment, yet since the central comment router arrived on 2026-07-31 it has dispatched review-rust 68 times and /risk, /plan and /scout never; /risk has 0 runs in the whole window.

#### Keywords

/risk, breaking change, verdict, slash command, comment router, agentic_commands, on demand, bar chart

#### Captions

- So if no reviewer may approve, who gives the verdict? There is a command built for exactly that.
- Every comment passes the same switchboard, so its log shows which commands people actually type.
- An assessor that waits to be asked costs nothing, and says nothing; the next agent does not wait.

#### Reading

[{"type":"text","text":"The central comment router (agentic_commands.yml) ran 1,830 times between 2026-07-31 and 2026-12-11, and 1,339 of those runs succeeded. In that period it dispatched review-rust for /review 68 times and dispatched /plan, /scout and /risk 0 times. The /risk breaking-change assessor, limited to one verdict comment, has 0 runs across the full 2026-03-06 to 2026-12-11 window."},{"type":"table","caption":"Workflow runs dispatched by the comment router, githubnext/ado-aw, 2026-07-31 to 2026-12-11 (GitHub API)","columns":["Command","Dispatched workflow","Router dispatches"],"rows":[["/review","review-rust",68],["/plan","issue-plan-maker",0],["/scout","scout-command",0],["/risk","risk",0]]},{"type":"table","caption":"Router runs, 2026-07-31 to 2026-12-11","columns":["Workflow","Runs","Succeeded"],"rows":[["agentic_commands.yml","1,830","1,339"]]}]

#### Visualization

slide-type: data
analytical-intent: flow, comparison
narrative-pattern: reveal, contrast
techniques: flow-diagram, big-number, bar-chart
composition: single
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 59b09f8f3e07
rubric: 1
ranked: 2026-12-11
why: 1,830 router runs vs 0 /risk: a clean anomaly
fix: Keep

### The evaluator posted 43 comments on 4 pull requests, then hid 39 of them {#prompt-evaluator}

#### Summary

prompt-evaluator ran 50 times on 6 pull requests that touched authoring prompts; 43 runs posted an advisory comment, and 39 of those are now hidden as outdated, leaving one visible comment per pull request, always the latest.

#### Keywords

prompt evaluator, advisory review, hidden comments, outdated, unit chart, pull requests

#### Captions

- One answer per request works when a person asks; what about an agent that answers every push?
- It spoke up dozens of times, yet each pull request keeps only its newest word: four live comments out of forty-three.
- Review stays readable at volume; the backlog is another matter.

#### Steps

- One row per pull request, one box per run: 50 runs on 6 pull requests.
- Boxes fill where a run posted its comment: 43 comments; 7 runs posted nothing.
- Older comments are struck through: 39 hidden as outdated, 4 still visible, one per PR, always the latest.
- PR #2222 was evaluated 20 times over a month and shows one comment.

#### Reading

[{"type":"text","text":"prompt-evaluator runs only when a pull request touches authoring prompts or their evaluations. Between 2026-07-29 and 2026-10-27 it ran 50 times on 6 pull requests. 43 runs posted an advisory comment; 7 posted nothing (4 failed, 2 cancelled, 1 succeeded with nothing to say). By the 2026-12-11 snapshot 39 of the 43 comments were hidden as outdated and 4 were visible, one per pull request and always from its latest run. PR #2222 took 20 runs over a month and shows one comment. Whether authors acted on the comments is not recorded here."},{"type":"table","caption":"prompt-evaluator runs and PR comments, githubnext/ado-aw, 2026-07-29 to 2026-12-11 (GitHub API)","columns":["Pull request","Runs","Comments posted","Hidden as outdated","Visible","No comment"],"rows":[["#2222",20,18,17,1,"1 cancelled, 1 failed"],["#2315",17,16,15,1,"1 cancelled"],["#2189",5,5,4,1,"none"],["#1710",5,4,3,1,"1 failed"],["#2164",2,0,0,0,"1 nothing to say, 1 failed"],["#2154",1,0,0,0,"1 failed"],["Total",50,43,39,4,"7"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: reveal, contrast
techniques: unit-chart, big-number
composition: single
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 87.9
scores: thesis 3, arc 3, focus 1, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 7639a050a0b4
rubric: 1
ranked: 2026-12-11
why: 177 words on the final frame crowd the unit chart
fix: Move per-PR prose into notes; keep the box grid

### Gardeners ran 800 times {#band-backlog}

#### Summary

Band claim: agents file most issues in this repository, and triage, arborist and janitor workflows ran about 800 times to tend them. Question: does the backlog stay small?

#### Keywords

gardeners, measured, band

#### Captions

- Issues pile up faster when machines can file them too.
- Here, nearly three of every four issues came from an agent, and most failure reports were closed as not planned.
- Who keeps that pile in check?

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: bd38c3459002
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Keep; disambiguate 'not planned' from triage's 184

### Agents filed 184 issues and woke triage 0 times {#triage-flow}

#### Summary

Since issue-triage began on 2026-07-01, people filed 89 issues and started 98 triage runs by opening or editing them; agents filed 184 issues and started none, so 489 of its 588 runs (83%) came from the 8-hour schedule.

#### Keywords

issue triage, labels, allowlist, triggers, schedule, GITHUB_TOKEN, measured

#### Captions

- The first keeper is a labeller, and it is supposed to wake the moment an issue lands.
- That holds for people. Agents file two of every three new issues, and their arrivals never ring the bell.
- So triage mostly works by clock; spotting which issues belong together is a different job.

#### Steps

- Issues filed since triage began: 89 by people, 184 by agents.
- People's opens and edits started 98 triage runs.
- Agents' 184 issues started 0 runs.
- The 8-hour schedule started 489 of the 588 runs, 83%.

#### Reading

[{"type":"text","text":"issue-triage labels issues from a fixed allowlist of fourteen labels and may add one comment. It starts on issue events (opened, reopened, edited), every 8 hours, or by hand. From its first run on 2026-07-01 to the 2026-12-11 snapshot, people filed 89 issues and agents filed 184. All 98 event-started runs were triggered by a person; agent-filed issues started none. The 8-hour schedule started 489 of the 588 runs (83%) and 1 was manual. GitHub documents that events made with a workflow's GITHUB_TOKEN do not start new workflow runs, which likely explains the zero; which run applied which label is not measured."},{"type":"table","caption":"issue-triage runs by trigger and issues filed, githubnext/ado-aw, 2026-07-01 to 2026-12-11 (GitHub API)","columns":["Source","Issues filed","Triage runs started"],"rows":[["People (issue opened, reopened or edited)","89","98"],["Agents (github-actions bot)","184","0"],["8-hour schedule","—","489"],["Manual dispatch","—","1"],["Total","273","588"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: contrast, reveal
techniques: bar-chart, big-number
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 87.9
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 3, memorability 3
fingerprint: 96703d4e0547
rubric: 1
ranked: 2026-12-11
why: Title gives the 0 away at step 0; two columns use different scales
fix: Reveal the 0 at the peak step; title unchanged

### Its 9 parent issues now hold 241 sub-issues {#issue-arborist}

#### Notes

illustrative

#### Summary

issue-arborist files few issues but builds structure: in 164 runs it filed 9 [Parent] issues, which now hold 241 sub-issues, 194 of them closed.

#### Keywords

sub-issues, clustering, parent issues, backlog structure

#### Captions

- Labels sort issues one at a time; what happens when nobody steps back to see which ones belong together?
- It almost never opens anything new, yet its few parents end up carrying most of the weight.
- Grouping shows what exists; next, two commands answer one issue on request, one looking forward, one looking back.

#### Reading

[{"type":"text","text":"Between 2026-03-06 and 2026-12-11, issue-arborist ran 164 times (159 succeeded) and filed 9 issues, all [Parent] issues. On 2026-12-11 those 9 parents held 241 sub-issues, about 27 per issue filed, and 194 of the 241 were closed. The three failure-tracking parents are fully closed (150 of 150) and the release-note parent nearly so (28 of 31); the five feature parents are mostly open (16 of 60). Who linked or closed each sub-issue is not measured."},{"type":"table","caption":"Sub-issues under issue-arborist [Parent] issues (GitHub API, githubnext/ado-aw, snapshot 2026-12-11)","columns":["Parent","Sub-issues","Closed"],"rows":[["Recurring workflow failures",95,95],["Upstream release-note actions",31,28],["AI-credits rate limits",29,29],["Failure incidents (parent closed)",26,26],["Compiler internals and IR",24,4],["MCPG and safe-output tooling",18,7],["Agent runtime pipeline",7,2],["Executor E2E coverage",6,3],["Self-optimization follow-ups",5,0],["Total",241,194]]}]

#### Visualization

slide-type: data
analytical-intent: hierarchy, part-to-whole, comparison
narrative-pattern: accumulation, contrast
techniques: bar-chart, custom:issue-tree
composition: sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 8a0eab1c2680
rubric: 1
ranked: 2026-12-11
why: Tree then 9-row closed-of-total panel
fix: Fill the empty stage right of the step-2 tree

### Of /plan's 14 successful runs, 11 came in its first four days; /scout had none {#plan-and-scout}

#### Notes

illustrative

#### Summary

Every issue comment woke both /plan (issue-plan-maker) and /scout (scout-command), each capped at two comments; across 752 runs each, /plan succeeded 14 times, 11 in its first four days, and /scout never did.

#### Keywords

/plan, /scout, slash command, on demand, launch week, action_required, issue comments, weekly runs

#### Captions

- A tree shows what the backlog holds; a single issue still needs someone to say what to do next, or how it got here.
- Being woken is cheap: a run that finds no command in the comment ends almost at once.
- The burst is launch-week curiosity; after it, asking for a plan became a rare act, and nobody ever asked for history. What remains on the backlog is the noise the bots file themselves.

#### Reading

[{"type": "text", "text": "Between 2026-04-18 and 2026-07-31, every issue event or issue comment in githubnext/ado-aw woke both issue-plan-maker (/plan) and scout-command (/scout) within the same second, so each made 752 runs with identical weekly totals. In each workflow 178 runs stopped at action_required (held for approval, never run) and most of the rest were skipped because the comment held no command. /plan succeeded 14 times: 11 in its first four days (2026-04-18 to 04-21), 2 on 2026-06-10 and 1 on 2026-07-30. /scout succeeded 0 times. Neither workflow has run since the central comment router took over on 2026-07-31. Who typed each command is not shown."}, {"type": "table", "caption": "Runs by outcome, issue-plan-maker and scout-command, githubnext/ado-aw, 2026-04-18 to 2026-07-31 (GitHub API, snapshot 2026-12-11)", "columns": ["Workflow", "Runs", "Skipped", "Held at action_required", "Succeeded", "Failed, cancelled or queued"], "rows": [["issue-plan-maker (/plan)", "752", "556", "178", "14", "4"], ["scout-command (/scout)", "752", "572", "178", "0", "2"]]}, {"type": "table", "caption": "/plan successful runs by date", "columns": ["Date", "Successful runs"], "rows": [["2026-04-18", 3], ["2026-04-19", 5], ["2026-04-21", 3], ["2026-06-10", 2], ["2026-07-30", 1], ["Total", 14]]}]

#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: contrast, reveal
techniques: stacked-bar, small-multiples
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 96dc32c7f6f4
rubric: 1
ranked: 2026-12-11
why: Weekly outcome lanes; launch-week bracket is the peak
fix: Keep

### Bots filed 271 reports; just 6 are still open {#backlog-janitors}

#### Notes

illustrative

#### Summary

Agents that file failure reports and release notes are paired with weekly janitors scoped by title prefix, so superseded reports close as not planned and only the current ones stay open.

#### Keywords

stale-bot-issue-janitor, deps-notes-consolidator, close-issue, not planned, title prefix, duplicates, backlog hygiene

#### Captions

- Asking for a plan or a history adds one comment; what about the agents that file a new issue every time something fails?
- Left alone, those reports would bury the backlog, yet almost none of them is still open today.
- And the agents that open pull requests instead? The next band follows six improvers and how many of their changes land.

#### Steps

- The superseded reports dim; only the open issues stay lit.
- The open issues are named: two rolling [aw] trackers, one recent report and one notes issue per dependency.

#### Reading

[{"type":"text","text":"Between 2026-03-06 and 2026-12-11 agents filed 211 [aw] failure reports and 60 [deps-release-notes] issues, 271 in all. On 2026-12-11, 239 of them (88%) were closed as not planned, 26 closed as completed and 6 were open: the [aw] Detection Runs and No-Op Runs trackers, one recent Test Gap Finder report, and exactly one release-notes issue each for awf, copilot-cli and mcpg. The other 153 agent issues were mostly completed (131) and only 2 closed as not planned. stale-bot-issue-janitor and deps-notes-consolidator each ran 24 times from 2026-07-02, all successful; they may close prefixed issues as not planned (at most 40 and 60 per run), but who closed each issue is not measured."},{"type":"table","caption":"Agent-filed issues by close reason, githubnext/ado-aw, 2026-03-06 to 2026-12-11, snapshot 2026-12-11 (GitHub API)","columns":["Issue family","Filed","Closed not planned","Closed completed","Open"],"rows":[["[aw] failure reports",211,184,24,3],["[deps-release-notes]",60,55,2,3],["All other agent issues",153,2,131,20],["Total",424,241,157,26]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: transformation, contrast
techniques: unit-chart, bar-chart
composition: sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 6f75606fa4dc
rubric: 1
ranked: 2026-12-11
why: Unit piles: 239 of 271 not planned
fix: Keep

### Improvers merged 272 PRs {#band-improvers}

#### Summary

Band claim: six scheduled improver workflows opened 370 small pull requests and 272 merged. Question: which improvers land, and which get declined?

#### Keywords

improvers, measured, band

#### Captions

- Small fixes, on a timer, every day.
- Roughly three in four landed, but the rate swings widely from one improver to the next.
- What separates a fix that merges from one that gets closed?

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 65346ebd841e
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Keep

### Clippy-fixer opened 25 PRs in its first 15 days, then 14 in 581 runs {#clippy-fixer}

#### Summary

clippy-fixer runs about 90 times a month; it opened 25 PRs in its first 15 days (24 merged), then only 14 across the next 581 runs, none since 6 October. Its PRs are tiny: median 18 lines in 1 file.

#### Keywords

clippy, lint, Rust, pull request, backlog, measured

#### Captions

- One answer: some fixers simply run out of work.
- The schedule never slows, but once the early backlog was gone, the proposals all but dried up.
- A quiet lint fixer is a sign the gate is doing its job; reshaping logic is a different kind of work.

#### Steps

- Runs: steady, about 90 a month.
- May: 25 pull requests in 15 days.
- June to December: 581 runs, 14 pull requests.
- Each one small, and most merged.

#### Reading

[{"type":"text","text":"clippy-fixer ran 665 times between its first run on 2026-05-17 and 2026-12-11, at about 90 runs a month. It opened 25 pull requests in May (24 merged), then 14 across the 581 runs from June on, one per 41 runs; the last opened on 2026-10-06. The median pull request changed 18 lines in 1 file, and 32 of 39 merged. The workflow also exits early while its own pull request is open, so not every quiet run was a clean one."},{"type":"table","caption":"clippy-fixer runs and pull requests per month (GitHub API, githubnext/ado-aw; May from the 17th, December to the 11th)","columns":["Month","Runs","PRs opened","PRs merged"],"rows":[["May",84,25,24],["Jun",90,4,4],["Jul",93,7,3],["Aug",93,2,1],["Sep",90,0,0],["Oct",93,1,0],["Nov",90,0,0],["Dec",32,0,0],["Total",665,39,32]]}]

#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: contrast, reveal
techniques: bar-chart, small-multiples
composition: sequential
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 86.4
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 3
fingerprint: f5c5aa1e8ca0
rubric: 1
ranked: 2026-12-11
why: Runs and PRs on separate scales
fix: Keep; one-PR-per-41-runs bracket carries it

### The reducer straightens code daily, yet only 43% of its PRs merge {#complexity-reducer}

#### Notes

illustrative

#### Summary

cyclomatic-complexity-reducer proposes one behaviour-preserving refactor per weekday; 53 of its 123 PRs merged (43%), the most unmerged of any improver.

#### Keywords

complexity, refactor, clippy, merge rate, review

#### Captions

- Lint fixes are mechanical; what changes when an agent tries to reshape logic without changing what it does?
- It almost always has a proposal ready, but acceptance turns out to be the bottleneck, not effort.
- So the next agent is the opposite case: every fix it offered on the generated shell landed.

#### Reading

[{"type":"text","text":"cyclomatic-complexity-reducer ran 179 times and opened 123 refactor PRs, but only 53 merged (43%), against 82% for clippy-fixer and 100% for bash-lint-auditor. Its 70 unmerged PRs are the most of any improver; why each stayed unmerged is not measured."},{"type":"table","caption":"Improver runs and pull requests (GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11)","columns":["Workflow","Runs","PRs opened","PRs merged","Merged share"],"rows":[["cyclomatic-complexity-reducer",179,123,53,"43%"],["clippy-fixer",665,39,32,"82%"],["bash-lint-auditor",161,22,22,"100%"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, flow
narrative-pattern: transformation, contrast
techniques: bar-chart, custom:knotted-line
composition: sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: d908d993b2b0
rubric: 1
ranked: 2026-12-11
why: Merged-of-opened ghost bars
fix: Keep

### The auditor speaks rarely: 22 PRs from 161 runs, every one merged {#bash-lint-auditor}

#### Summary

bash-lint-auditor ran 161 times and opened only 22 pull requests, and all 22 merged: it proposes a fix only when it finds a real one and waits while its last PR is open.

#### Keywords

shellcheck, generated shell, restraint, merge rate, unit chart

#### Captions

- So what does an agent look like when nearly everything it offers lands?
- Most days it finds nothing worth fixing, so it says nothing.
- That silence is why the next pair can trade tests without flooding the queue.

#### Reading

[{"type":"text","text":"Restraint pays: bash-lint-auditor opened 22 pull requests from 161 runs, and every one merged."},{"type":"table","caption":"bash-lint-auditor in githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Metric","Value"],"rows":[["Runs",161],["Succeeded",144],["PRs opened",22],["PRs merged",22],["Runs per PR","≈7.3"],["Merged share","100%"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: reveal, contextualization
techniques: unit-chart, big-number
composition: single
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 371043093376
rubric: 1
ranked: 2026-12-11
why: One cell per run; 22 of 22 merged
fix: Keep

### The test cutter lands 91% of its PRs; the adder lands as issues, not code {#tests-pair}

#### Notes

illustrative

#### Summary

test-reducer cuts duplicate tests every 12 hours and merged 105 of its 115 PRs (91%); test-gap-finder adds missing tests weekly, and its 19 issues closed as completed 18 times while only 6 of its 15 PRs merged.

#### Keywords

tests, duplication, coverage, merge rate, issues versus pull requests

#### Captions

- Shellcheck fixes all landed; does that hold when two agents edit the suite itself, in opposite directions?
- Deletion is the easy sell, and the agent that adds coverage was trusted more as a reporter than as an author.
- So the next agent writes new code another way: from the documentation, one typed task at a time.

#### Reading

[{"type":"text","text":"test-reducer ran 414 times and opened 115 PRs, of which 105 merged (91%). test-gap-finder ran 91 times: it filed 19 issues until it switched to pull requests on 2026-05-21, and 18 of those issues closed as completed (95%), while only 6 of its 15 PRs merged (40%). Who closed the issues and why 9 gap PRs stayed unmerged are not measured."},{"type":"table","caption":"Test agents' runs, pull requests and issues (GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11)","columns":["Workflow","Runs","PRs opened","PRs merged","Issues filed","Issues completed"],"rows":[["test-reducer",414,115,105,"-","-"],["test-gap-finder",91,15,6,19,18]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: contrast, anomaly
techniques: bar-chart, custom:strike-out-race
composition: juxtaposed, sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: ecd193b5e977
rubric: 1
ranked: 2026-12-11
why: Cutter vs adder contrast with the May 21 switch
fix: Keep

### One typed ADO task per PR: 54 of 56 merged, twice the agent average {#task-ir-contributor}

#### Notes

illustrative

#### Summary

ado-task-ir-contributor turns one Azure DevOps task into a typed Rust builder every 4 hours; over 102 runs it opened 56 PRs and 54 merged (96%), against 49% for all agentic workflows and 93% for the maintainer.

#### Keywords

typed IR, ADO tasks, builders, merge rate, specification

#### Captions

- If adding tests by hand was the hard sell, what does an agent that only transcribes documentation earn?
- A spelling mistake in a task input sails through as plain text; a builder with closed fields refuses it, and reviewers almost never turned one away.
- A fixed spec made acceptance easy; the keepers next chase specs that change every week.

#### Reading

[{"type":"text","text":"ado-task-ir-contributor ran 102 times (100 successful) and opened 56 pull requests, of which 54 merged (96%). Across all 26 agentic workflows, 563 of 1,145 pull requests merged (49%); the maintainer's own pull requests merged 275 of 297 times (93%) and the Copilot coding agent's 212 of 243 (87%). Why the 2 unmerged builder PRs were left open or closed is not measured, and merging does not establish that every builder is complete."},{"type":"table","caption":"Pull requests opened and merged by author (GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11)","columns":["Author","PRs opened","PRs merged","Merged share"],"rows":[["ado-task-ir-contributor",56,54,"96%"],["maintainer",297,275,"93%"],["Copilot coding agent",243,212,"87%"],["all agentic workflows",1145,563,"49%"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: transformation, contrast
techniques: code-listing, bar-chart
composition: juxtaposed, sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: b0534a23d43d
rubric: 1
ranked: 2026-12-11
why: 54/56 vs agent average baseline
fix: Keep

### Keepers opened 760 PRs {#band-upstream}

#### Summary

Band claim: version-bump and documentation workflows opened 760 pull requests and only 284 merged. Question: what does keeping up with upstream cost reviewers?

#### Keywords

keepers, measured, band

#### Captions

- Dependencies and docs drift every week.
- The keepers propose constantly; fewer than two in five of their proposals land.
- Where does all that churn go?

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: a1770475e4d7
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Keep

### The version updater opened 334 PRs, the most of any agent, yet only 21% merged {#awf-and-models}

#### Notes

illustrative

#### Summary

update-awf-version ran 269 times and opened 334 chore(deps) PRs, the most of any agentic workflow, but only 71 merged (21% against 49% for all agent PRs); its prompt closes each outdated bump when a newer release lands. update-copilot-models, capped at one file, opened 12 and merged 1.

#### Keywords

dependencies, version bumps, supersede, merge rate, churn, models

#### Captions

- Most of that churn has a single source, and it is the most mechanical job in the factory.
- Upstream keeps moving while a bump waits for review, so yesterday's proposal is already stale when anyone looks; only the newest is meant to land.
- Replacing beats piling up for versions; schema drift needs the opposite habit, report once and then wait.

#### Reading

[{"type":"text","text":"update-awf-version opened 334 pull requests from 269 runs, more than any other agentic workflow, and 71 merged (21%), against 49% for all 1,145 agent PRs. Its prompt closes an outdated version bump whenever a newer release lands, so only the newest can merge; how many closed that way is not measured. Its 49 release-notes issues saw 2 completed. update-copilot-models, limited to src/inspect/catalog.rs, ran 28 times, opened 12 PRs and merged 1."},{"type":"table","caption":"Upstream-keeper workflows (GitHub API, githubnext/ado-aw, 2026-03-06 to 2026-12-11)","columns":["Workflow","Runs","PRs opened","PRs merged","Merged share"],"rows":[["update-awf-version",269,334,71,"21%"],["doc-freshness-check",1261,310,116,"37%"],["docs-writer",661,104,96,"92%"],["update-copilot-models",28,12,1,"8%"],["All agentic workflows","",1145,563,"49%"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: reveal, contrast
techniques: bar-chart, custom:superseded-chips
composition: sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 036f5906c2dc
rubric: 1
ranked: 2026-12-11
why: 334 PRs, 21% merged against the model updater
fix: Keep

### One open issue has gated 869 of 870 aligner runs {#frontmatter-aligner}

#### Notes

illustrative

#### Summary

A skip-if-match gate stops a scheduled agent from filing duplicate issues, but while its one issue stays open the agent never runs again, so the comparison it was built to repeat waits on a person closing that issue.

#### Keywords

frontmatter-aligner, skip-if-match, schema drift, gh-aw, deduplication, scheduled workflow, unit chart, open issue

#### Captions

- A version bump gets replaced when a newer one lands; a schema report has nothing to replace it, so it just sits.
- Its gate looks for its own open issue before the agent starts, which keeps the tracker clean but also means the comparison it exists to repeat stops until a person answers.
- Report once and wait only works if someone ends the wait; the docs have the opposite setup, two writers split by audience.

#### Steps

- The first square lights up: run 1 reached the agent and filed issue 451.
- The other 869 squares turn grey: each of those runs stopped at the skip-if-match gate.
- A card notes that issue 451 is still open after 217 days, so the schemas have not been compared again.

#### Reading

[{"type":"text","text":"frontmatter-aligner runs every 6 hours and first searches for an open issue labelled frontmatter-alignment. Of its 870 runs (the second-most of the 26 agentic workflows, after doc-freshness-check's 1,261), the agent job ran once: the first run, on 2026-05-08, filed issue 451 proposing six FrontMatter fields to align with gh-aw. Every later run matched that open issue and skipped the agent. Issue 451 was still open at the 2026-12-11 snapshot, 217 days later. Schema drift since May is not measured."},{"type":"table","caption":"frontmatter-aligner runs (GitHub API runs and jobs, githubnext/ado-aw, 2026-03-06 to 2026-12-11)","columns":["Measure","Value"],"rows":[["Workflow runs",870],["Runs where the agent job ran",1],["Runs where the agent job was skipped",869],["Issues filed",1],["Pull requests opened",0],["Days issue 451 has been open",217]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, ranking
narrative-pattern: reveal, contrast
techniques: unit-chart, custom:gated-run-grid
composition: sequential
animation: staged-transition, progressive-reveal
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 86.4
scores: thesis 3, arc 2, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: 067fcb260760
rubric: 1
ranked: 2026-12-11
why: 870 squares, one gate; only 3 steps
fix: Add a step isolating the single agent run

### Two doc agents, one pace: an accepted change every 6 to 7 runs {#docs-pair}

#### Notes

illustrative

#### Summary

docs-writer keeps the README and site current for people while doc-freshness-check keeps AGENTS.md and docs/ accurate for agents; counted by what lands, merged pull requests plus completed issues, both deliver at nearly the same pace.

#### Keywords

documentation, AGENTS.md, README, acceptance rate, issue fallback

#### Captions

- Schemas drift, but so does the prose around them. Who keeps the docs honest?
- Two agents, one for people, one for agents. Count only pull requests and the agent writer looks far slower.
- Count the issues maintainers finished and it keeps pace. Next, the agents that attack the factory itself.

#### Steps

- A card compares run counts: 1,261 every 4 hours against 661 every 8 hours.
- Accepted bars appear with merged pull requests: 96 and 116; runs per merged PR read 10.9 against 6.9.
- A highlighted segment adds 98 completed issues to the agent-docs bar; runs per accepted change read 5.9 against 6.9.
- The closing line appears: judge a docs agent by what lands.

#### Reading

[{"type":"text","text":"Counted by what lands, the two doc agents keep the same pace: docs-writer needs 6.9 runs per merged PR, doc-freshness-check 5.9 runs per merged PR or completed issue (10.9 on PRs alone)."},{"type":"table","caption":"Doc agents in githubnext/ado-aw, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Metric","docs-writer","doc-freshness-check"],"rows":[["Runs",661,1261],["PRs opened",104,310],["PRs merged",96,116],["Issues filed","not separated",101],["Issues closed as completed","not separated",98],["Runs per merged PR","6.9","10.9"],["Runs per accepted change","6.9","5.9"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, part-to-whole
narrative-pattern: reveal, contrast
techniques: bar-chart, stacked-bar, big-number
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, predict-reveal, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 0ec167401db1
rubric: 1
ranked: 2026-12-11
why: Runs vs accepted changes on one scale
fix: Keep

### Red team filed 16 issues {#band-ops}

#### Summary

Band claim: a red-team workflow ran 124 times and filed 16 issues, while the unblocking sous-chef ran once and was switched off. Question: who watches the factory itself?

#### Keywords

operations, measured, band

#### Captions

- Last, the workflows that watch the other workflows.
- Attacks are rare and mostly real; the helper meant to unstick pull requests barely ran.

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 7f1b1b91043a
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Keep

### Built for 96 runs a day, the sous chef ran once in 133 days {#pr-sous-chef}

#### Summary

pr-sous-chef was declared to run every 15 minutes, 12,768 slots in the 133 days since it was added on 2026-07-31, but it ran once, that run was cancelled, and the workflow is now disabled.

#### Keywords

sous chef, schedule, every 15 minutes, disabled, cancelled run, calendar heatmap

#### Captions

- So who watched the open pull requests?
- On paper, a helper that wakes every quarter hour; in practice, almost nothing.
- Unlike the next agent, which kept its clock.

#### Steps

- The first day's column fills: 96 fifteen-minute slots.
- All 133 days fill: 12,768 declared slots.
- Every slot fades except one red cell: the single run, cancelled, with 0 successful runs.
- The calendar reads disabled: the workflow's state is disabled_manually.

#### Reading

[{"type":"text","text":"pr-sous-chef declares a schedule of every 15 minutes, 96 slots a day. In the 133 days from its addition on 2026-07-31 to 2026-12-11 that is 12,768 slots, yet it ran once (on 2026-07-31, a scheduled run that was cancelled) and none of its runs succeeded. Its workflow state is disabled_manually; the reason is not recorded."},{"type":"table","caption":"pr-sous-chef in githubnext/ado-aw, 2026-07-31 to 2026-12-11 (GitHub API, git log)","columns":["Metric","Value"],"rows":[["Declared schedule","every 15 minutes"],["Slots per day","96"],["Days since added","133"],["Declared slots","12,768"],["Runs","1 (schedule, cancelled)"],["Successful runs","0"],["Workflow state","disabled_manually"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, temporal
narrative-pattern: reveal, contrast
techniques: calendar-heatmap, big-number
composition: single
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: df6bb60cb422
rubric: 1
ranked: 2026-12-11
why: 96 slots a day, one cell lit
fix: Keep

### Red-team findings close in a median 12 hours, but three have waited up to 189 days {#red-team}

#### Summary

Of the issues red-team-security filed, 13 were closed as completed in a median of 12 hours, 8 within a day, but 3 High findings were still open at the snapshot after 59, 73 and 189 days; 12 were filed in April and May, only 4 since June.

#### Keywords

red team, security audit, time to close, open findings, timeline, dumbbell

#### Captions

- This one kept its clock, and most of what it found was closed the same day.
- The quick closes are the easy half; the oldest finding has been waiting since June.
- So what holds the line while a finding waits?

#### Steps

- One row per issue, a dot on the day it was filed (filled High, hollow Medium).
- Bars grow to the day each issue was closed as completed: median 12 hours.
- The 8 issues closed within a day light up; the slower ones dim.
- Closed bars fade; three red bars run to the snapshot: 3 High issues still open, 59, 73 and 189 days.
- 12 issues in April and May; 4 since June, 3 of them still open.

#### Reading

[{"type":"text","text":"red-team-security filed 16 issues between 2026-04-14 and 2026-10-13 (13 High, 3 Medium). By the 2026-12-11 snapshot 13 were closed as completed, with a median of 12 hours from filing to close and 8 closed within a day; 3 High issues were still open, 59, 73 and 189 days after filing. 12 issues were filed in April and May and 4 since June, 3 of which are still open. Who closed each issue, and whether a fix shipped, is not recorded here."},{"type":"table","caption":"Issues filed by red-team-security, githubnext/ado-aw, 2026-04-14 to 2026-12-11 (GitHub API)","columns":["Metric","Value"],"rows":[["Issues filed","16 (13 High, 3 Medium)"],["Closed as completed","13"],["Median filed to closed","12 hours"],["Closed within a day","8 of 13"],["Slowest closed","48 days (#209, Medium)"],["Still open at snapshot","3, all High"],["Open ages","59, 73 and 189 days"],["Filed April and May","12"],["Filed since June","4 (3 open)"]]}]

#### Visualization

slide-type: data
analytical-intent: temporal, comparison
narrative-pattern: reveal, contrast
techniques: timeline, dumbbell, big-number
composition: single
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: a5e464341ab1
rubric: 1
ranked: 2026-12-11
why: Filed→closed rows; median vs tail
fix: Keep

### All 26 workflows carry the same five guardrails: 130 of 130 checks pass {#guardrails}

#### Summary

Read from the 26 compiled lock files, every workflow has all five guardrails: an agent job with no repository write scope, a network allowlist of 45 to 76 domains, a detection gate before writes, a max on every write and writes held in a separate job; per-run write budgets range from 1 to 85, median 2, and 11 workflows may write only once per run.

#### Keywords

guardrails, permissions, network allowlist, threat detection, safe outputs, write budget, matrix, heatmap

#### Captions

- Nothing heroic holds that line; it is compiled in, the same way for every agent.
- Not one exception anywhere, and the busiest write budget belongs to an agent that is switched off.
- With the fences in place, what does the code inside them look like?

#### Steps

- Column one turns green: no agent job holds a repository write scope.
- The allowlist and detection columns turn green: 45 to 76 domains, and a detection job before every write job.
- The last two columns turn green: every write capped and held in its own job; 130 of 130 cells pass.
- Every column dims except the write budget: the 11 budgets of 1 light up, and pr-sous-chef's 85 turns amber, marked disabled.
- The guardrails never vary; only the budget does.

#### Reading

[{"type":"text","text":"The 26 compiled agentic workflows in githubnext/ado-aw (lock files at commit 164efbbf, 2026-12-11) all carry the same five guardrails, so 130 of 130 checks pass. The agent job holds no repository write scope (copilot-requests is model access); the network allowlist names 45 to 76 domains, median 52; a detection job gates the safe-outputs job; every one of the 47 write tools has a max; and write permissions sit only in the separate safe-outputs job. Per-run write budgets, the sum of every max, run from 1 to 85, median 2: 11 workflows may write once per run, and the widest budget, 85, belongs to pr-sous-chef, which is disabled. These are compiled settings, not observed runtime behaviour."},{"type":"table","caption":"Guardrails in 26 compiled workflows, githubnext/ado-aw @164efbbf, 2026-12-11 (.lock.yml)","columns":["Guardrail","Workflows passing","Detail"],"rows":[["Agent job has no repository write scope","26 of 26","copilot-requests: write only"],["Network allowlist","26 of 26","45 to 76 domains, median 52"],["Detection job gates writes","26 of 26","safe_outputs needs detection"],["Every write type capped","26 of 26","47 write tools; budget 1 to 85, median 2"],["Writes in a separate job","26 of 26","safe_outputs holds the write scopes"],["Write budget of 1","11 of 26","one write per run"],["Widest write budget","85","pr-sous-chef, disabled"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: accumulation, reveal
techniques: heatmap, table, big-number
composition: juxtaposed
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels, evidence-drill

#### Rank

total: 84.8
scores: thesis 3, arc 3, focus 1, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: ddde9254b3c3
rubric: 1
ranked: 2026-12-11
why: 301 words and 26 dense rows on the final frame
fix: Collapse rows to 5 guardrail columns × count; move budget detail to notes

### Agents: 76% of commits {#band-repo}

#### Summary

Band claim: agents and bots authored 893 of 1,177 commits on main, inside a 244,255-line Rust and TypeScript code base guarded by 5,028 tests. Question: beyond the agents, what is the codebase they tend, and who actually writes it?

#### Keywords

repository, code size, tests, commits, measured, band

#### Captions

- Step back from the workflows and look at the repository they live in.
- A quarter of a million lines, mostly Rust, and five thousand checks.
- And three of every four changes came from machines, not people.

#### Visualization

slide-type: header

#### Rank

total: 81.8
scores: thesis 3, arc 2, focus 3, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: 6636337c164b
rubric: 1
ranked: 2026-12-11
why: Band claim with three sourced stats
fix: Keep

### Rust writes 80% of 244,255 code lines {#repo-languages}

#### Summary

The repository is 195,411 lines of Rust against 48,844 of TypeScript: Rust is 80% of the code. The compiler crate is Rust 2024; the TypeScript is the bundled runtime kit.

#### Keywords

languages, Rust, TypeScript, lines of code, measured

#### Captions

- Under the agents is an ordinary product with two halves.
- One half turns markdown into pipelines; the other half runs inside them.
- Count every line and the compiler side dwarfs everything else, four to one.

#### Reading

[{"type":"text","text":"Rust makes up 195,411 of the repository's 244,255 lines of Rust and TypeScript (80%): 178,409 in the compiler's src/, 16,664 in tests/ and 338 in the derive crate. The TypeScript ado-script runtime kit adds 48,844 lines. Docs and the site add markdown on top, excluded from the code total."},{"type":"table","caption":"Lines per language, githubnext/ado-aw main at 21f7578, 2026-12-11 (git ls-files, wc -l; generated *.gen.ts excluded)","columns":["Language and location","Lines"],"rows":[["Rust · src/","178,409"],["TypeScript · ado-script","48,844"],["Rust · tests/","16,664"],["Markdown · docs/","11,099"],["MDX · site","9,997"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, comparison
narrative-pattern: contextualization, reveal
techniques: code-listing, bar-chart
composition: sequential
animation: progressive-reveal
devices: highlight, annotation, direct-labels, evidence-drill

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: e0d8649d12e2
rubric: 1
ranked: 2026-12-11
why: Language bars; expected result, little surprise
fix: Contrast with test lines to add tension

### Half the compiler lives in src/compile: 88,871 lines {#repo-modules}

#### Notes

illustrative

#### Summary

src/compile holds 88,871 of 178,409 Rust source lines (50%); safe_outputs is second with 37,415 lines in 41 files. Together they are 71% of the source.

#### Keywords

modules, compile, safe outputs, architecture, measured

#### Captions

- Open the source folder and one directory dominates.
- Around it sit the write tools, the auditor and the query commands.
- The translator alone is half the weight, and the write gate is the next biggest piece.

#### Reading

[{"type":"text","text":"main.rs declares 35 modules, yet src/compile holds 88,871 of the 178,409 Rust source lines (50%). safe_outputs comes second with 37,415 lines in 41 files; together the two hold 71%."},{"type":"table","caption":"Rust lines per src/ module, githubnext/ado-aw main at 21f7578, 2026-12-11 (git ls-files, wc -l)","columns":["Module","Lines","Share of src/"],"rows":[["src/compile","88,871","50%"],["src/safe_outputs","37,415","21%"],["src/*.rs top level","21,830","12%"],["src/audit","14,307","8%"],["src/ado","4,505","3%"],["src/inspect","4,142","2%"],["six smaller modules","7,339","4%"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, hierarchy
narrative-pattern: overview-to-detail, reveal
techniques: tree-diagram, bar-chart
composition: sequential
animation: progressive-reveal
devices: highlight, annotation, direct-labels, evidence-drill

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: 58399d7160af
rubric: 1
ranked: 2026-12-11
why: Two modules hold 71%
fix: Keep

### 5,028 tests guard the tree; 69% sit inline {#repo-tests}

#### Notes

illustrative

#### Summary

5,028 tests: 3,456 inline Rust unit tests (69%), 1,233 vitest cases for the TypeScript kit and 339 Rust integration tests. That is one test per 49 lines of code.

#### Keywords

tests, unit tests, integration tests, vitest, measured

#### Captions

- So much code needs a safety net, and it comes in three layers.
- The thinnest layer runs the whole compiler and lints what it produces.
- Most checks, though, sit right next to the function they protect.

#### Reading

[{"type":"text","text":"The repository holds 5,028 tests. 3,456 of them (69%) are inline Rust unit tests in #[cfg(test)] modules beside the code they test, as in src/hash.rs; 1,233 are vitest cases for the TypeScript helpers and 339 are Rust integration tests in tests/. That is one test for every 49 lines of Rust and TypeScript."},{"type":"table","caption":"Test cases, githubnext/ado-aw main at 21f7578, 2026-12-11 (git grep for #[test] and #[tokio::test]; vitest it and test calls)","columns":["Layer","Tests","Share"],"rows":[["Rust · inline in src/","3,456","69%"],["TypeScript · vitest","1,233","25%"],["Rust · tests/ integration",339,"7%"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole
narrative-pattern: accumulation, reveal
techniques: bar-chart, code-listing
composition: sequential
animation: progressive-reveal
devices: highlight, annotation, perspective, direct-labels, evidence-drill

#### Rank

total: 83.3
scores: thesis 3, arc 3, focus 2, encoding 2, evidence 3, voice 2, memorability 2
fingerprint: ca13cf897e3a
rubric: 1
ranked: 2026-12-11
why: Count bars; inline share is the only turn
fix: Use a part-to-whole bar for 69% inline

### Agents and bots wrote 893 of 1,177 commits {#repo-authors}

#### Summary

Of 1,177 commits on main, 893 (76%) came from agents and bots: 567 from agentic workflows, 213 from the Copilot coding agent, 86 release-please cuts and 27 Dependabot bumps. Maintainers wrote 284. 96% of subjects follow conventional commits, which drive 86 releases.

#### Keywords

commits, authorship, agents, release-please, conventional commits, measured

#### Captions

- Every change lands with a typed one-line label.
- That label feeds an automatic release almost every three days.
- Sort the authors and the people are outnumbered three to one by their own machines.

#### Reading

[{"type":"text","text":"Agents and bots wrote 893 of the 1,177 commits on main (76%) between 2026-03-06 and 2026-12-11; maintainers, counted together, wrote 284. 96% of commit subjects follow conventional commits, which release-please turned into 86 releases."},{"type":"table","caption":"Commits on githubnext/ado-aw main by author class, 2026-03-06 to 2026-12-11 (git log)","columns":["Author class","Commits","Share"],"rows":[["Agentic workflows (gh-aw)",567,"48%"],["Maintainers",284,"24%"],["Copilot coding agent",213,"18%"],["release-please",86,"7%"],["Dependabot",27,"2%"]]}]

#### Visualization

slide-type: data
analytical-intent: part-to-whole, ranking
narrative-pattern: reveal, contextualization
techniques: code-listing, bar-chart
composition: sequential
animation: progressive-reveal
devices: highlight, annotation, direct-labels, evidence-drill

#### Rank

total: 92.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 3
fingerprint: f642bc52e3bd
rubric: 1
ranked: 2026-12-11
why: 893 of 1,177 by agents and bots
fix: Keep

### Agents landed 563 of 1,145 PRs; start yours with three commands {#finale}

#### Notes

illustrative

#### Summary

Finale: the repository's 26 agentic workflows merged 563 of 1,145 pull requests (49%), against 87% for the Copilot coding agent and 93% for the maintainer. Missing more is affordable because the agent only proposes; the call to action is ado-aw init, compile and enable.

#### Keywords

get started, init, compile, enable, merge rate, measured

#### Captions

- Outnumbered, yes, but the machines are also wrong far more often than the people.
- That gap is the case for the split: a miss costs a review, not a broken main branch.
- So write one job in markdown tonight, compile it, and let it propose its first change tomorrow.

#### Reading

[{"type":"text","text":"Between 2026-03-06 and 2026-12-11 the repository's 26 agentic workflows opened 1,145 pull requests and 563 merged (49%), about half the rate of the Copilot coding agent (87%) and the maintainer (93%). To start your own: ado-aw init, ado-aw compile, ado-aw enable."},{"type":"table","caption":"Pull requests opened and merged in githubnext/ado-aw by author, 2026-03-06 to 2026-12-11 (GitHub API)","columns":["Author","Opened","Merged","Merge rate"],"rows":[["Agentic workflows",1145,563,"49%"],["Copilot coding agent",243,212,"87%"],["Maintainer",297,275,"93%"]]}]

#### Visualization

slide-type: data
analytical-intent: comparison, ranking
narrative-pattern: contrast, journey
techniques: bar-chart, flow-diagram
composition: sequential
animation: progressive-reveal, staged-transition
devices: annotation, highlight, direct-labels

#### Rank

total: 89.4
scores: thesis 3, arc 3, focus 2, encoding 3, evidence 3, voice 2, memorability 2
fingerprint: b0b9f0b8ddf7
rubric: 1
ranked: 2026-12-11
why: Merge-rate comparison then three commands
fix: Replay the title morph in the CTA
