// Start with init and compile your first agent
window.CracktroDeck.slide({
  id: "finale",
  build: (k) => k.heroSlide({ id: "finale", group: "finale", notes: "What: Close with the three commands.\nWhy: Gives the audience the next action.\nWhen: Final slide.", body: k.hero({ kicker: "githubnext/ado-aw", h1: ["Compile your ", k.em("first agent")], lede: "Install the CLI, scaffold the authoring agent, describe the job in markdown and compile it into a safe pipeline.", cmds: ["ado-aw init", "ado-aw compile agent.md", "ado-aw enable"], foot: "github.com/githubnext/ado-aw" }) }),
});
