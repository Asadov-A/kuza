(() => {
  "use strict";
  const version = document.getElementById("console-version");
  const match = (window.KUZA_REPL_BANNER || "").match(/Kuza v([\d.]+)/);
  if (version && match) version.textContent = "v" + match[1];
  const notes = {
    "/ai": "Ask a question or toggle AI mode. Configure a provider first.",
    "/agent": "Give the coding agent a task to edit and check project files.",
    "/commands": "List language commands. Add a search term to filter.",
    "/help": "Show the console command reference.",
  };
  document.querySelectorAll("[data-console]").forEach((button) => {
    button.addEventListener("click", () => {
      const command = button.dataset.console;
      const note = document.getElementById("console-note");
      if (note) note.textContent = command + " — " + notes[command];
      document.querySelectorAll("[data-console]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    });
  });
  const value = document.getElementById("counter-value");
  let count = 0;
  document.getElementById("counter-add")?.addEventListener("click", () => {
    if (window.KuzaCounter) count = window.KuzaCounter.increment(count);
    if (value) value.textContent = String(count);
  });
  document.getElementById("counter-reset")?.addEventListener("click", () => {
    count = 0;
    if (value) value.textContent = "0";
  });
  const list = document.getElementById("tech-list");
  const detail = document.getElementById("tech-detail");
  const technologies = window.KUZA_FEATURED || [];
  function select(id) {
    const item = technologies.find((entry) => entry.id === id);
    if (!item || !detail) return;
    list.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.id === id)));
    const title = document.createElement("strong");
    title.textContent = item.name + " · " + item.status[0].toUpperCase() + item.status.slice(1);
    const description = document.createElement("p");
    description.textContent = item.detail;
    const link = document.createElement("a");
    link.href = "docs.html#integrations";
    link.textContent = "Read documentation →";
    detail.replaceChildren(title, description, link);
  }
  if (list) {
    technologies.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tech-button";
      button.dataset.id = item.id;
      button.setAttribute("aria-pressed", "false");
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", item.icon);
      icon.append(path);
      button.append(icon, document.createTextNode(item.name));
      button.addEventListener("click", () => select(item.id));
      list.append(button);
    });
    if (technologies.length) select(technologies[0].id);
  }
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;
    const value = document.querySelector(button.dataset.copy)?.textContent;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select to copy";
    }
    window.setTimeout(() => { button.textContent = "Copy"; }, 1800);
  });
})();
