// ado-aw compiles agents into safe Azure DevOps pipelines
window.CracktroDeck.slide({
  id: "title",
  build: (k) => k.heroSlide({ id: "title", group: "intro", notes: "What: Introduce ado-aw and the shape of the talk.\nWhy: Sets up the two halves: the product, then the repository's own agent factory.\nWhen: Opening slide, before the product band.", body: k.hero({ kicker: "githubnext/ado-aw · Azure DevOps Agentic Workflows", h1: ["ado", k.em("-aw")], lede: "Write an agent in markdown. Compile it into a three-stage Azure DevOps pipeline. Then watch twenty-six agents maintain the compiler itself.", cmds: ["ado-aw init", "ado-aw compile", "ado-aw enable"] }) }),
});
