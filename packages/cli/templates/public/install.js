(() => {
  let prompt;
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(console.error));
  }
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event;
  });
  document.addEventListener("click", async (event) => {
    if (!event.target.closest(".install-button")) return;
    if (prompt) {
      await prompt.prompt();
      prompt = undefined;
    } else {
      const note = document.querySelector(".install-note") ?? document.createElement("p");
      note.className = "install-note";
      note.setAttribute("role", "status");
      note.textContent = "Use your browser menu → Install app or Add to Home Screen. Installation requires HTTPS or localhost.";
      document.querySelector(".counter-panel")?.appendChild(note);
    }
  });
})();
