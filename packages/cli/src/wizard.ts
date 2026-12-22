/**
 * Interactive `kuza new` wizard (TTY only).
 *
 * Uses the same target/module definitions as the web installer and the
 * non-interactive CLI flags; it only collects options and hands them to
 * `installProject`.
 */

import { createInterface } from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import { CUSTOM_MODULES, PROJECT_TARGETS, TARGETS, type ProjectTarget } from "./project-plan.js";
import { verifiedIntegrations } from "./integrations/index.js";

export interface NewWizardResult {
  dir: string;
  target: ProjectTarget;
  with?: string[];
  integrations: string[];
}

interface QuestionReader {
  ask(prompt: string): Promise<string | null>;
  close(): void;
}

/**
 * Line-buffered prompt reader. Buffering matters when input is piped: all lines
 * can arrive before the next question is asked, and readline/promises would
 * drop them. A closed stream resolves pending questions with null so the
 * wizard can cancel instead of silently accepting defaults.
 */
function createQuestionReader(): QuestionReader {
  const rl = createInterface({
    input,
    output,
    terminal: Boolean(input.isTTY && output.isTTY),
  });
  const queued: string[] = [];
  const waiters: Array<(line: string | null) => void> = [];
  let closed = false;
  rl.on("line", (line) => {
    const waiter = waiters.shift();
    if (waiter) waiter(line);
    else queued.push(line);
  });
  rl.on("close", () => {
    closed = true;
    while (waiters.length) waiters.shift()!(null);
  });
  return {
    ask(prompt) {
      output.write(prompt);
      if (queued.length) return Promise.resolve(queued.shift()!);
      if (closed) return Promise.resolve(null);
      return new Promise((resolve) => waiters.push(resolve));
    },
    close() {
      rl.close();
    },
  };
}

export async function runNewWizard(): Promise<NewWizardResult | null> {
  const reader = createQuestionReader();
  const ask = async (prompt: string): Promise<string> => {
    const answer = await reader.ask(prompt);
    if (answer === null) throw new Error("Input closed");
    return answer;
  };
  try {
    console.log("");
    console.log("Kuza project setup");
    console.log("-------------------");
    const dirAnswer = (await ask("Project folder (or . for the current folder) [my-kuza-app]: ")).trim();
    const dir = dirAnswer || "my-kuza-app";

    console.log("");
    console.log("What do you want to build?");
    const order: ProjectTarget[] = ["frontend", "backend", "mobile", "fullstack", "custom"];
    order.forEach((id, index) => {
      const info = TARGETS[id];
      console.log(`  ${index + 1}. ${info.label.padEnd(10)} ${info.tagline}`);
    });
    const choiceAnswer = (await ask("Choose 1-5 [1]: ")).trim();
    const choiceIndex = choiceAnswer ? Number(choiceAnswer) - 1 : 0;
    const target = order[Number.isInteger(choiceIndex) && choiceIndex >= 0 && choiceIndex < order.length ? choiceIndex : 0]!;

    let customModules: string[] | undefined;
    if (target === "custom") {
      console.log("");
      console.log(`Available modules: ${CUSTOM_MODULES.join(", ")}`);
      const modulesAnswer = (await ask("Modules (comma-separated) [page,docs,agent,env,readme,gitignore]: ")).trim();
      customModules = (modulesAnswer || "page,docs,agent,env,readme,gitignore")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    }

    const verified = new Set(verifiedIntegrations().map((item) => item.id));
    const recommended = TARGETS[target].recommendedIntegrations.filter((id) => verified.has(id));
    if (recommended.length > 0) {
      console.log("");
      console.log(`Recommended verified integrations: ${recommended.join(", ")}`);
    }
    const integrationAnswer = (
      await ask("Add verified integrations (comma-separated ids, empty for none): ")
    ).trim();
    const requested = integrationAnswer
      ? integrationAnswer.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean)
      : [];
    const integrations: string[] = [];
    for (const id of requested) {
      if (!verified.has(id)) {
        console.log(`  ! "${id}" is not verified; run "npx kuza integrations" to see installable ids.`);
        continue;
      }
      if (!integrations.includes(id)) integrations.push(id);
    }

    console.log("");
    console.log("Summary");
    console.log(`  Folder:       ${dir}`);
    console.log(`  Target:       ${target} (${TARGETS[target].tagline})`);
    if (customModules) console.log(`  Modules:      ${customModules.join(", ")}`);
    console.log(`  Integrations: ${integrations.length ? integrations.join(", ") : "none"}`);
    console.log("  AI:           optional; the project works without any API key");

    const confirmAnswer = (await ask("Create this project? [Y/n]: ")).trim().toLowerCase();
    if (["n", "no"].includes(confirmAnswer)) {
      console.log("Cancelled — nothing was written.");
      return null;
    }
    return { dir, target, with: customModules, integrations };
  } catch {
    console.log("\nCancelled — nothing was written.");
    return null;
  } finally {
    reader.close();
  }
}

export const WIZARD_TARGETS = PROJECT_TARGETS;
