#!/usr/bin/env node
/**
 * Generates English documentation for every integration from the compiled
 * integration catalogue and the English metadata overlay.
 *
 * Outputs:
 *   docs/integrations/<id>.md   one guide for every verified integration
 *   docs/integrations/README.md full catalogue: verified, candidate and planned
 *
 * Run after building the CLI: npm run docs:integrations
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  allIntegrations,
  integrationFiles,
  integrationSummary,
  verifiedIntegrations,
} from "../packages/cli/dist/integrations/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const docsDir = join(root, "docs", "integrations");

if (!existsSync(join(root, "packages", "cli", "dist", "integrations", "index.js"))) {
  console.error("CLI dist is missing. Run `npm run build` before generating integration docs.");
  process.exit(1);
}

const emptyDetection = {
  dir: "/tmp/app",
  kind: "empty",
  existingKuza: false,
  hasProjectMarkers: false,
  markers: [],
  kuzaMarkers: [],
  frameworks: [],
  languages: [],
  dependencies: [],
  workspacePatterns: [],
  isWorkspaceRoot: false,
  isWorkspacePackage: false,
  notes: [],
  ignoredFiles: [],
};

const cell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const codeCell = (value) => `\`${cell(value)}\``;

const GUIDES = [
  ["react-existing-project.md", "Using Kuza inside an existing React project"],
  ["vue-frontend-kuza-backend.md", "Vue frontend with a Kuza backend"],
  ["kuza-frontend-express-backend.md", "Kuza frontend with an Express backend"],
  ["shared-data-contracts.md", "Shared data contracts across frontend, backend and tests"],
  ["mobile-app-kuza-backend.md", "Mobile app with a Kuza backend"],
];

mkdirSync(docsDir, { recursive: true });

const verified = verifiedIntegrations();
for (const definition of verified) {
  const summary = integrationSummary(definition);
  const files = integrationFiles(definition, { detection: emptyDetection });
  const dependencies = Object.entries(definition.dependencies ?? {});
  const scripts = Object.entries(definition.scripts ?? {});
  const nextSteps = definition.nextSteps?.length
    ? definition.nextSteps
    : ["npm install", `npx kuza run ${files[0]?.path ?? "main.kuza"}`];
  const exampleFile =
    files.find((file) => file.path.endsWith(".kuza")) ?? files[0] ?? null;

  const lines = [];
  lines.push(`# ${definition.name} + Kuza`);
  lines.push("");
  lines.push(
    `**Status:** \`${definition.status}\` | **Package:** \`${definition.packageName}\` | **Tested with:** \`${definition.testedWith}\` | **Category:** \`${definition.category}\``,
  );
  if (definition.versionRange) {
    lines.push("");
    lines.push(`Dependency range added by the adapter: \`${definition.packageName}\`: \`${definition.versionRange}\`.`);
  }
  lines.push("");
  lines.push(summary.summary);
  lines.push("");
  lines.push("## Install");
  lines.push("");
  lines.push("```bash");
  lines.push(`npx kuza integrate ${definition.id}`);
  lines.push("npm install");
  lines.push("```");
  lines.push("");
  lines.push(
    `\`kuza integrate ${definition.id}\` adds the files below and updates \`package.json\` without overwriting existing files. To install the package manually: \`npm install ${definition.packageName}\`.`,
  );
  lines.push("");
  lines.push("## Files generated");
  lines.push("");
  if (files.length === 0) {
    lines.push("This adapter does not generate project files.");
  } else {
    for (const file of files) lines.push(`- \`${file.path}\``);
  }
  lines.push("");
  if (dependencies.length > 0) {
    lines.push("Dependencies added:");
    lines.push("");
    for (const [name, version] of dependencies) {
      lines.push(`- \`${name}\`: \`${version}\``);
    }
    lines.push("");
  }
  if (scripts.length > 0) {
    lines.push("Scripts added to `package.json`:");
    lines.push("");
    for (const [name, command] of scripts) {
      lines.push(`- \`${name}\`: \`${command}\``);
    }
    lines.push("");
  }
  lines.push("## Quick start");
  lines.push("");
  const shellSteps = nextSteps.filter((step) => /^(npm|npx|node|kuza)\b/.test(step));
  const proseSteps = nextSteps.filter((step) => !/^(npm|npx|node|kuza)\b/.test(step));
  lines.push("```bash");
  for (const step of shellSteps) lines.push(step);
  lines.push("```");
  lines.push("");
  if (proseSteps.length > 0) {
    lines.push(proseSteps.join(" "));
    lines.push("");
  }
  if (exampleFile) {
    lines.push("## Generated example");
    lines.push("");
    lines.push(`\`${exampleFile.path}\`:`);
    lines.push("");
    lines.push("```" + (exampleFile.path.endsWith(".kuza") ? "kuza" : "js"));
    lines.push(exampleFile.content.trimEnd());
    lines.push("```");
    lines.push("");
  }
  lines.push("## Limits and notes");
  lines.push("");
  for (const limitation of summary.limitations) {
    lines.push(`- ${limitation}`);
  }
  lines.push("");
  lines.push(
    `- Tested against \`${definition.packageName}@${definition.testedWith}\`. Other major versions require separate verification.`,
  );
  lines.push("");
  lines.push("## Verification");
  lines.push("");
  lines.push(
    `- \`${definition.id}\` is in the verified catalogue, so \`kuza integrations --status verified\` lists it and \`kuza integrate ${definition.id}\` accepts it.`,
  );
  lines.push(
    "- Candidate and planned entries are refused by `kuza integrate` until they have a real adapter and end-to-end tests.",
  );
  lines.push(
    "- The test suite in `packages/cli/tests/integrations.test.ts` compiles every generated file and runs runtime checks with the real packages for the covered set.",
  );
  lines.push("");
  lines.push(`Back to the [integration catalog](README.md).`);
  lines.push("");

  const doc = lines.join("\n");
  if (/[\u0400-\u04FF]/.test(doc)) {
    console.error(`Generated guide for ${definition.id} still contains Cyrillic text.`);
    process.exit(1);
  }
  writeFileSync(join(docsDir, `${definition.id}.md`), doc, "utf8");
}

// Full catalogue README.
const all = allIntegrations();
const byStatus = { verified: [], candidate: [], planned: [] };
const categoryCounts = {};
for (const definition of all) {
  byStatus[definition.status].push(definition);
  categoryCounts[definition.category] = (categoryCounts[definition.category] ?? 0) + 1;
}

const readme = [];
readme.push("# Kuza integrations");
readme.push("");
readme.push(
  "Kuza is a small language that compiles to JavaScript. Integrations are verified adapters with real package tests and documented limits. This catalogue is generated from the compiled integration definitions and the English metadata overlay.",
);
readme.push("");
readme.push(`- Verified and installable: **${byStatus.verified.length}**`);
readme.push(`- Candidate (not installable): **${byStatus.candidate.length}**`);
readme.push(`- Planned (not installable): **${byStatus.planned.length}**`);
readme.push(`- Total tracked entries: **${all.length}**`);
readme.push("");
readme.push("## Status rules");
readme.push("");
readme.push("| Status | Meaning | Installable with `kuza integrate`? |");
readme.push("| --- | --- | --- |");
readme.push("| `verified` | Implemented adapter with real package tests, verified version and documented limits. | Yes |");
readme.push("| `candidate` | Researched candidate; adapter and/or end-to-end tests are not complete. | No |");
readme.push("| `planned` | On the roadmap only. | No |");
readme.push("");
readme.push(
  "`kuza integrate <id>` refuses `candidate` and `planned` entries: it never writes a stub or claims verification without a real test. Attempting to install one exits with an error and a gap description.",
);
readme.push("");
readme.push("## Commands");
readme.push("");
readme.push("```bash");
readme.push("npx kuza integrations                         # verified entries and roadmap counts");
readme.push("npx kuza integrations --status verified       # filter by status");
readme.push("npx kuza integrations --category data         # filter by category");
readme.push("npx kuza integrations --search zod            # search id, name, category and summary");
readme.push("npx kuza integrations --json                  # machine-readable catalogue");
readme.push("npx kuza inspect zod                          # installed version and diagnostics");
readme.push("npx kuza integrate zod                        # safely add a verified integration");
readme.push("npx kuza integrate zod --check                # dry-run preflight");
readme.push("npx kuza adapters                             # third-party Adapter SDK discovery");
readme.push("```");
readme.push("");
readme.push("## Verified integrations");
readme.push("");
readme.push("| id | Package | Tested with | Category | Summary | Guide |");
readme.push("| --- | --- | --- | --- | --- | --- |");
for (const definition of byStatus.verified) {
  const summary = integrationSummary(definition);
  readme.push(
    `| ${codeCell(definition.id)} | ${codeCell(definition.packageName)} | ${codeCell(definition.testedWith)} | ${cell(definition.category)} | ${cell(summary.summary)} | [docs](${definition.id}.md) |`,
  );
}
readme.push("");
readme.push("## Guides");
readme.push("");
for (const [file, title] of GUIDES) {
  if (existsSync(join(docsDir, file))) {
    readme.push(`- [${title}](${file})`);
  }
}
readme.push("");
readme.push("## Roadmap: candidate integrations");
readme.push("");
readme.push("These entries are tracked but **not installable**. They require a verified adapter and end-to-end test first.");
readme.push("");
readme.push("| id | Package | Category | Summary |");
readme.push("| --- | --- | --- | --- |");
for (const definition of byStatus.candidate) {
  readme.push(
    `| ${codeCell(definition.id)} | ${codeCell(definition.packageName)} | ${cell(definition.category)} | ${cell(integrationSummary(definition).summary)} |`,
  );
}
readme.push("");
readme.push("## Roadmap: planned integrations");
readme.push("");
readme.push("These entries are planned only and **not installable**.");
readme.push("");
readme.push("| id | Package | Category | Summary |");
readme.push("| --- | --- | --- | --- |");
for (const definition of byStatus.planned) {
  readme.push(
    `| ${codeCell(definition.id)} | ${codeCell(definition.packageName)} | ${cell(definition.category)} | ${cell(integrationSummary(definition).summary)} |`,
  );
}
readme.push("");
readme.push("## Categories");
readme.push("");
readme.push("| Category | Entries |");
readme.push("| --- | --- |");
for (const [category, count] of Object.entries(categoryCounts).sort((a, b) => a[0].localeCompare(b[0]))) {
  readme.push(`| ${cell(category)} | ${count} |`);
}
readme.push("");
readme.push("## Adapter SDK");
readme.push("");
readme.push(
  "Adapter lifecycle, capability flags and validation rules are documented in [../adapters.md](../adapters.md). To add a verified integration, implement a real adapter with tests, update the catalogue, run `npm run build`, and regenerate docs with `npm run docs:integrations`.",
);
readme.push("");

const readmeText = readme.join("\n");
if (/[\u0400-\u04FF]/.test(readmeText)) {
  console.error("Generated integration README still contains Cyrillic text.");
  process.exit(1);
}
writeFileSync(join(docsDir, "README.md"), readmeText, "utf8");

console.log(
  `Generated ${byStatus.verified.length} verified integration guides and README ` +
    `(${byStatus.verified.length} verified / ${byStatus.candidate.length} candidate / ${byStatus.planned.length} planned)`,
);
